import type { CSSProperties, ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { meses as fmtMeses, moeda, pct } from "@/lib/beachpark/model";
import { CENARIOS_APRESENTACAO, ROTULO_ESTRUTURA, type Estrutura } from "@/lib/beachpark/apresentacao/financas";
import { cn } from "@/lib/utils";
import { useAp } from "./contexto";
import { Contador, Medidor, Revelar, Slide, Vidro } from "./efeitos";
import { GraficoCaixa } from "./graficos";
import { NOME_CENARIO, SeletorCenario, vezes } from "./slides";

function Faixa({ rotulo, valor, min, max, passo, onChange, mostrar, ajuda }: { rotulo: string; valor: number; min: number; max: number; passo: number; onChange: (v: number) => void; mostrar: string; ajuda?: string }) {
  const p = ((valor - min) / (max - min)) * 100;
  const id = `faixa-${rotulo.replace(/\W+/g, "-")}`;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-[color:var(--ap-ink-2)]">
          {rotulo}
        </label>
        <span className="ap-num text-sm font-bold">{mostrar}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={passo} value={valor} onChange={(e) => onChange(Number(e.target.value))} className="ap-range" style={{ "--p": `${p}%` } as CSSProperties} />
      {ajuda && <p className="mt-1 text-[11px] text-[color:var(--ap-ink-3)]">{ajuda}</p>}
    </div>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="space-y-4">
      <p className="ap-eyebrow">{titulo}</p>
      {children}
    </div>
  );
}

