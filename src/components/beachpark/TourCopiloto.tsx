import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bot, ChevronLeft, ChevronRight, Send, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { responder, SUGESTOES } from "@/lib/beachpark/copiloto";
import { useBP } from "./ui";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- Sons (Web Audio, sem arquivos) */

let ctx: AudioContext | null = null;
function tocar(tipo: "passo" | "fim" | "abrir") {
  if (localStorage.getItem("bp_som") === "off") return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = ctx ?? new AC();
    const notas = tipo === "fim" ? [523.25, 659.25, 783.99] : tipo === "abrir" ? [440, 660] : [660];
    notas.forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t0 = ctx!.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.08, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
      o.connect(g).connect(ctx!.destination);
      o.start(t0);
      o.stop(t0 + 0.3);
    });
  } catch {
    /* navegador sem áudio */
  }
}

/* ---------------------------------------------------------------- Tour */

const PASSOS = [
  { alvo: "topo", titulo: "Bem-vindos ao estudo da Beach Park", texto: "Este BI responde se a Arena consegue pagar o próprio preço. Tudo é editável e o que um muda, o outro vê na hora." },
  { alvo: "seletor-cenario", titulo: "O cenário guia o BI", texto: "Troque entre a planilha do Marco, otimista, realista e conservador. Todos os números da página acompanham." },
  { alvo: "kpis", titulo: "Os números principais", texto: "Pedido, investimento total, lucro do mês, tempo de retorno e quanto a Arena vale pelos números." },
  { alvo: "veredito", titulo: "O parecer", texto: "Um resumo que se recalcula sozinho. Clique nele para ir ao detalhamento nas Orientações Executivas." },
  { alvo: "cap-conta", titulo: "A conta, passo a passo", texto: "Da planilha até o cenário realista: cada barra mostra um ajuste e quanto ele muda o lucro." },
  { alvo: "grade", titulo: "A grade da planilha", texto: "Clique em uma quadra para mudar valor ou tipo de uso. As quadras das 18h com borda amarela têm o erro da planilha (R$ 560 no lugar de R$ 60), já corrigido nos cenários." },
  { alvo: "tabela-cenarios", titulo: "Premissas editáveis", texto: "Ocupação, Clube, bar, impostos e meses fracos de cada cenário. Clique no nome para usar o cenário em todo o BI." },
  { alvo: "proposta", titulo: "Simule a proposta", texto: "Preço, entrada, parcelas e carência. Veja se a parcela cabe no lucro e quanto dinheiro o Marco precisa ter." },
  { alvo: "cap-checklist", titulo: "Checagem antes de assinar", texto: "Terreno, faturamento real, bar e drenagem. Marquem o andamento de cada item." },
  { alvo: "cap-mural", titulo: "Mural da negociação", texto: "Registrem conversas com o Antônio, decisões e pendências. Fica tudo na linha do tempo." },
  { alvo: "parecer", titulo: "Orientações Executivas", texto: "O detalhamento da viabilidade, o preço recomendado e as ações. Há um espaço para a anotação de vocês em cada orientação." },
  { alvo: "copiloto", titulo: "Copiloto", texto: "Pergunte, por exemplo, \"quanto oferecer ao Antônio?\" ou \"a parcela cabe no lucro?\". Ele responde com os números atuais." },
];

