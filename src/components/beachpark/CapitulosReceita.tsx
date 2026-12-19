import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Banknote, CalendarClock, Gauge, Landmark, TrendingUp, Wallet } from "lucide-react";
import { GlassLiquidCylinderSection, type LiquidCylinderMetric } from "@/components/bi/GlassLiquidCylinderSection";
import { calcular, contaPassoAPasso, meses, moeda, moedaCurta, ocupacaoEquilibrio, pct } from "@/lib/beachpark/model";
import { ROTULO_TIPO } from "@/lib/beachpark/defaults";
import type { Celula, TipoCelula } from "@/lib/beachpark/types";
import { parecerViabilidade } from "@/lib/beachpark/orientacoes";
import { Capitulo, Card, CampoNumero, ChartCard, Interruptor, Kpi, SeloSugerido, Tabela, TooltipGrafico, useBP } from "./ui";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- 1. Oportunidade */

export function CapOportunidade() {
  const { estado, resultado: r, cenario, irPara } = useBP();
  const parecer = parecerViabilidade(estado);
  const realista = calcular(estado, estado.cenarios.find((c) => c.id === "realista") ?? cenario);
  const kParcela = ocupacaoEquilibrio(estado, cenario, r.parcela);
  const checkOk = estado.checklist.filter((c) => c.status === "ok").length;

  const cilindros: LiquidCylinderMetric[] = [
    {
      id: "cobertura",
      title: "Preço coberto pelos números",
      subtitle: "Valor pelo lucro realista ÷ pedido",
      percentage: Math.max(0, Math.min(100, (realista.valorJusto / estado.negociacao.precoPedido) * 100)),
      colorScheme: realista.valorJusto >= estado.negociacao.precoPedido ? "emerald" : "amber",
      status: { label: realista.valorJusto >= estado.negociacao.precoPedido ? "Cobre" : "Não cobre", type: realista.valorJusto >= estado.negociacao.precoPedido ? "success" : "warning" },
      observation: `Pelo cenário realista, a Arena vale ${moeda(realista.valorJusto)} contra ${moeda(estado.negociacao.precoPedido)} pedidos.`,
      meta: "Meta: 100%",
    },
    {
      id: "ocupacao",
      title: "Ocupação para pagar a parcela",
      subtitle: `Cenário ${cenario.nome}`,
      percentage: Math.max(0, Math.min(100, kParcela * 100)),
      colorScheme: kParcela <= 0.6 ? "emerald" : kParcela <= 0.85 ? "amber" : "purple",
      status: { label: kParcela <= 0.6 ? "Folgado" : kParcela <= 0.85 ? "Apertado" : "Arriscado", type: kParcela <= 0.6 ? "success" : "warning" },
      observation: `A Arena precisa vender ${pct(kParcela)} dos horários da grade para cobrir custos e a parcela de ${moeda(r.parcela)}.`,
      meta: "Quanto menor, melhor",
    },
    {
      id: "margem",
      title: "Margem de lucro",
      subtitle: `Cenário ${cenario.nome}`,
      percentage: Math.max(0, Math.min(100, r.margem * 100)),
      colorScheme: "cyan",
      status: { label: r.margem >= 0.25 ? "Saudável" : r.margem > 0 ? "Baixa" : "Negativa", type: r.margem >= 0.25 ? "success" : "warning" },
      observation: `De cada R$ 100 que entram, sobram ${moeda(Math.max(0, r.margem * 100))} depois de impostos e custos.`,
      meta: "Referência: 25% ou mais",
    },
    {
      id: "checklist",
      title: "Checagem concluída",
      subtitle: "Documentos e números reais",
      percentage: (checkOk / Math.max(1, estado.checklist.length)) * 100,
      colorScheme: "purple",
      status: { label: `${checkOk} de ${estado.checklist.length}`, type: "info" },
      observation: "Fechar só com os itens críticos verificados: terreno, faturamento real, bar e drenagem.",
      meta: "Meta: 100% antes do sinal",
    },
  ];

  const corVeredito =
    parecer.veredito === "viavel" ? "border-emerald-500/50 bg-emerald-500/10" : parecer.veredito === "condicional" ? "border-amber-500/50 bg-amber-500/10" : "border-rose-500/50 bg-rose-500/10";

  return (
    <Capitulo
      id="oportunidade"
      numero={1}
      titulo="A oportunidade"
      subtitulo="O Antônio quer vender a Arena Beach Park. O Marco conhece o espaço e já mostrou que é bom gestor. A pergunta deste estudo é uma só: a Arena consegue pagar o próprio preço?"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" data-tour="kpis">
        <Kpi titulo="Pedido do Antônio" valor={moedaCurta(estado.negociacao.precoPedido)} detalhe="valor da conversa" icone={<Landmark className="size-4" />} />
        <Kpi titulo="Investimento total" valor={moedaCurta(r.investimentoTotal)} detalhe="compra + reforma + giro" icone={<Wallet className="size-4" />} />
        <Kpi titulo="Lucro mensal" valor={moedaCurta(r.lucroMensal)} detalhe={`cenário ${cenario.nome}`} icone={<TrendingUp className="size-4" />} destaque />
        <Kpi titulo="Retorno" valor={Number.isFinite(r.paybackMeses) ? `${Math.round(r.paybackMeses)} meses` : "Não se paga"} detalhe="investimento ÷ lucro" icone={<CalendarClock className="size-4" />} />
        <Kpi titulo="Retorno ao ano" valor={pct(r.roiAnual, 1)} detalhe="lucro anual ÷ investimento" icone={<Gauge className="size-4" />} />
        <Kpi titulo="Valor pelos números" valor={moedaCurta(realista.valorJusto)} detalhe={`${estado.negociacao.multiploValuation}× lucro anual realista`} icone={<Banknote className="size-4" />} />
      </div>

      <button type="button" onClick={() => irPara("orientacoes")} className={cn("w-full rounded-2xl border p-4 text-left transition hover:shadow-md md:p-5", corVeredito)} data-tour="veredito">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Parecer do estudo</p>
        <p className="mt-1 font-display text-lg font-bold md:text-xl">{parecer.titulo}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{parecer.resumo}</p>
        <p className="mt-2 text-sm font-semibold text-primary">Ver o detalhamento nas Orientações Executivas →</p>
      </button>

      <GlassLiquidCylinderSection
        title="Termômetro da compra"
        description="Quatro medidas que mostram se o negócio fecha: preço, ocupação, margem e checagem."
        metrics={cilindros}
      />
    </Capitulo>
  );
}

