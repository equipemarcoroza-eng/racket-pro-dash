// Efeitos visuais das apresentações: revelação ao rolar, números que contam, vidro com
// brilho que segue o mouse, cilindro de líquido, medidor e marca d'água.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const semMovimento = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** true quando o elemento entra na tela (uma vez). */
export function useEmVista<T extends Element>(limiar = 0.18) {
  const ref = useRef<T>(null);
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || semMovimento()) {
      setVisivel(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisivel(true);
          obs.disconnect();
        }
      },
      { threshold: limiar },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [limiar]);
  return [ref, visivel] as const;
}

export function Slide({ id, className, children, rotulo }: { id: string; className?: string; children: ReactNode; rotulo: string }) {
  const [ref, visivel] = useEmVista<HTMLElement>(0.12);
  return (
    <section ref={ref} id={`ap-${id}`} data-slide={id} aria-label={rotulo} className={cn("ap-slide", visivel && "ap-visivel", className)}>
      <div className="mx-auto w-full max-w-[1320px]">{children}</div>
    </section>
  );
}

export function Revelar({ d = 0, className, children, as: Tag = "div" }: { d?: number; className?: string; children: ReactNode; as?: "div" | "p" | "span" | "li" }) {
  return (
    <Tag className={cn("ap-revelar", className)} style={{ "--d": `${d}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** Título com as palavras entrando uma a uma. Trechos entre ** ficam em destaque com gradiente. */
export function TituloAnimado({ texto, className, atraso = 0 }: { texto: string; className?: string; atraso?: number }) {
  const partes = texto.split(/(\*\*[^*]+\*\*)/).filter(Boolean);
  let i = 0;
  return (
    <h2 className={cn("ap-display font-extrabold", className)} style={{ lineHeight: 1.04 }}>
      {partes.map((p, k) => {
        const destaque = p.startsWith("**");
        const palavras = p.replace(/\*\*/g, "").split(/(\s+)/);
        return (
          <span key={k}>
            {palavras.map((w, j) =>
              /^\s+$/.test(w) ? (
                w
              ) : (
                // o gradiente vai em cada palavra: background-clip não atravessa elementos inline-block
                <span key={j} className={cn("ap-palavra", destaque && "ap-titulo-grad")} style={{ "--d": `${atraso + i++ * 55}ms` } as CSSProperties}>
                  {w}
                </span>
              ),
            )}
          </span>
        );
      })}
    </h2>
  );
}

/** Número que conta até o valor quando aparece e desliza entre valores quando muda. */
export function Contador({ valor, formato, duracao = 1600, className }: { valor: number; formato: (v: number) => string; duracao?: number; className?: string }) {
  const [ref, visivel] = useEmVista<HTMLSpanElement>(0.2);
  const [mostrado, setMostrado] = useState(0);
  const atual = useRef(0);
  useEffect(() => {
    if (!visivel) return;
    if (!Number.isFinite(valor) || semMovimento()) {
      atual.current = valor;
      setMostrado(valor);
      return;
    }
    const de = atual.current;
    const t0 = performance.now();
    const dur = de === 0 ? duracao : 600;
    let raf = 0;
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      const v = de + (valor - de) * e;
      atual.current = v;
      setMostrado(v);
      if (k < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [valor, visivel, duracao]);
  return (
    <span ref={ref} className={cn("ap-num", className)}>
      {Number.isFinite(valor) ? formato(mostrado) : formato(valor)}
    </span>
  );
}

/** Cartão de vidro com brilho que acompanha o mouse. */
export function Vidro({ className, children, tom, style }: { className?: string; children: ReactNode; tom?: "safira" | "ouro"; style?: CSSProperties }) {
  return (
    <div
      className={cn("ap-vidro", tom === "safira" && "ap-safira", tom === "ouro" && "ap-ouro", className)}
      style={style}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}

/** Cilindro de vidro com líquido, ondas e bolhas. `nivel` de 0 a 1. */
export function Cilindro({ nivel, cor, className, rotulo }: { nivel: number; cor: string; className?: string; rotulo: string }) {
  const [ref, visivel] = useEmVista<HTMLDivElement>(0.3);
  const alt = Math.max(0, Math.min(1, nivel)) * 100;
  const onda = (opac: number) =>
    `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 22' preserveAspectRatio='none'><path d='M0 11 Q 25 0 50 11 T 100 11 T 150 11 T 200 11 V22 H0 Z' fill='${encodeURIComponent(cor)}' fill-opacity='${opac}'/></svg>")`;
  return (
    <div ref={ref} className={cn("ap-cilindro", className)} role="img" aria-label={rotulo}>
      <div className="ap-liquido" style={{ height: visivel ? `${alt}%` : "0%", background: `linear-gradient(180deg, ${cor}, ${cor}cc 60%, ${cor}99)` }}>
        <div className="ap-onda" style={{ backgroundImage: onda(1), backgroundSize: "50% 100%" }} />
        <div className="ap-onda ap-onda-2" style={{ backgroundImage: onda(0.7), backgroundSize: "50% 100%" }} />
        {[18, 46, 70].map((l, i) => (
          <span key={l} className="ap-bolha" style={{ left: `${l}%`, width: 6 + i * 2, height: 6 + i * 2, animationDelay: `${i * 1.1}s` }} />
        ))}
      </div>
      <div className="ap-reflexo-cil" />
    </div>
  );
}

/** Medidor em arco para o índice de cobertura da dívida. */
export function Medidor({ valor, max = 2.5, faixas, className }: { valor: number; max?: number; faixas: { ate: number; cor: string }[]; className?: string }) {
  const [ref, visivel] = useEmVista<SVGSVGElement>(0.3);
  const r = 90;
  const c = Math.PI * r;
  const k = Math.max(0, Math.min(1, (Number.isFinite(valor) ? valor : max) / max));
  const cor = faixas.find((f) => valor <= f.ate)?.cor ?? faixas[faixas.length - 1].cor;
  const ang = Math.PI * (1 - (visivel ? k : 0));
  return (
    <svg ref={ref} viewBox="0 0 220 128" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ap-med-g" x1="0" x2="1">
          <stop offset="0%" stopColor={cor} stopOpacity="0.5" />
          <stop offset="100%" stopColor={cor} />
        </linearGradient>
      </defs>
      <path d="M20 110 A90 90 0 0 1 200 110" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="14" strokeLinecap="round" />
      <path
        d="M20 110 A90 90 0 0 1 200 110"
        fill="none"
        stroke="url(#ap-med-g)"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - (visivel ? k : 0))}
        style={{ transition: "stroke-dashoffset 1.6s cubic-bezier(0.16,1,0.3,1), stroke 0.4s" }}
      />
      {/* marca de 1,0× (a geração paga exatamente as parcelas) */}
      {(() => {
        const a = Math.PI * (1 - 1 / max);
        return <line x1={110 + 72 * Math.cos(a)} y1={110 - 72 * Math.sin(a)} x2={110 + 104 * Math.cos(a)} y2={110 - 104 * Math.sin(a)} stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeDasharray="3 3" />;
      })()}
      <circle cx={110 + r * Math.cos(ang)} cy={110 - r * Math.sin(ang)} r="9" fill="#fff" stroke={cor} strokeWidth="4" style={{ transition: "cx 1.6s cubic-bezier(0.16,1,0.3,1), cy 1.6s cubic-bezier(0.16,1,0.3,1)" }} />
    </svg>
  );
}

export function MarcaDagua({ texto }: { texto: string }) {
  return (
    <div className="ap-marca" aria-hidden="true">
      {Array.from({ length: 72 }, (_, i) => (
        <span key={i}>{texto}</span>
      ))}
    </div>
  );
}

export function Fundo() {
  return (
    <div className="ap-fundo" aria-hidden="true">
      <div className="ap-quadra" />
      <div className="ap-orb ap-orb-1" />
      <div className="ap-orb ap-orb-2" />
      <div className="ap-orb ap-orb-3" />
      <div className="ap-orb ap-orb-4" />
      <div className="ap-grao" />
    </div>
  );
}
