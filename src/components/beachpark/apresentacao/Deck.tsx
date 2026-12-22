import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Expand, Printer, Shrink } from "lucide-react";
import logoEquipe from "@/assets/logo.png";
import type { Proposta, Snapshot, VersaoApresentacao } from "@/lib/beachpark/apresentacao/types";
import { cn } from "@/lib/utils";
import { ProvedorAp } from "./contexto";
import { Copiloto } from "./Copiloto";
import { Fundo, MarcaDagua } from "./efeitos";
import { SlideEstruturas, SlideSimulador } from "./simulador";
import { SlideArena, SlideArenaNumeros, SlideCapa, SlideCapacidade, SlidePedido, SlidePlano, SlideProximos, SlideQuanto, SlideQuem, SlideRiscos } from "./slides";
import "./apresentacao.css";

const ROTEIRO: Record<VersaoApresentacao, { id: string; rotulo: string; C: () => JSX.Element }[]> = {
  sicoob: [
    { id: "capa", rotulo: "Início", C: SlideCapa },
    { id: "quem", rotulo: "Quem pede", C: SlideQuem },
    { id: "arena", rotulo: "A oportunidade", C: SlideArena },
    { id: "plano", rotulo: "O plano", C: SlidePlano },
    { id: "arena-numeros", rotulo: "A Arena em números", C: SlideArenaNumeros },
    { id: "capacidade", rotulo: "Capacidade de pagamento", C: SlideCapacidade },
    { id: "simulador", rotulo: "Simulador", C: SlideSimulador },
    { id: "riscos", rotulo: "Riscos", C: SlideRiscos },
    { id: "pedido", rotulo: "O pedido", C: SlidePedido },
  ],
  investidores: [
    { id: "capa", rotulo: "Início", C: SlideCapa },
    { id: "quem", rotulo: "Quem vai operar", C: SlideQuem },
    { id: "arena", rotulo: "A oportunidade", C: SlideArena },
    { id: "quanto", rotulo: "Quanto é preciso", C: SlideQuanto },
    { id: "arena-numeros", rotulo: "A Arena em números", C: SlideArenaNumeros },
    { id: "estruturas", rotulo: "Formas de participar", C: SlideEstruturas },
    { id: "riscos", rotulo: "Riscos", C: SlideRiscos },
    { id: "proximos", rotulo: "Próximos passos", C: SlideProximos },
  ],
};