const fmt = (v: number) => moeda(Math.round(v));
const taxa = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% a.m.`;

function Veredito({ dscr }: { dscr: number }) {
  const [t, cor] = dscr >= 1.25 ? ["A conta fecha com folga", "bg-emerald-400/15 text-emerald-300 border-emerald-300/40"] : dscr >= 1 ? ["Fecha, mas apertado", "bg-amber-400/15 text-amber-200 border-amber-300/40"] : ["Não fecha nestas condições", "bg-rose-400/15 text-rose-200 border-rose-300/40"];
  return <span className={cn("inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold", cor)}>{t}</span>;
}

/* ------------------------------------------------------------------ Simulador (Sicoob) */

export function SlideSimulador() {
  const { proposta, setProposta, sim, setSim, cenario, arena, capSim, restaurar, alterado, aluguel } = useAp();
  const c = capSim[cenario];
  const ocup = sim.ocupacao ?? arena[cenario].cenario.ocupacaoLocacao;
  return (
    <Slide id="simulador" rotulo="Simulador">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <Revelar>
            <p className="ap-eyebrow">06 · Teste você mesmo</p>
          </Revelar>
          <Revelar d={100}>
            <h2 className="ap-display mt-3 text-[clamp(2rem,4.4vw,3.6rem)] font-extrabold leading-[1.02]">
              Mude as condições e <span className="ap-titulo-grad">veja a conta na hora.</span>
            </h2>
          </Revelar>
        </div>
        <Revelar d={200} className="ap-noprint flex items-center gap-2">
          <SeletorCenario />
          {alterado && (
            <button type="button" className="ap-pilula" onClick={restaurar}>
              <RotateCcw className="size-3.5" /> Restaurar
            </button>
          )}
        </Revelar>
      </div>
      <div className="mt-8 grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Revelar d={250}>
          <Vidro className="ap-noprint space-y-7 p-6">
            <Grupo titulo="Movimento">
              <Faixa rotulo="Ocupação das locações" valor={Math.round(ocup * 100)} min={20} max={100} passo={1} mostrar={`${Math.round(ocup * 100)}%`} onChange={(v) => setSim((s) => ({ ...s, ocupacao: v / 100 }))} ajuda="Ligas, day use e fim de semana acompanham na mesma proporção." />
              <Faixa rotulo="Sobra da Equipe" valor={Math.round(sim.fatorEquipe * 100)} min={50} max={120} passo={5} mostrar={`${fmt(proposta.equipeMensal * sim.fatorEquipe)}/mês`} onChange={(v) => setSim((s) => ({ ...s, fatorEquipe: v / 100 }))} ajuda={`100% = média dos últimos 12 meses. Mais ${fmt(aluguel)} de aluguel que deixa de pagar.`} />
            </Grupo>
            <Grupo titulo="Sicoob">
              <Faixa rotulo="Taxa" valor={proposta.sicoob.taxaMensalPct} min={0.8} max={3} passo={0.05} mostrar={taxa(proposta.sicoob.taxaMensalPct)} onChange={(v) => setProposta((p) => ({ ...p, sicoob: { ...p.sicoob, taxaMensalPct: v } }))} />
              <Faixa rotulo="Prazo" valor={proposta.sicoob.prazoMeses} min={12} max={60} passo={6} mostrar={`${proposta.sicoob.prazoMeses} meses`} onChange={(v) => setProposta((p) => ({ ...p, sicoob: { ...p.sicoob, prazoMeses: v } }))} />
              <Faixa rotulo="Carência" valor={proposta.sicoob.carenciaMeses} min={0} max={12} passo={1} mostrar={`${proposta.sicoob.carenciaMeses} meses`} onChange={(v) => setProposta((p) => ({ ...p, sicoob: { ...p.sicoob, carenciaMeses: v } }))} ajuda="Na carência, paga só os juros." />
            </Grupo>
            <Grupo titulo="Vendedor">
              <Faixa rotulo="Juros" valor={proposta.jurosVendedorPct} min={0} max={1.5} passo={0.1} mostrar={proposta.jurosVendedorPct === 0 ? "sem juros" : taxa(proposta.jurosVendedorPct)} onChange={(v) => setProposta((p) => ({ ...p, jurosVendedorPct: v }))} ajuda="Teste se o vendedor pedir juros sobre o parcelamento." />
              <Faixa rotulo="Parcelas" valor={proposta.parcelasVendedor} min={24} max={60} passo={6} mostrar={`${proposta.parcelasVendedor}×`} onChange={(v) => setProposta((p) => ({ ...p, parcelasVendedor: v }))} />
            </Grupo>
          </Vidro>
        </Revelar>
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_1.1fr]">
            <Vidro tom="safira" className="p-6">
              <p className="ap-eyebrow text-white/70">Sobra por mês · {NOME_CENARIO[cenario]}</p>
              <p className={cn("ap-display mt-2 whitespace-nowrap text-[clamp(1.9rem,2.6vw,2.6rem)] font-black", c.sobra < 0 && "text-rose-300")}>
                <Contador valor={c.sobra} formato={fmt} />
              </p>
              <div className="mt-3">
                <Veredito dscr={c.dscr} />
              </div>
            </Vidro>
            <Vidro className="p-6 text-center">
              <p className="ap-eyebrow">Cobertura</p>
              <Medidor valor={c.dscr} className="mx-auto mt-1 w-full max-w-[200px]" faixas={[{ ate: 1, cor: "#fb7185" }, { ate: 1.25, cor: "#fbbf24" }, { ate: 99, cor: "#34d399" }]} />
              <p className="ap-display -mt-3 text-3xl font-black">
                <Contador valor={c.dscr} formato={vezes} />
              </p>
            </Vidro>
            <Vidro className="grid grid-cols-2 gap-4 p-6 text-sm">
              <div>
                <p className="text-[color:var(--ap-ink-3)]">Parcela Sicoob</p>
                <p className="ap-num text-lg font-bold">{fmt(c.parcelaSicoob)}</p>
              </div>
              <div>
                <p className="text-[color:var(--ap-ink-3)]">Parcela vendedor</p>
                <p className="ap-num text-lg font-bold">{fmt(c.parcelaVendedor)}</p>
              </div>
              <div>
                <p className="text-[color:var(--ap-ink-3)]">Geração por mês</p>
                <p className="ap-num text-lg font-bold">{fmt(c.geracao)}</p>
              </div>
              <div>
                <p className="text-[color:var(--ap-ink-3)]">Caixa mais baixo</p>
                <p className={cn("ap-num text-lg font-bold", c.caixaMinimo < 0 && "text-rose-300")}>{fmt(c.caixaMinimo)}</p>
              </div>
            </Vidro>
          </div>
          <Vidro className="p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold">Caixa acumulado mês a mês</h3>
              <p className="text-sm text-[color:var(--ap-ink-2)]">Começa com a reserva. Abaixo de zero é dinheiro que falta.</p>
            </div>
            <div className="mt-4">
              <GraficoCaixa
                inicio={c.caixaInicial}
                series={CENARIOS_APRESENTACAO.map((id) => ({ id, rotulo: NOME_CENARIO[id], pontos: capSim[id].fluxo.map((f) => f.caixa), destaque: id === cenario }))}
              />
            </div>
          </Vidro>
        </div>
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------ Estruturas (investidores) */

const ORDEM: Estrutura[] = ["mutuo", "resultado", "minoritario"];

export function SlideEstruturas() {
  const { estruturas, estrutura, setEstrutura, inv, setInv, cenario } = useAp();
  const s = estruturas[estrutura];
  const sobra12 = (e: Estrutura) => {
    const f = estruturas[e].capacidade.fluxo.slice(0, 12);
    return f.reduce((a, x) => a + x.saldo, 0) / Math.max(1, f.length);
  };
  return (
    <Slide id="estruturas" rotulo="Formas de participar">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <Revelar>
            <p className="ap-eyebrow">05 · Formas de participar</p>
          </Revelar>
          <Revelar d={100}>
            <h2 className="ap-display mt-3 text-[clamp(2rem,4.4vw,3.6rem)] font-extrabold leading-[1.02]">
              Três formas de investir, <span className="ap-titulo-grad">com o Marco no comando.</span>
            </h2>
          </Revelar>
          <Revelar d={200}>
            <p className="mt-4 text-[color:var(--ap-ink-2)]">Capital de {moeda(s.capital)} ({inv.modo === "avista" ? "compra à vista" : "com parcelamento do vendedor"}). Mexa nos controles e compare.</p>
          </Revelar>
        </div>
        <Revelar d={200} className="ap-noprint">
          <SeletorCenario />
        </Revelar>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {ORDEM.map((e, i) => {
          const r = estruturas[e];
          const ativo = e === estrutura;
          return (
            <Revelar key={e} d={200 + i * 100}>
              <button type="button" aria-pressed={ativo} onClick={() => setEstrutura(e)} className="block h-full w-full text-left">
                <Vidro tom={ativo ? "safira" : undefined} className={cn("h-full p-6", ativo ? "ring-2 ring-white/50" : "opacity-85 hover:opacity-100")}>
                  <p className="ap-display text-xl font-bold">{ROTULO_ESTRUTURA[e].nome}</p>
                  <p className="mt-2 text-sm leading-relaxed text-[color:var(--ap-ink-2)]">{ROTULO_ESTRUTURA[e].resumo}</p>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-[color:var(--ap-ink-3)]">Retorno do investidor</p>
                      <p className="ap-display text-3xl font-black">{r.tirAnual === null ? "n/d" : <Contador valor={r.tirAnual} formato={(v) => pct(v, 1)} />}<span className="text-sm font-medium text-[color:var(--ap-ink-3)]"> ao ano</span></p>
                    </div>
                    <p className="text-right text-xs text-[color:var(--ap-ink-2)]">{r.participacaoMarco}</p>
                  </div>
                </Vidro>
              </button>
            </Revelar>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Vidro className="ap-noprint space-y-6 p-6">
          <p className="ap-eyebrow">Ajuste · {ROTULO_ESTRUTURA[estrutura].nome}</p>
          {estrutura === "mutuo" && (
            <>
              <Faixa rotulo="Juros ao investidor" valor={inv.mutuo.taxaMensalPct} min={0.8} max={3} passo={0.05} mostrar={taxa(inv.mutuo.taxaMensalPct)} onChange={(v) => setInv((p) => ({ ...p, mutuo: { ...p.mutuo, taxaMensalPct: v } }))} />
              <Faixa rotulo="Prazo" valor={inv.mutuo.prazoMeses} min={12} max={72} passo={6} mostrar={`${inv.mutuo.prazoMeses} meses`} onChange={(v) => setInv((p) => ({ ...p, mutuo: { ...p.mutuo, prazoMeses: v } }))} />
              <Faixa rotulo="Carência" valor={inv.mutuo.carenciaMeses} min={0} max={12} passo={1} mostrar={`${inv.mutuo.carenciaMeses} meses`} onChange={(v) => setInv((p) => ({ ...p, mutuo: { ...p.mutuo, carenciaMeses: v } }))} ajuda="Na carência, paga só os juros." />
            </>
          )}
          {estrutura === "resultado" && (
            <>
              <Faixa rotulo="Parte do faturamento da Arena" valor={inv.resultado.pctReceita} min={5} max={30} passo={1} mostrar={`${inv.resultado.pctReceita}%`} onChange={(v) => setInv((p) => ({ ...p, resultado: { ...p.resultado, pctReceita: v } }))} />
              <Faixa rotulo="Teto do acordo" valor={inv.resultado.tetoMultiplo} min={1.2} max={2.5} passo={0.05} mostrar={`${inv.resultado.tetoMultiplo.toLocaleString("pt-BR")}× o capital`} onChange={(v) => setInv((p) => ({ ...p, resultado: { ...p.resultado, tetoMultiplo: v } }))} ajuda="Ao atingir o teto, o acordo termina." />
            </>
          )}
          {estrutura === "minoritario" && (
            <>
              <Faixa rotulo="Participação na Arena" valor={inv.minoritario.pct} min={10} max={49} passo={1} mostrar={`${inv.minoritario.pct}%`} onChange={(v) => setInv((p) => ({ ...p, minoritario: { ...p.minoritario, pct: v } }))} ajuda="Sempre minoritária: o controle fica com o Marco." />
              <Faixa rotulo="Recompra em" valor={inv.minoritario.anosRecompra} min={2} max={6} passo={1} mostrar={`${inv.minoritario.anosRecompra} anos`} onChange={(v) => setInv((p) => ({ ...p, minoritario: { ...p.minoritario, anosRecompra: v } }))} />
              <Faixa rotulo="Prêmio na recompra" valor={inv.minoritario.premioPct} min={0} max={100} passo={5} mostrar={`+${inv.minoritario.premioPct}% sobre o capital`} onChange={(v) => setInv((p) => ({ ...p, minoritario: { ...p.minoritario, premioPct: v } }))} />
            </>
          )}
        </Vidro>
        <div className="space-y-5">
          <Vidro className="overflow-x-auto p-6">
            <table className="w-full min-w-[560px] text-sm">
              <caption className="sr-only">Comparação das formas de participar, cenário {NOME_CENARIO[cenario]}</caption>
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-[color:var(--ap-ink-3)]">
                  <th className="pb-3 font-semibold">Cenário {NOME_CENARIO[cenario].toLowerCase()}</th>
                  {ORDEM.map((e) => (
                    <th key={e} className={cn("pb-3 text-right font-semibold", e === estrutura && "text-[color:var(--ap-ink)]")}>
                      {ROTULO_ESTRUTURA[e].nome}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="ap-num">
                {[
                  { r: "Investidor recebe", f: (e: Estrutura) => moeda(estruturas[e].totalPago) },
                  { r: "Múltiplo do capital", f: (e: Estrutura) => `${estruturas[e].multiplo.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}×` },
                  { r: "Duração", f: (e: Estrutura) => fmtMeses(estruturas[e].mesesDuracao) },
                  { r: "Custo para o Marco", f: (e: Estrutura) => moeda(estruturas[e].custo) },
                  { r: "Desembolso médio no 1º ano", f: (e: Estrutura) => `${moeda(estruturas[e].desembolsoMedio12)}/mês` },
                  { r: "Sobra do Marco no 1º ano", f: (e: Estrutura) => `${moeda(sobra12(e))}/mês` },
                  { r: "Caixa mais baixo", f: (e: Estrutura) => moeda(estruturas[e].capacidade.caixaMinimo) },
                ].map((l) => (
                  <tr key={l.r} className="border-t border-white/10">
                    <td className="py-2.5 font-sans text-[color:var(--ap-ink-2)]">{l.r}</td>
                    {ORDEM.map((e) => (
                      <td key={e} className={cn("py-2.5 text-right", e === estrutura ? "font-bold text-[color:var(--ap-ink)]" : "text-[color:var(--ap-ink-2)]")}>
                        {l.f(e)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Vidro>
          <Vidro className="p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold">Caixa do Marco com cada forma</h3>
              <p className="text-sm text-[color:var(--ap-ink-2)]">Equipe e Arena, menos o que vai para o investidor{inv.modo === "complemento" ? " e para o vendedor" : ""}.</p>
            </div>
            <div className="mt-4">
              <GraficoCaixa
                inicio={s.capacidade.caixaInicial}
                series={ORDEM.map((e) => ({ id: e, rotulo: ROTULO_ESTRUTURA[e].nome.split(" ")[0], pontos: estruturas[e].capacidade.fluxo.slice(0, 60).map((f) => f.caixa), destaque: e === estrutura }))}
              />
            </div>
          </Vidro>
        </div>
      </div>
    </Slide>
  );
}
