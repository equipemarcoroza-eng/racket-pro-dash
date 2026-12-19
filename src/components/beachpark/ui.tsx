import { createContext, useContext, useState, type ReactNode } from "react";
import { Info, Sparkles, Table2, BarChart3 } from "lucide-react";
import type { BeachParkState, Cenario } from "@/lib/beachpark/types";
import type { Resultado } from "@/lib/beachpark/model";
import { cn } from "@/lib/utils";

export interface BPContexto {
  estado: BeachParkState;
  setEstado: (fn: (s: BeachParkState) => BeachParkState) => void;
  cenario: Cenario;
  resultado: Resultado;
  resultados: Resultado[];
  irPara: (id: string) => void;
}

export const BPContext = createContext<BPContexto | null>(null);
export const useBP = () => {
  const c = useContext(BPContext);
  if (!c) throw new Error("useBP fora do BeachPark");
  return c;
};

/** Cores fixas por cenário (ordem validada para daltonismo nos modos claro e escuro). */
export const COR_CENARIO: Record<string, string> = {
  planilha: "var(--bp-s1)",
  otimista: "var(--bp-s3)",
  realista: "var(--bp-s4)",
  conservador: "var(--bp-s2)",
};
export const corCenario = (id: string, i = 0) => COR_CENARIO[id] ?? ["var(--bp-s1)", "var(--bp-s2)", "var(--bp-s3)", "var(--bp-s4)"][i % 4];

export function Capitulo({
  id,
  numero,
  titulo,
  subtitulo,
  children,
  acao,
}: {
  id: string;
  numero: number;
  titulo: string;
  subtitulo?: string;
  children: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <section id={`cap-${id}`} data-tour={`cap-${id}`} className="scroll-mt-24 space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Capítulo {numero}</p>
          <h2 className="mt-1 text-2xl font-bold md:text-[1.7rem]">{titulo}</h2>
          {subtitulo && <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{subtitulo}</p>}
        </div>
        {acao}
      </header>
      {children}
    </section>
  );
}

export function Kpi({
  titulo,
  valor,
  detalhe,
  info,
  destaque,
  icone,
}: {
  titulo: string;
  valor: string;
  detalhe?: string;
  info?: string;
  destaque?: boolean;
  icone?: ReactNode;
}) {
  return (
    <article className={cn("bp-kpi relative overflow-hidden p-4 md:p-5", destaque && "ring-2 ring-sky-300/60 dark:ring-blue-950/30")}>
      <div className="bp-accent-bar absolute inset-x-0 top-0 h-1.5" />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-85">{titulo}</p>
        {icone && (
          <span className="flex size-8 items-center justify-center rounded-lg border border-white/20 bg-white/15 backdrop-blur-md dark:border-transparent dark:bg-blue-950/10">
            {icone}
          </span>
        )}
      </div>
      <p className="bp-num mt-2 font-display text-xl font-bold md:text-2xl">{valor}</p>
      <div className="mt-1 flex items-center gap-1.5">
        {detalhe && <p className="text-xs opacity-80">{detalhe}</p>}
        {info && (
          <span title={info} className="cursor-help opacity-70">
            <Info className="size-3.5" />
          </span>
        )}
      </div>
    </article>
  );
}

export function Card({ className, children, titulo, descricao, acao }: { className?: string; children: ReactNode; titulo?: string; descricao?: string; acao?: ReactNode }) {
  return (
    <div className={cn("bp-card p-4 md:p-5", className)}>
      {(titulo || acao) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            {titulo && <h3 className="text-base font-semibold">{titulo}</h3>}
            {descricao && <p className="mt-0.5 text-sm text-muted-foreground">{descricao}</p>}
          </div>
          {acao}
        </div>
      )}
      {children}
    </div>
  );
}

/** Cartão de gráfico com alternância para tabela (acessibilidade e conferência). */
export function ChartCard({
  titulo,
  descricao,
  grafico,
  tabela,
  className,
}: {
  titulo: string;
  descricao?: string;
  grafico: ReactNode;
  tabela: ReactNode;
  className?: string;
}) {
  const [modo, setModo] = useState<"grafico" | "tabela">("grafico");
  return (
    <Card
      className={className}
      titulo={titulo}
      descricao={descricao}
      acao={
        <button
          type="button"
          onClick={() => setModo(modo === "grafico" ? "tabela" : "grafico")}
          className="bp-noprint inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          {modo === "grafico" ? <Table2 className="size-3.5" /> : <BarChart3 className="size-3.5" />}
          {modo === "grafico" ? "Ver tabela" : "Ver gráfico"}
        </button>
      }
    >
      {modo === "grafico" ? grafico : <div className="max-h-[360px] overflow-auto">{tabela}</div>}
    </Card>
  );
}

