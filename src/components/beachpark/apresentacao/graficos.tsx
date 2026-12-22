// Gráficos em SVG próprios: se desenham ao entrar na tela, têm dica ao passar o mouse
// e imprimem bem. Cores das séries: --ap-s-equipe, --ap-s-arena, --ap-s-divida.

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { moeda, moedaCurta } from "@/lib/beachpark/model";
import type { MesEquipe } from "@/lib/beachpark/apresentacao/types";
import { cn } from "@/lib/utils";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const rotuloMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]}/${m.slice(2, 4)}`;

function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(800);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)));
    ro.observe(el);
    setW(Math.max(280, el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function escala(max: number, passos = 4) {
  if (max <= 0) return { topo: 1, marcas: [0] };
  const bruto = max / passos;
  const pot = Math.pow(10, Math.floor(Math.log10(bruto)));
  const passo = [1, 2, 2.5, 5, 10].map((k) => k * pot).find((p) => p >= bruto) ?? bruto;
  const topo = Math.ceil(max / passo) * passo;
  return { topo, marcas: Array.from({ length: Math.round(topo / passo) + 1 }, (_, i) => i * passo) };
}

function Dica({ x, y, largura, children }: { x: number; y: number; largura: number; children: ReactNode }) {
  const esquerda = x > largura - 220;
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-[180px] rounded-xl border border-white/15 bg-[#0b0f33]/95 px-3 py-2 text-xs shadow-2xl backdrop-blur"
      style={{ left: esquerda ? x - 12 : x + 12, top: Math.max(0, y - 10), transform: esquerda ? "translateX(-100%)" : undefined }}
    >
      {children}
    </div>
  );
}

const LinhaDica = ({ cor, rotulo, valor, tracejado }: { cor: string; rotulo: string; valor: string; tracejado?: boolean }) => (
  <div className="flex items-center justify-between gap-4 py-0.5">
    <span className="flex items-center gap-1.5 text-[color:var(--ap-ink-2)]">
      <span className="inline-block h-0.5 w-3 rounded" style={{ background: tracejado ? `repeating-linear-gradient(90deg, ${cor} 0 3px, transparent 3px 5px)` : cor, height: tracejado ? 2 : 8, width: tracejado ? 12 : 8, borderRadius: tracejado ? 0 : 3 }} />
      {rotulo}
    </span>
    <span className="ap-num font-semibold text-[color:var(--ap-ink)]">{valor}</span>
  </div>
);

export function Legenda({ itens, className }: { itens: { cor: string; rotulo: string; tracejado?: boolean }[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[color:var(--ap-ink-2)]", className)}>
      {itens.map((i) => (
        <span key={i.rotulo} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block"
            style={
              i.tracejado
                ? { width: 14, height: 2, background: `repeating-linear-gradient(90deg, ${i.cor} 0 4px, transparent 4px 7px)` }
                : { width: 10, height: 10, borderRadius: 3, background: i.cor }
            }
          />
          {i.rotulo}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Histórico da Equipe */

export function GraficoHistorico({ meses, altura = 300, trimestral = false }: { meses: MesEquipe[]; altura?: number; trimestral?: boolean }) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const dados = trimestral ? agruparTrimestres(meses) : meses.map((m) => ({ rotulo: rotuloMes(m.mes), receita: m.receita, despesa: m.despesa }));
  const pad = { l: 56, r: 96, t: 16, b: 30 };
  const iw = W - pad.l - pad.r;
  const ih = altura - pad.t - pad.b;
  const { topo, marcas } = escala(Math.max(...dados.map((d) => d.receita), 1));
  const x = (i: number) => pad.l + (dados.length <= 1 ? iw / 2 : (i * iw) / (dados.length - 1));
  const y = (v: number) => pad.t + ih - (v / topo) * ih;
  const linha = (k: "receita" | "despesa") => dados.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(" ");
  const area = `${linha("receita")} L${x(dados.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const passoRot = Math.max(1, Math.ceil(dados.length / Math.max(4, Math.floor(iw / 90))));
  const ult = dados[dados.length - 1];
  const h = hover !== null ? dados[hover] : null;

  return (
    <div ref={ref} className="relative w-full">
      <svg
        width={W}
        height={altura}
        className="block overflow-visible"
        role="img"
        aria-label={`Receita e despesa da Equipe Marco Roza, ${dados.length} ${trimestral ? "trimestres" : "meses"}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = e.clientX - r.left;
          const i = Math.round(((px - pad.l) / iw) * (dados.length - 1));
          setHover(i >= 0 && i < dados.length ? i : null);
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="ap-g-rec" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--ap-s-equipe)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--ap-s-equipe)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {marcas.map((m) => (
          <g key={m}>
            <line x1={pad.l} x2={pad.l + iw} y1={y(m)} y2={y(m)} stroke="var(--ap-line)" />
            <text x={pad.l - 10} y={y(m) + 4} textAnchor="end" className="fill-[color:var(--ap-ink-3)] text-[11px] ap-num">
              {moedaCurta(m)}
            </text>
          </g>
        ))}
        {dados.map((d, i) =>
          i % passoRot === 0 ? (
            <text key={i} x={x(i)} y={altura - 8} textAnchor="middle" className="fill-[color:var(--ap-ink-3)] text-[11px]">
              {d.rotulo}
            </text>
          ) : null,
        )}
        <path d={area} fill="url(#ap-g-rec)" className="ap-area" />
        <path d={linha("receita")} fill="none" stroke="var(--ap-s-equipe)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="ap-traco" style={{ "--len": 6000 } as CSSProperties} />
        <path d={linha("despesa")} fill="none" stroke="var(--ap-s-divida)" strokeWidth="2" strokeDasharray="0" strokeLinejoin="round" className="ap-traco" style={{ "--len": 6000, "--d": "500ms" } as CSSProperties} />
        {ult && (
          <g className="ap-area" style={{ "--d": "2200ms" } as CSSProperties}>
            <circle cx={x(dados.length - 1)} cy={y(ult.receita)} r="5" fill="var(--ap-s-equipe)" stroke="var(--ap-bg)" strokeWidth="2" />
            <text x={x(dados.length - 1) + 10} y={y(ult.receita) + 4} className="fill-[color:var(--ap-ink)] text-[12px] font-semibold">
              Receita
            </text>
            <circle cx={x(dados.length - 1)} cy={y(ult.despesa)} r="4" fill="var(--ap-s-divida)" stroke="var(--ap-bg)" strokeWidth="2" />
            <text x={x(dados.length - 1) + 10} y={y(ult.despesa) + 4} className="fill-[color:var(--ap-ink)] text-[12px] font-semibold">
              Despesa
            </text>
          </g>
        )}
        {hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(dados[hover].receita)} r="5" fill="var(--ap-s-equipe)" stroke="#fff" strokeWidth="2" />
            <circle cx={x(hover)} cy={y(dados[hover].despesa)} r="4" fill="var(--ap-s-divida)" stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <Dica x={x(hover)} y={y(h.receita)} largura={W}>
          <p className="mb-1 font-semibold text-[color:var(--ap-ink)]">{h.rotulo}</p>
          <LinhaDica cor="var(--ap-s-equipe)" rotulo="Receita" valor={moeda(h.receita)} />
          <LinhaDica cor="var(--ap-s-divida)" rotulo="Despesa" valor={moeda(h.despesa)} />
          <div className="mt-1 border-t border-white/10 pt-1">
            <LinhaDica cor="transparent" rotulo="Sobra" valor={moeda(h.receita - h.despesa)} />
          </div>
        </Dica>
      )}
    </div>
  );
}

function agruparTrimestres(meses: MesEquipe[]) {
  const mapa = new Map<string, { rotulo: string; receita: number; despesa: number }>();
  meses.forEach((m) => {
    const t = Math.floor((Number(m.mes.slice(5, 7)) - 1) / 3) + 1;
    const k = `${m.mes.slice(0, 4)}-${t}`;
    const atual = mapa.get(k) ?? { rotulo: `${t}T/${m.mes.slice(2, 4)}`, receita: 0, despesa: 0 };
    atual.receita += m.receita;
    atual.despesa += m.despesa;
    mapa.set(k, atual);
  });
  return [...mapa.values()];
}

/* ------------------------------------------------------------------ Capacidade de pagamento */

export interface ItemCapacidade {
  id: string;
  rotulo: string;
  equipe: number;
  arena: number;
  servico: number;
  destaque?: boolean;
}

export function GraficoCapacidade({ itens, altura = 340, onEscolher }: { itens: ItemCapacidade[]; altura?: number; onEscolher?: (id: string) => void }) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const [hover, setHover] = useState<{ i: number; parte: string } | null>(null);
  const pad = { l: 56, r: 16, t: 28, b: 44 };
  const iw = W - pad.l - pad.r;
  const ih = altura - pad.t - pad.b;
  const { topo, marcas } = escala(Math.max(...itens.map((d) => Math.max(d.equipe + Math.max(0, d.arena), d.servico)), 1));
  const y = (v: number) => pad.t + ih - (Math.max(0, v) / topo) * ih;
  const banda = iw / itens.length;
  const bw = Math.min(120, banda * 0.46);

  return (
    <div ref={ref} className="relative w-full">
      <svg width={W} height={altura} className="block overflow-visible" role="img" aria-label="Geração mensal da Equipe e da Arena contra as parcelas, por cenário">
        {marcas.map((m) => (
          <g key={m}>
            <line x1={pad.l} x2={pad.l + iw} y1={y(m)} y2={y(m)} stroke="var(--ap-line)" />
            <text x={pad.l - 10} y={y(m) + 4} textAnchor="end" className="fill-[color:var(--ap-ink-3)] text-[11px] ap-num">
              {moedaCurta(m)}
            </text>
          </g>
        ))}
        {itens.map((d, i) => {
          const cx = pad.l + banda * i + banda / 2;
          const x0 = cx - bw / 2;
          const yEq = y(d.equipe);
          const arena = Math.max(0, d.arena);
          const yAr = y(d.equipe + arena);
          const sobra = d.equipe + d.arena - d.servico;
          const op = d.destaque === false ? 0.45 : 1;
          return (
            <g key={d.id} opacity={op} style={{ cursor: onEscolher ? "pointer" : undefined, transition: "opacity .3s" }} onClick={() => onEscolher?.(d.id)}>
              {/* Equipe (base) */}
              <rect
                x={x0}
                y={yEq}
                width={bw}
                height={Math.max(0, y(0) - yEq)}
                rx="4"
                fill="var(--ap-s-equipe)"
                className="ap-barra"
                style={{ "--d": `${i * 120}ms` } as CSSProperties}
                onPointerEnter={() => setHover({ i, parte: "equipe" })}
                onPointerLeave={() => setHover(null)}
              />
              {/* Arena (topo), com 2px de respiro */}
              {arena > 0 && (
                <rect
                  x={x0}
                  y={yAr}
                  width={bw}
                  height={Math.max(0, yEq - yAr - 2)}
                  rx="4"
                  fill="var(--ap-s-arena)"
                  className="ap-barra"
                  style={{ "--d": `${300 + i * 120}ms` } as CSSProperties}
                  onPointerEnter={() => setHover({ i, parte: "arena" })}
                  onPointerLeave={() => setHover(null)}
                />
              )}
              {/* Parcelas */}
              <line x1={x0 - 14} x2={x0 + bw + 14} y1={y(d.servico)} y2={y(d.servico)} stroke="var(--ap-s-divida)" strokeWidth="2.5" strokeDasharray="6 4" className="ap-area" style={{ "--d": `${900 + i * 120}ms` } as CSSProperties} />
              <text x={cx} y={yAr - 10} textAnchor="middle" className={cn("text-[12px] font-bold ap-num ap-area", sobra >= 0 ? "fill-[color:var(--ap-pos)]" : "fill-[color:var(--ap-neg)]")} style={{ "--d": `${1200 + i * 120}ms` } as CSSProperties}>
                {sobra >= 0 ? "+" : "−"}
                {moedaCurta(Math.abs(sobra)).replace("−", "")}
              </text>
              <text x={cx} y={altura - 18} textAnchor="middle" className="fill-[color:var(--ap-ink)] text-[13px] font-semibold">
                {d.rotulo}
              </text>
              <text x={cx} y={altura - 3} textAnchor="middle" className="fill-[color:var(--ap-ink-3)] text-[11px]">
                sobra/mês
              </text>
            </g>
          );
        })}
      </svg>
      {hover && (
        <Dica x={pad.l + banda * hover.i + banda / 2 + bw / 2} y={y(itens[hover.i].equipe + Math.max(0, itens[hover.i].arena))} largura={W}>
          <p className="mb-1 font-semibold">{itens[hover.i].rotulo}</p>
          <LinhaDica cor="var(--ap-s-equipe)" rotulo="Equipe Marco Roza" valor={moeda(itens[hover.i].equipe)} />
          <LinhaDica cor="var(--ap-s-arena)" rotulo="Arena Beach Park" valor={moeda(itens[hover.i].arena)} />
          <LinhaDica cor="var(--ap-s-divida)" rotulo="Parcelas (pico)" valor={moeda(itens[hover.i].servico)} tracejado />
        </Dica>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Caixa acumulado */

export interface SerieCaixa {
  id: string;
  rotulo: string;
  pontos: number[];
  destaque: boolean;
}

export function GraficoCaixa({ series, altura = 280, inicio = 0 }: { series: SerieCaixa[]; altura?: number; inicio?: number }) {
  const [ref, W] = useLargura<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = Math.max(...series.map((s) => s.pontos.length), 1);
  const todos = series.flatMap((s) => [inicio, ...s.pontos]);
  const minV = Math.min(0, ...todos);
  const maxV = Math.max(0, ...todos);
  const pad = { l: 64, r: 110, t: 16, b: 28 };
  const iw = W - pad.l - pad.r;
  const ih = altura - pad.t - pad.b;
  const amp = maxV - minV || 1;
  const x = (i: number) => pad.l + (i * iw) / n;
  const y = (v: number) => pad.t + ((maxV - v) / amp) * ih;
  const path = (p: number[]) => [inicio, ...p].map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const ativo = series.find((s) => s.destaque) ?? series[0];
  const marcasY = escala(Math.max(Math.abs(minV), Math.abs(maxV)), 3).marcas.flatMap((m) => (m === 0 ? [0] : [m, -m])).filter((m) => m >= minV - 1 && m <= maxV + 1);

  return (
    <div ref={ref} className="relative w-full">
      <svg
        width={W}
        height={altura}
        className="block overflow-visible"
        role="img"
        aria-label={`Caixa acumulado mês a mês, cenário ${ativo?.rotulo}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - r.left - pad.l) / iw) * n);
          setHover(i >= 1 && i <= n ? i : null);
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="ap-g-caixa" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#8b92ff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#8b92ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {marcasY.map((m) => (
          <g key={m}>
            <line x1={pad.l} x2={pad.l + iw} y1={y(m)} y2={y(m)} stroke={m === 0 ? "rgba(255,255,255,0.45)" : "var(--ap-line)"} />
            <text x={pad.l - 10} y={y(m) + 4} textAnchor="end" className="fill-[color:var(--ap-ink-3)] text-[11px] ap-num">
              {moedaCurta(m)}
            </text>
          </g>
        ))}
        {Array.from({ length: Math.floor(n / 12) + 1 }, (_, k) => k * 12).map((m) => (
          <text key={m} x={x(m)} y={altura - 6} textAnchor="middle" className="fill-[color:var(--ap-ink-3)] text-[11px]">
            {m === 0 ? "compra" : `${m / 12}º ano`}
          </text>
        ))}
        {ativo && <path d={`${path(ativo.pontos)} L${x(ativo.pontos.length)},${y(Math.max(minV, Math.min(0, maxV)))} L${x(0)},${y(Math.max(minV, Math.min(0, maxV)))} Z`} fill="url(#ap-g-caixa)" className="ap-area" />}
        {series
          .filter((s) => !s.destaque)
          .map((s) => (
            <path key={s.id} d={path(s.pontos)} fill="none" stroke="rgba(226,230,255,0.35)" strokeWidth="1.5" strokeDasharray="4 4" />
          ))}
        {ativo && <path key={ativo.id + ativo.pontos.length} d={path(ativo.pontos)} fill="none" stroke="#a5abff" strokeWidth="3" strokeLinejoin="round" className="ap-traco" style={{ "--len": 5000 } as CSSProperties} />}
        {rotulosFinais(series.map((s) => ({ s, v: s.pontos[s.pontos.length - 1] ?? 0 })).map((o) => ({ ...o, yy: y(o.v) + 4 }))).map(({ s, v, yy }) => (
          <text key={s.id} x={x(s.pontos.length) + 8} y={yy} className={cn("text-[11px] ap-num", s.destaque ? "fill-[color:var(--ap-ink)] font-bold" : "fill-[color:var(--ap-ink-3)]")}>
            {s.rotulo} {moedaCurta(v)}
          </text>
        ))}
        {hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 3" />
            {ativo && <circle cx={x(hover)} cy={y(ativo.pontos[hover - 1])} r="5" fill="#a5abff" stroke="#fff" strokeWidth="2" />}
          </g>
        )}
      </svg>
      {hover !== null && ativo && (
        <Dica x={x(hover)} y={y(ativo.pontos[hover - 1])} largura={W}>
          <p className="mb-1 font-semibold">Mês {hover}</p>
          {series.map((s) => (
            <LinhaDica key={s.id} cor={s.destaque ? "#a5abff" : "rgba(226,230,255,0.4)"} rotulo={s.rotulo} valor={moeda(s.pontos[hover - 1] ?? 0)} tracejado={!s.destaque} />
          ))}
        </Dica>
      )}
    </div>
  );
}