export function Tour({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const [i, setI] = useState(0);
  const [caixa, setCaixa] = useState<DOMRect | null>(null);
  const [som, setSom] = useState(() => localStorage.getItem("bp_som") !== "off");
  const passo = PASSOS[i];

  useEffect(() => {
    if (aberto) {
      setI(0);
      tocar("abrir");
    }
  }, [aberto]);

  useLayoutEffect(() => {
    if (!aberto) return;
    const el = document.querySelector(`[data-tour="${passo.alvo}"]`) as HTMLElement | null;
    if (!el) {
      setCaixa(null);
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const medir = () => setCaixa(el.getBoundingClientRect());
    const t = setTimeout(medir, 380);
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, true);
    };
  }, [aberto, passo]);

  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
      if (e.key === "ArrowRight") avancar();
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  if (!aberto) return null;

  function avancar() {
    if (i === PASSOS.length - 1) {
      tocar("fim");
      localStorage.setItem("bp_tour_visto", "1");
      onFechar();
      return;
    }
    tocar("passo");
    setI(i + 1);
  }

  const pad = 8;
  const alto = caixa ? caixa.height + pad * 2 > window.innerHeight * 0.7 : false;
  const anel = caixa
    ? { top: Math.max(4, caixa.top - pad), left: Math.max(4, caixa.left - pad), width: Math.min(window.innerWidth - 8, caixa.width + pad * 2), height: alto ? Math.min(caixa.height + pad * 2, window.innerHeight * 0.55) : caixa.height + pad * 2 }
    : null;
  const balaoAbaixo = anel ? anel.top + anel.height + 220 < window.innerHeight : true;

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-label="Tour do estudo">
      {anel ? <div className="bp-tour-ring pointer-events-none fixed" style={anel} /> : <div className="fixed inset-0 bg-slate-950/60" />}
      <div
        className="bp-card fixed z-[81] w-[min(380px,calc(100vw-24px))] p-4 shadow-2xl"
        style={
          anel
            ? { top: balaoAbaixo ? anel.top + anel.height + 12 : Math.max(12, anel.top - 200), left: Math.min(Math.max(12, anel.left), window.innerWidth - 392) }
            : { top: "50%", left: "50%", transform: "translate(-50%,-50%)" }
        }
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Passo {i + 1} de {PASSOS.length}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title={som ? "Desligar sons" : "Ligar sons"}
              className="rounded p-1 text-muted-foreground hover:text-foreground"
              onClick={() => {
                localStorage.setItem("bp_som", som ? "off" : "on");
                setSom(!som);
              }}
            >
              {som ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </button>
            <button type="button" title="Fechar" className="rounded p-1 text-muted-foreground hover:text-foreground" onClick={onFechar}>
              <X className="size-4" />
            </button>
          </div>
        </div>
        <h4 className="mt-1 font-display text-base font-bold">{passo.titulo}</h4>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{passo.texto}</p>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex gap-1">
            {PASSOS.map((_, k) => (
              <span key={k} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/30")} />
            ))}
          </div>
          <div className="flex gap-2">
            {i > 0 && (
              <button type="button" className="inline-flex items-center rounded-lg border px-2.5 py-1.5 text-xs font-semibold" onClick={() => setI(i - 1)}>
                <ChevronLeft className="size-3.5" /> Voltar
              </button>
            )}
            <button type="button" className="inline-flex items-center rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground" onClick={avancar}>
              {i === PASSOS.length - 1 ? "Concluir" : "Próximo"} <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Copiloto */

interface Msg {
  de: "eu" | "bot";
  texto: string;
  capitulo?: string;
}

export function Copiloto({ nome }: { nome: string }) {
  const { estado, irPara } = useBP();
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, aberto]);

  const perguntar = (q: string) => {
    if (!q.trim()) return;
    const r = responder(q, estado);
    setMsgs((m) => [...m, { de: "eu", texto: q }, { de: "bot", texto: r.texto, capitulo: r.capitulo }]);
    setTexto("");
    tocar("passo");
  };

  return (
    <>
      <button
        type="button"
        data-tour="copiloto"
        onClick={() => {
          setAberto(!aberto);
          if (!aberto) tocar("abrir");
        }}
        className="bp-noprint fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-sky-400 px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-sky-500/30 transition hover:scale-[1.03]"
      >
        {aberto ? <X className="size-4" /> : <Sparkles className="size-4" />}
        Copiloto
      </button>
      {aberto && (
        <div className="bp-card fixed bottom-20 right-5 z-[70] flex h-[min(560px,calc(100vh-120px))] w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden p-0 shadow-2xl">
          <div className="bp-hero flex items-center gap-2 px-4 py-3">
            <Bot className="size-5" />
            <div>
              <p className="font-display text-sm font-bold">Copiloto Beach Park</p>
              <p className="text-[11px] opacity-80">Responde com os números atuais do estudo</p>
            </div>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {msgs.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Olá, {nome.split(" ")[0]}. Pergunte sobre a compra:</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGESTOES.map((s) => (
                    <button key={s} type="button" onClick={() => perguntar(s)} className="rounded-full border px-2.5 py-1 text-xs hover:border-primary hover:text-primary">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={cn("max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed", m.de === "eu" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
                {m.texto}
                {m.capitulo && (
                  <button
                    type="button"
                    className="mt-1.5 block text-xs font-semibold text-primary"
                    onClick={() => {
                      irPara(m.capitulo!);
                      setAberto(false);
                    }}
                  >
                    Abrir o capítulo →
                  </button>
                )}
              </div>
            ))}
            <div ref={fim} />
          </div>
          <form
            className="flex gap-2 border-t p-2"
            onSubmit={(e) => {
              e.preventDefault();
              perguntar(texto);
            }}
          >
            <input className="bp-input" placeholder="Pergunte ao Copiloto..." value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button type="submit" className="rounded-lg bg-primary px-3 text-primary-foreground" title="Enviar">
              <Send className="size-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