export function Tabela({ cabecalho, linhas }: { cabecalho: string[]; linhas: (string | number)[][] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
          {cabecalho.map((c, i) => (
            <th key={c} className={cn("py-2 pr-3 font-semibold", i > 0 && "text-right")}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((l, i) => (
          <tr key={i} className="border-b border-border/60 last:border-0">
            {l.map((v, j) => (
              <td key={j} className={cn("bp-num py-1.5 pr-3", j > 0 && "text-right")}>
                {v}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CampoNumero({
  rotulo,
  valor,
  onChange,
  prefixo,
  sufixo,
  passo = 1,
  min,
  max,
  ajuda,
  className,
}: {
  rotulo?: string;
  valor: number;
  onChange: (v: number) => void;
  prefixo?: string;
  sufixo?: string;
  passo?: number;
  min?: number;
  max?: number;
  ajuda?: string;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      {rotulo && (
        <span className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
          {rotulo}
          {ajuda && (
            <span title={ajuda} className="cursor-help">
              <Info className="size-3" />
            </span>
          )}
        </span>
      )}
      <span className="relative flex items-center">
        {prefixo && <span className="pointer-events-none absolute left-2.5 text-xs text-muted-foreground">{prefixo}</span>}
        <input
          type="number"
          inputMode="decimal"
          className="bp-input"
          style={{ paddingLeft: prefixo ? "2.1rem" : undefined, paddingRight: sufixo ? (sufixo.length > 2 ? "3.6rem" : "1.8rem") : undefined }}
          value={Number.isFinite(valor) ? valor : 0}
          step={passo}
          min={min}
          max={max}
          onChange={(e) => {
            const v = e.target.value === "" ? 0 : Number(e.target.value);
            if (Number.isFinite(v)) onChange(v);
          }}
        />
        {sufixo && <span className="pointer-events-none absolute right-2.5 text-xs text-muted-foreground">{sufixo}</span>}
      </span>
    </label>
  );
}

export function CampoPercentual(props: Omit<Parameters<typeof CampoNumero>[0], "valor" | "onChange" | "sufixo"> & { valor: number; onChange: (v: number) => void }) {
  return (
    <CampoNumero
      {...props}
      sufixo="%"
      passo={1}
      valor={Math.round(props.valor * 1000) / 10}
      onChange={(v) => props.onChange(v / 100)}
    />
  );
}

export function Interruptor({ ligado, onChange, rotulo }: { ligado: boolean; onChange: (v: boolean) => void; rotulo?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      onClick={() => onChange(!ligado)}
      className="inline-flex min-w-0 items-center gap-2 text-left text-sm"
    >
      <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", ligado ? "bg-primary" : "bg-muted-foreground/30")}>
        <span className={cn("absolute left-0 top-0.5 size-4 rounded-full bg-white shadow transition-transform", ligado ? "translate-x-[18px]" : "translate-x-0.5")} />
      </span>
      {rotulo && <span className="min-w-0">{rotulo}</span>}
    </button>
  );
}

export function SeloSugerido() {
  return (
    <span
      title="Não está na planilha do Marco. Entrou na análise para completar a conta: confirme ou ajuste."
      className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300"
    >
      <Sparkles className="size-3" /> sugerido
    </span>
  );
}

export function TooltipGrafico({
  active,
  payload,
  label,
  formatar,
  rotuloX,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string; payload?: Record<string, unknown>; dataKey?: string }[];
  label?: string | number;
  formatar: (v: number) => string;
  rotuloX?: (l: string | number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border bg-popover px-3 py-2 text-xs shadow-xl">
      {label !== undefined && <p className="mb-1 font-semibold">{rotuloX ? rotuloX(label) : label}</p>}
      {payload
        .filter((p) => p.dataKey !== "base")
        .map((p, i) => (
          <p key={i} className="flex items-center gap-2">
            <span className="inline-block size-2.5 rounded-sm" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}</span>
            <span className="bp-num ml-auto font-semibold">{formatar(Number(p.value))}</span>
          </p>
        ))}
    </div>
  );
}