/* ---------------------------------------------------------------- 2. A conta */

export function CapConta() {
  const { estado, cenario } = useBP();
  const alvo = cenario.id === "planilha" ? estado.cenarios.find((c) => c.id === "realista")! : cenario;
  const conta = contaPassoAPasso(estado, alvo);

  const dados = useMemo(() => {
    const linhas: { nome: string; faixa: [number, number]; delta: number; tipo: "total" | "pos" | "neg"; explicacao: string }[] = [];
    linhas.push({ nome: "Planilha", faixa: [0, conta.inicio], delta: conta.inicio, tipo: "total", explicacao: "Resultado mensal da planilha do Marco." });
    let ant = conta.inicio;
    conta.degraus.forEach((d) => {
      linhas.push({ nome: d.rotulo, faixa: [Math.min(ant, d.acumulado), Math.max(ant, d.acumulado)], delta: d.delta, tipo: d.delta >= 0 ? "pos" : "neg", explicacao: d.explicacao });
      ant = d.acumulado;
    });
    linhas.push({ nome: alvo.nome, faixa: [Math.min(0, conta.fim), Math.max(0, conta.fim)], delta: conta.fim, tipo: "total", explicacao: `Resultado mensal no cenário ${alvo.nome}.` });
    return linhas;
  }, [conta, alvo.nome]);

  return (
    <Capitulo
      id="conta"
      numero={2}
      titulo="A conta, passo a passo"
      subtitulo={`A planilha chega a ${moeda(conta.inicio)} de resultado por mês. Cada barra abaixo é um ajuste que a conta real precisa ter, até o cenário ${alvo.nome}.`}
    >
      <ChartCard
        titulo={`Da planilha ao cenário ${alvo.nome}`}
        descricao="Resultado mensal, em reais. Barras que descem são ajustes que reduzem o lucro."
        grafico={
          <div className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dados} margin={{ top: 24, right: 8, left: 8, bottom: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--bp-grid)" />
                <XAxis dataKey="nome" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 11 }} height={44} />
                <YAxis tickFormatter={(v) => moedaCurta(v)} tickLine={false} axisLine={false} width={78} />
                <ReferenceLine y={0} stroke="var(--bp-axis)" />
                <Tooltip
                  cursor={{ fill: "hsl(var(--muted))" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as (typeof dados)[number];
                    return (
                      <div className="max-w-[260px] rounded-xl border bg-popover px-3 py-2 text-xs shadow-xl">
                        <p className="font-semibold">{d.nome}</p>
                        <p className="bp-num mt-0.5 text-sm font-bold">{d.tipo === "total" ? moeda(d.delta) : `${d.delta > 0 ? "+" : ""}${moeda(d.delta)}`}</p>
                        <p className="mt-1 text-muted-foreground">{d.explicacao}</p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="faixa" radius={[4, 4, 4, 4]} maxBarSize={56}>
                  {dados.map((d, i) => (
                    <Cell key={i} fill={d.tipo === "total" ? "var(--bp-s1)" : d.tipo === "neg" ? "var(--bp-neg)" : "var(--bp-s3)"} />
                  ))}
                  <LabelList
                    dataKey="delta"
                    content={(props) => {
                      const { x = 0, y = 0, width = 0, value } = props as { x?: number; y?: number; width?: number; value?: number };
                      return (
                        <text x={Number(x) + Number(width) / 2} y={Number(y) - 6} textAnchor="middle" className="fill-foreground" style={{ fontSize: 11, fontWeight: 700 }}>
                          {moedaCurta(Number(value))}
                        </text>
                      );
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        }
        tabela={<Tabela cabecalho={["Etapa", "Ajuste", "Resultado"]} linhas={[["Planilha", "", moeda(conta.inicio)], ...conta.degraus.map((d) => [d.rotulo, moeda(d.delta), moeda(d.acumulado)]), [alvo.nome, "", moeda(conta.fim)]]} />}
      />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {conta.degraus.map((d) => (
          <div key={d.id} className="bp-card p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-semibold">{d.rotulo}</p>
              <p className={cn("bp-num text-sm font-bold", d.delta < 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400")}>
                {d.delta > 0 ? "+" : ""}
                {moeda(d.delta)}
              </p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{d.explicacao}</p>
          </div>
        ))}
      </div>
    </Capitulo>
  );
}

/* ---------------------------------------------------------------- 3. Receitas */

const TIPOS_EDITAVEIS: TipoCelula[] = ["vazio", "locacao", "liga", "liga_ocupada", "dayuse", "clube", "evento", "marco", "confirmar"];
const TIPOS_SEM_RECEITA: TipoCelula[] = ["liga_ocupada", "clube", "marco"];

function corCelula(c: Celula, max: number) {
  if (c.t === "vazio") return { bg: "transparent", fg: "" };
  if (TIPOS_SEM_RECEITA.includes(c.t) || (c.t === "evento" && !c.v)) return { bg: "hsl(var(--muted))", fg: "text-muted-foreground" };
  const k = max > 0 ? c.v / max : 0;
  const passo = k > 0.66 ? 4 : k > 0.33 ? 3 : k > 0.1 ? 2 : 1;
  return { bg: `var(--bp-heat-${passo})`, fg: passo >= 3 ? "text-white dark:text-slate-950" : "text-slate-900 dark:text-white" };
}

export function CapReceitas() {
  const { estado, setEstado, resultado: r, cenario } = useBP();
  const [dia, setDia] = useState(0);
  const [sel, setSel] = useState<{ h: number; q: number } | null>(null);
  const g = estado.grade;
  const max = Math.max(...g.celulas.flat(2).map((c) => c.v));

  const atualizarCelula = (h: number, d: number, q: number, parcial: Partial<Celula>) =>
    setEstado((s) => {
      const celulas = s.grade.celulas.map((dias, hi) => dias.map((qs, di) => qs.map((c, qi) => (hi === h && di === d && qi === q ? { ...c, ...parcial } : c))));
      return { ...s, grade: { ...s.grade, celulas } };
    });

  const totalDia = (d: number) => g.celulas.reduce((acc, dias) => acc + dias[d].reduce((a, c) => a + c.v, 0), 0);
  const totalHoraDia = (h: number, d: number) => g.celulas[h][d].reduce((a, c) => a + c.v, 0);

  const composicao = [
    { nome: "Locações", valor: r.gradeSemanal.locacao * estado.premissas.semanasMes },
    { nome: "Ligas (19h)", valor: r.gradeSemanal.ligas * estado.premissas.semanasMes },
    { nome: "Locações das 18h", valor: r.gradeSemanal.confirmar18h * estado.premissas.semanasMes },
    { nome: "Day use", valor: r.gradeSemanal.dayuse * estado.premissas.semanasMes },
    { nome: "Eventos", valor: r.gradeSemanal.eventos * estado.premissas.semanasMes },
    { nome: "Clube", valor: r.clubeMensal },
    { nome: "Fim de semana", valor: r.fdsMensal },
    { nome: "Placas", valor: r.placasMensal },
    { nome: "Bar (lucro)", valor: r.barMensal },
    { nome: "Professores", valor: r.professoresMensal },
  ]
    .filter((x) => x.valor > 0)
    .sort((a, b) => b.valor - a.valor);

  const celSel = sel ? g.celulas[sel.h][dia][sel.q] : null;

  return (
    <Capitulo
      id="receitas"
      numero={3}
      titulo="De onde vem o dinheiro"
      subtitulo="A grade semanal é a mesma da planilha. Clique em qualquer quadra para mudar o valor ou o tipo de uso. As mudanças aparecem para os dois na hora."
    >
      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card titulo="Grade semanal (segunda a sexta)" descricao={`Total da semana na planilha: ${moeda(g.celulas.flat(2).reduce((a, c) => a + c.v, 0))}`} className="overflow-hidden">
          <div className="mb-3 flex flex-wrap gap-1.5" data-tour="dias">
            {g.dias.map((d, i) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDia(i);
                  setSel(null);
                }}
                className={cn("rounded-lg border px-3 py-1.5 text-xs font-semibold transition", dia === i ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {d} <span className="bp-num opacity-75">{moedaCurta(totalDia(i))}</span>
              </button>
            ))}
          </div>
          <div className="overflow-x-auto" data-tour="grade">
            <table className="w-full min-w-[520px] border-separate border-spacing-[3px] text-xs">
              <thead>
                <tr>
                  <th className="w-12 text-left font-medium text-muted-foreground">Hora</th>
                  {g.quadras.map((q, i) => (
                    <th key={q} className="font-semibold text-muted-foreground">
                      {i === 5 ? "Q6 · Marco" : q}
                    </th>
                  ))}
                  <th className="text-right font-medium text-muted-foreground">Total</th>
                </tr>
              </thead>
              <tbody>
                {g.horas.map((hora, h) => (
                  <tr key={hora}>
                    <td className="bp-num text-muted-foreground">{hora}h</td>
                    {g.celulas[h][dia].map((c, q) => {
                      const cor = corCelula(c, max);
                      const ativo = sel?.h === h && sel?.q === q;
                      return (
                        <td key={q} className="p-0">
                          <button
                            type="button"
                            onClick={() => setSel({ h, q })}
                            title={`${g.dias[dia]} ${hora}h ${g.quadras[q]}: ${ROTULO_TIPO[c.t]}${c.v ? `, ${moeda(c.v)}` : ""}`}
                            className={cn(
                              "bp-num flex h-8 w-full items-center justify-center rounded-md border text-[11px] font-semibold transition hover:ring-2 hover:ring-sky-400/60",
                              cor.fg,
                              c.t === "vazio" && "border-dashed text-muted-foreground/40",
                              c.t === "confirmar" && "ring-2 ring-amber-400",
                              ativo && "ring-2 ring-foreground",
                            )}
                            style={{ background: cor.bg }}
                          >
                            {c.v ? c.v : c.t === "vazio" ? "·" : ROTULO_TIPO[c.t].split(" ")[0]}
                          </button>
                        </td>
                      );
                    })}
                    <td className="bp-num text-right font-semibold">{totalHoraDia(h, dia) ? moedaCurta(totalHoraDia(h, dia)) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="inline-block size-3 rounded" style={{ background: "var(--bp-heat-1)" }} />
              <span className="inline-block size-3 rounded" style={{ background: "var(--bp-heat-2)" }} />
              <span className="inline-block size-3 rounded" style={{ background: "var(--bp-heat-3)" }} />
              <span className="inline-block size-3 rounded" style={{ background: "var(--bp-heat-4)" }} /> mais receita
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block size-3 rounded border bg-muted" /> ocupada sem receita própria (Clube, liga, Quadra Marco Roza)
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block size-3 rounded ring-2 ring-amber-400" /> 18h: planilha repetiu o valor da liga (erro confirmado pelo Marco)
            </span>
          </div>

          {sel && celSel && (
            <div className="mt-4 grid gap-3 rounded-xl border bg-muted/50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <CampoNumero
                rotulo={`${g.dias[dia]} · ${g.horas[sel.h]}h · ${g.quadras[sel.q]}`}
                valor={celSel.v}
                prefixo="R$"
                onChange={(v) => atualizarCelula(sel.h, dia, sel.q, { v })}
              />
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Tipo de uso</span>
                <select className="bp-input" value={celSel.t} onChange={(e) => atualizarCelula(sel.h, dia, sel.q, { t: e.target.value as TipoCelula })}>
                  {TIPOS_EDITAVEIS.map((t) => (
                    <option key={t} value={t}>
                      {ROTULO_TIPO[t]}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-card"
                onClick={() => {
                  setEstado((s) => ({
                    ...s,
                    grade: {
                      ...s.grade,
                      celulas: s.grade.celulas.map((dias, hi) => (hi === sel.h ? dias.map((qs) => qs.map((c, qi) => (qi === sel.q ? { ...celSel } : c))) : dias)),
                    },
                  }));
                }}
              >
                Repetir nos 5 dias
              </button>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <ChartCard
            titulo={`Receita do mês · ${cenario.nome}`}
            descricao="Cada fonte, já com a ocupação do cenário (antes dos meses fracos)."
            grafico={
              <div style={{ height: Math.max(220, composicao.length * 34) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={composicao} layout="vertical" margin={{ top: 4, right: 64, left: 4, bottom: 4 }}>
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="nome" width={104} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                    <Tooltip cursor={{ fill: "hsl(var(--muted))" }} content={<TooltipGrafico formatar={(v) => moeda(v)} />} />
                    <Bar dataKey="valor" name="Receita" fill="var(--bp-s1)" radius={[0, 4, 4, 0]} barSize={18}>
                      <LabelList dataKey="valor" position="right" formatter={(v: number) => moedaCurta(v)} style={{ fontSize: 11, fontWeight: 600 }} className="fill-foreground" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            }
            tabela={<Tabela cabecalho={["Fonte", "Mês"]} linhas={composicao.map((c) => [c.nome, moeda(c.valor)])} />}
          />

          <Card titulo="Premissas da planilha" descricao="Valores de referência usados pelo Marco.">
            <div className="grid grid-cols-2 gap-3">
              <CampoNumero rotulo="Semanas por mês" valor={estado.premissas.semanasMes} passo={0.01} ajuda="A planilha usa 4. Um mês tem em média 4,33 semanas." onChange={(v) => setEstado((s) => ({ ...s, premissas: { ...s.premissas, semanasMes: v } }))} />
              <CampoNumero rotulo="Hora às 18h" prefixo="R$" valor={estado.premissas.precoHora18} ajuda="Usado quando a linha das 18h é corrigida no cenário." onChange={(v) => setEstado((s) => ({ ...s, premissas: { ...s.premissas, precoHora18: v } }))} />
              <CampoNumero rotulo="Clube: mensalidade" prefixo="R$" valor={estado.clube.mensalidade} onChange={(v) => setEstado((s) => ({ ...s, clube: { ...s.clube, mensalidade: v } }))} />
              <CampoNumero rotulo="Inscrição de liga" prefixo="R$" valor={estado.premissas.inscricaoLiga} ajuda="Referência. O valor que entra na conta é o de cada célula da grade." onChange={(v) => setEstado((s) => ({ ...s, premissas: { ...s.premissas, inscricaoLiga: v } }))} />
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card titulo="Fim de semana" descricao="Valores por mês. Ligue o torneio para ver o cenário com torneio mensal.">
          <div className="space-y-3">
            {estado.fds.map((f, i) => (
              <div key={f.id} className="rounded-xl border p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Interruptor ligado={f.ativo} rotulo={f.nome} onChange={(v) => setEstado((s) => ({ ...s, fds: s.fds.map((x, j) => (j === i ? { ...x, ativo: v } : x)) }))} />
                  <span className="bp-num text-sm font-semibold">{moeda(f.vezesMes * f.pessoas * f.preco)}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <CampoNumero rotulo="Vezes no mês" valor={f.vezesMes} onChange={(v) => setEstado((s) => ({ ...s, fds: s.fds.map((x, j) => (j === i ? { ...x, vezesMes: v } : x)) }))} />
                  <CampoNumero rotulo="Pessoas" valor={f.pessoas} onChange={(v) => setEstado((s) => ({ ...s, fds: s.fds.map((x, j) => (j === i ? { ...x, pessoas: v } : x)) }))} />
                  <CampoNumero rotulo="Preço" prefixo="R$" valor={f.preco} onChange={(v) => setEstado((s) => ({ ...s, fds: s.fds.map((x, j) => (j === i ? { ...x, preco: v } : x)) }))} />
                </div>
                {f.nota && <p className="mt-2 text-xs text-muted-foreground">{f.nota}</p>}
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card titulo="Placas publicitárias" descricao="Contratos mensais. Não caem nos meses fracos.">
            <div className="space-y-2">
              {estado.placas.map((p, i) => (
                <div key={p.id} className="grid grid-cols-[1fr_130px] items-center gap-3">
                  <Interruptor ligado={p.ativo} rotulo={p.nome} onChange={(v) => setEstado((s) => ({ ...s, placas: s.placas.map((x, j) => (j === i ? { ...x, ativo: v } : x)) }))} />
                  <CampoNumero prefixo="R$" valor={p.valor} onChange={(v) => setEstado((s) => ({ ...s, placas: s.placas.map((x, j) => (j === i ? { ...x, valor: v } : x)) }))} />
                </div>
              ))}
            </div>
          </Card>
          <Card titulo="Professores parceiros" descricao={estado.professores.nota}>
            <CampoNumero rotulo="Receita mensal do bloco" prefixo="R$" valor={estado.professores.valorMensal} ajuda="Entra na conta só nos cenários em que estiver ligado." onChange={(v) => setEstado((s) => ({ ...s, professores: { ...s.professores, valorMensal: v } }))} />
          </Card>
          <Card titulo="Bar">
            <p className="text-sm text-muted-foreground">
              O Marco não tem os números do bar. Cada cenário usa um lucro estimado, editável no capítulo Cenários. <SeloSugerido />
            </p>
          </Card>
        </div>
      </div>
    </Capitulo>
  );
}
