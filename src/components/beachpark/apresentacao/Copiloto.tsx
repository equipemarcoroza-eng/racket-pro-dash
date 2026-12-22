import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Send, Sparkles, X } from "lucide-react";
import { responder, SUGESTOES } from "@/lib/beachpark/apresentacao/copiloto";
import { cn } from "@/lib/utils";
import { useAp } from "./contexto";

interface Msg {
  de: "eu" | "bot";
  texto: string;
  slide?: string;
  pronto?: boolean;
}

/** Texto do Copiloto aparecendo como se estivesse sendo escrito. */
function Escrevendo({ texto, onFim }: { texto: string; onFim: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setN(texto.length);
      onFim();
      return;
    }
    let i = 0;
    const t = setInterval(() => {
      i = Math.min(texto.length, i + 3);
      setN(i);
      if (i >= texto.length) {
        clearInterval(t);
        onFim();
      }
    }, 14);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto]);
  return <>{texto.slice(0, n)}</>;
}

export function Copiloto({ aberto, setAberto }: { aberto: boolean; setAberto: (v: boolean) => void }) {
  const ap = useAp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const fim = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, pensando]);

  useEffect(() => {
    if (aberto) setTimeout(() => entrada.current?.focus(), 150);
  }, [aberto]);

  const perguntar = (q: string) => {
    if (!q.trim() || pensando) return;
    setMsgs((m) => [...m, { de: "eu", texto: q }]);
    setTexto("");
    setPensando(true);
    setTimeout(() => {
      const r = responder(q, {
        versao: ap.versao,
        snap: ap.snap,
        resumo: ap.resumo,
        cenario: ap.cenario,
        cap: ap.cap,
        aluguel: ap.aluguel,
        estruturas: ap.estruturas,
        estrutura: ap.estrutura,
        modo: ap.inv.modo,
      });
      const existe = r.slide && document.getElementById(`ap-${r.slide}`);
      setMsgs((m) => [...m, { de: "bot", texto: r.texto, slide: existe ? r.slide : undefined }]);
      setPensando(false);
    }, 650);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        aria-expanded={aberto}
        className="ap-noprint group fixed bottom-5 right-5 z-[70] flex items-center gap-2.5 rounded-full border border-white/25 bg-[#0b0f33]/80 py-2 pl-2 pr-4 text-sm font-semibold shadow-2xl backdrop-blur-xl transition hover:scale-[1.03]"
      >
        <span className="relative grid size-9 place-items-center">
          <span className="ap-orbe-copiloto absolute inset-0 rounded-full" />
          <span className="absolute inset-[3px] rounded-full bg-[#0b0f33]" />
          {aberto ? <X className="relative size-4" /> : <Sparkles className="relative size-4" />}
        </span>
        Copiloto
      </button>

      {aberto && (
        <div className="ap-noprint ap-vidro !fixed bottom-20 right-5 z-[70] flex h-[min(600px,calc(100dvh-120px))] w-[min(420px,calc(100vw-24px))] flex-col !rounded-3xl !bg-[#0b0f33]/90 p-0 shadow-2xl" role="dialog" aria-label="Copiloto">
          <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
            <span className="relative grid size-10 place-items-center">
              <span className="ap-orbe-copiloto absolute inset-0 rounded-full blur-[2px]" />
              <span className="absolute inset-[3px] rounded-full bg-[#0b0f33]" />
              <Sparkles className="relative size-4" />
            </span>
            <div>
              <p className="ap-display font-bold">Copiloto</p>
              <p className="text-[11px] text-[color:var(--ap-ink-3)]">Responde com os números desta tela. Nada sai do seu navegador.</p>
            </div>
          </div>
          <div className="ap-scroll flex-1 space-y-3 overflow-y-auto p-4">
            {msgs.length === 0 && (
              <div>
                <p className="text-sm text-[color:var(--ap-ink-2)]">{ap.destinatario ? `Olá, ${ap.destinatario.split(" ")[0]}.` : "Olá."} Pergunte o que quiser sobre esta proposta:</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SUGESTOES[ap.versao].map((s) => (
                    <button key={s} type="button" onClick={() => perguntar(s)} className="ap-pilula !text-[12px] !font-medium">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  m.de === "eu" ? "ml-auto bg-gradient-to-br from-[#2a35c8] to-[#1c2394] text-white" : "border border-white/10 bg-white/[0.06]",
                )}
              >
                {m.de === "bot" && !m.pronto ? <Escrevendo texto={m.texto} onFim={() => setMsgs((ms) => ms.map((x, k) => (k === i ? { ...x, pronto: true } : x)))} /> : m.texto}
                {m.de === "bot" && m.pronto && m.slide && (
                  <button
                    type="button"
                    className="mt-2 flex items-center gap-1 text-xs font-bold text-[#a5abff]"
                    onClick={() => {
                      ap.irPara(m.slide!);
                      setAberto(false);
                    }}
                  >
                    Mostrar na apresentação <ArrowUpRight className="size-3.5" />
                  </button>
                )}
              </div>
            ))}
            {pensando && (
              <div className="ap-digitando w-fit rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-3 text-[color:var(--ap-ink-2)]">
                <span />
                <span />
                <span />
              </div>
            )}
            {msgs.length > 0 && !pensando && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGESTOES[ap.versao]
                  .filter((s) => !msgs.some((m) => m.texto === s))
                  .slice(0, 3)
                  .map((s) => (
                    <button key={s} type="button" onClick={() => perguntar(s)} className="ap-pilula !text-[11px] !font-medium opacity-80">
                      {s}
                    </button>
                  ))}
              </div>
            )}
            <div ref={fim} />
          </div>
          <form
            className="flex gap-2 border-t border-white/10 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              perguntar(texto);
            }}
          >
            <input ref={entrada} className="ap-input" placeholder="Pergunte ao Copiloto..." value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Pergunta" />
            <button type="submit" className="ap-botao !px-3" title="Enviar" disabled={!texto.trim() || pensando}>
              <Send className="size-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