const irPara = (id: string) => document.getElementById(`ap-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function Deck({
  snap,
  versao,
  destinatario,
  onProposta,
  propostaInicial,
  barra,
  rodape,
}: {
  snap: Snapshot;
  versao: VersaoApresentacao;
  destinatario?: string;
  onProposta?: (p: Proposta) => void;
  propostaInicial?: Proposta;
  /** botões extras no topo (modo do membro) */
  barra?: ReactNode;
  rodape?: string;
}) {
  const roteiro = ROTEIRO[versao];
  const [atual, setAtual] = useState(roteiro[0].id);
  const [progresso, setProgresso] = useState(0);
  const [cheia, setCheia] = useState(false);
  const [copiloto, setCopiloto] = useState(false);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (es) => {
        const v = es.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (v) setAtual((v.target as HTMLElement).dataset.slide ?? roteiro[0].id);
      },
      { threshold: [0.25, 0.5, 0.75] },
    );
    document.querySelectorAll("[data-slide]").forEach((el) => obs.observe(el));
    const rolar = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgresso(h > 0 ? window.scrollY / h : 0);
    };
    window.addEventListener("scroll", rolar, { passive: true });
    const tela = () => setCheia(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", tela);
    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", rolar);
      document.removeEventListener("fullscreenchange", tela);
    };
  }, [roteiro, versao]);

  const alternarTela = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => undefined);
  }, []);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (alvo.closest("input, textarea, select, [role='dialog']") || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = roteiro.findIndex((s) => s.id === atual);
      if (["ArrowDown", "PageDown", "ArrowRight"].includes(e.key) || (e.key === " " && !e.shiftKey)) {
        e.preventDefault();
        irPara(roteiro[Math.min(roteiro.length - 1, i + 1)].id);
      } else if (["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key) || (e.key === " " && e.shiftKey)) {
        e.preventDefault();
        irPara(roteiro[Math.max(0, i - 1)].id);
      } else if (e.key === "Home") {
        e.preventDefault();
        irPara(roteiro[0].id);
      } else if (e.key === "End") {
        e.preventDefault();
        irPara(roteiro[roteiro.length - 1].id);
      } else if (e.key.toLowerCase() === "f") {
        alternarTela();
      } else if (e.key.toLowerCase() === "c") {
        setCopiloto((v) => !v);
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [atual, roteiro, alternarTela]);

  const indice = roteiro.findIndex((s) => s.id === atual);
  const marca = destinatario ? `Confidencial · ${destinatario}` : null;

  return (
    <ProvedorAp key={versao} snap={snap} versao={versao} destinatario={destinatario} onProposta={onProposta} propostaInicial={propostaInicial} irPara={irPara}>
      <div className="ap-scope relative min-h-screen">
        <Fundo />
        {marca && <MarcaDagua texto={marca} />}

        {/* progresso */}
        <div className="ap-noprint fixed inset-x-0 top-0 z-[65] h-[3px] bg-white/5">
          <div className="h-full bg-gradient-to-r from-[#6b74ff] via-[#a5abff] to-[#de392a] transition-[width] duration-150" style={{ width: `${progresso * 100}%` }} />
        </div>

        {/* topo */}
        <header className="ap-noprint fixed inset-x-0 top-0 z-[64] px-4 pt-3 md:px-6">
          <div className="ap-vidro mx-auto flex max-w-[1400px] items-center justify-between gap-3 !rounded-2xl px-3 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <img src={logoEquipe} alt="" className="size-8 shrink-0" />
              <div className="min-w-0 leading-tight">
                <p className="ap-display truncate text-sm font-bold">Arena Beach Park</p>
                <p className="truncate text-[11px] text-[color:var(--ap-ink-3)]">{versao === "sicoob" ? "Proposta de crédito · Sicoob" : "Oportunidade de investimento"}</p>
              </div>
            </div>
            <div className="hidden items-center gap-2 text-xs text-[color:var(--ap-ink-3)] md:flex">
              <span className="ap-num font-semibold text-[color:var(--ap-ink)]">{String(indice + 1).padStart(2, "0")}</span>/<span className="ap-num">{String(roteiro.length).padStart(2, "0")}</span>
              <span className="ml-1">{roteiro[indice]?.rotulo}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {barra}
              <button type="button" className="ap-pilula" onClick={() => window.print()} title="Salvar em PDF">
                <Printer className="size-3.5" />
                <span className="hidden sm:inline">PDF</span>
              </button>
              <button type="button" className="ap-pilula" onClick={alternarTela} title="Tela cheia (F)">
                {cheia ? <Shrink className="size-3.5" /> : <Expand className="size-3.5" />}
                <span className="hidden sm:inline">{cheia ? "Sair" : "Apresentar"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* trilho */}
        <nav className="ap-noprint fixed right-3 top-1/2 z-[63] hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex" aria-label="Seções">
          {roteiro.map((s) => (
            <button key={s.id} type="button" data-ativo={s.id === atual} className="ap-trilho-item flex items-center gap-3 py-0.5" onClick={() => irPara(s.id)} aria-label={s.rotulo} aria-current={s.id === atual ? "step" : undefined}>
              <span className="ap-trilho-rotulo rounded-lg bg-[#0b0f33]/90 px-2 py-1 text-xs font-semibold backdrop-blur">{s.rotulo}</span>
              <span className="ap-trilho-ponto" />
            </button>
          ))}
        </nav>

        <main className="relative">
          {roteiro.map(({ id, C }) => (
            <C key={id} />
          ))}
          <footer className="relative z-[1] mx-auto max-w-[1320px] px-5 pb-24 pt-6 text-xs text-[color:var(--ap-ink-3)] md:px-12">
            <div className="border-t border-white/10 pt-5">
              Documento confidencial{destinatario ? `, preparado para ${destinatario}` : ""}. {rodape ?? ""} Os números da Equipe Marco Roza vêm do sistema de gestão da Equipe. Os da Arena são projeções do estudo de viabilidade, porque o dono atual ainda não abriu os números. Não é laudo de avaliação.
              <span className={cn("ap-noprint ml-1")}> Atalhos: setas para navegar, F para tela cheia, C para o Copiloto.</span>
            </div>
          </footer>
        </main>

        <Copiloto aberto={copiloto} setAberto={setCopiloto} />
      </div>
    </ProvedorAp>
  );
}