/** Afasta verticalmente os rótulos do fim das linhas para não se sobreporem. */
function rotulosFinais<T extends { yy: number }>(itens: T[], min = 15): T[] {
  const ord = [...itens].sort((a, b) => a.yy - b.yy);
  for (let i = 1; i < ord.length; i++) if (ord[i].yy - ord[i - 1].yy < min) ord[i] = { ...ord[i], yy: ord[i - 1].yy + min };
  return ord;
}

/* ------------------------------------------------------------------ Barras horizontais */

/**
 * Barras horizontais. Com `ref` em cada item, a barra clara mostra a referência (a projeção
 * cheia) e a barra cheia mostra o valor do cenário, com as duas colunas de números ao lado.
 */
export function BarrasH({
  itens,
  cor = "var(--ap-s-arena)",
  formato = moedaCurta,
  rotuloRef,
  rotuloValor,
}: {
  itens: { rotulo: string; valor: number; ref?: number; nota?: string }[];
  cor?: string;
  formato?: (v: number) => string;
  rotuloRef?: string;
  rotuloValor?: string;
}) {
  const comRef = itens.some((i) => i.ref !== undefined);
  const max = Math.max(...itens.map((i) => Math.max(i.valor, i.ref ?? 0)), 1);
  const colunas = comRef ? "grid-cols-[minmax(0,1fr)_auto_auto] sm:grid-cols-[minmax(110px,160px)_1fr_auto_auto]" : "grid-cols-[minmax(110px,160px)_1fr_auto]";
  return (
    <div>
      {comRef && (rotuloRef || rotuloValor) && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[color:var(--ap-ink-2)]">
            <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2 w-4 rounded-full bg-white/20" />Projeção do Marco</span>
            <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2 w-4 rounded-full" style={{ background: cor }} />Entra na conta</span>
          </div>
          <div className={`mb-2 grid ${colunas} gap-3 text-[11px] uppercase tracking-wider text-[color:var(--ap-ink-3)]`}>
            <span />
            <span className="hidden sm:block" />
            <span className="w-[4.5rem] sm:w-24 text-right">{rotuloRef}</span>
            <span className="w-[4.5rem] sm:w-24 text-right">{rotuloValor}</span>
          </div>
        </>
      )}
      <ul className="space-y-2.5">
        {itens.map((it, k) => (
          <li key={it.rotulo} className={`group grid ${colunas} items-center gap-3 text-sm`} title={it.nota}>
            <span className="truncate text-[color:var(--ap-ink-2)]">{it.rotulo}</span>
            <span className={`relative h-3 overflow-hidden rounded-full bg-white/[0.06] ${comRef ? "hidden sm:block" : ""}`}>
              {it.ref !== undefined && (
                <span className="ap-barra-h absolute inset-y-0 left-0 block rounded-full bg-white/20" style={{ width: `${(it.ref / max) * 100}%`, "--d": `${k * 90}ms` } as CSSProperties} />
              )}
              <span className="ap-barra-h relative block h-full rounded-full" style={{ width: `${(it.valor / max) * 100}%`, background: cor, "--d": `${k * 90 + 120}ms` } as CSSProperties} />
            </span>
            {comRef && <span className="ap-num w-[4.5rem] sm:w-24 whitespace-nowrap text-right text-[color:var(--ap-ink-3)]">{formato(it.ref ?? 0)}</span>}
            <span className="ap-num w-[4.5rem] sm:w-24 whitespace-nowrap text-right font-semibold">{formato(it.valor)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ Barra segmentada (usos do crédito) */

const TONS_USO = ["#8b92ff", "#5a63e8", "#3a43c4", "#e7b75a"];

export function BarraUsos({ usos }: { usos: { id: string; nome: string; valor: number }[] }) {
  const total = usos.reduce((a, u) => a + u.valor, 0) || 1;
  return (
    <div>
      <div className="flex h-16 w-full gap-[3px] overflow-hidden rounded-2xl" role="img" aria-label={usos.map((u) => `${u.nome}: ${moeda(u.valor)}`).join("; ")}>
        {usos.map((u, i) => (
          <div
            key={u.id}
            className="ap-barra-h relative flex items-end p-2.5 text-[11px] font-bold text-white first:rounded-l-2xl last:rounded-r-2xl"
            style={{ width: `${(u.valor / total) * 100}%`, background: `linear-gradient(180deg, ${TONS_USO[i % 4]}, ${TONS_USO[i % 4]}cc)`, color: i === 3 ? "#1a1300" : "#fff", "--d": `${i * 160}ms` } as CSSProperties}
            title={`${u.nome}: ${moeda(u.valor)}`}
          >
            <span className="ap-num">{Math.round((u.valor / total) * 100)}%</span>
          </div>
        ))}
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {usos.map((u, i) => (
          <li key={u.id} className="flex items-start gap-2.5">
            <span className="mt-1 inline-block size-3 shrink-0 rounded" style={{ background: TONS_USO[i % 4] }} />
            <span>
              <span className="block text-sm text-[color:var(--ap-ink-2)]">{u.nome}</span>
              <span className="ap-num block text-lg font-bold">{moeda(u.valor)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
