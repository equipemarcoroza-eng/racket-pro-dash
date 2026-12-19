import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Plus, Trash2 } from "lucide-react";
import {
  calcular,
  exposicaoMaxima,
  fluxoCaixa,
  fluxoProjeto,
  meses,
  mesRetorno,
  moeda,
  moedaCurta,
  pct,
  tirMensal,
  vpl,
} from "@/lib/beachpark/model";
import type { Cenario, ItemValor } from "@/lib/beachpark/types";
import { Capitulo, Card, CampoNumero, CampoPercentual, ChartCard, Interruptor, Kpi, SeloSugerido, Tabela, TooltipGrafico, corCenario, useBP } from "./ui";
import { cn } from "@/lib/utils";

const novoId = () => Math.random().toString(36).slice(2, 9);

function ListaValores({
  itens,
  onChange,
  rotuloNovo,
}: {
  itens: ItemValor[];
  onChange: (itens: ItemValor[]) => void;
  rotuloNovo: string;
}) {
  return (
    <div className="space-y-2">
      {itens.map((it, i) => (
        <div key={it.id} className={cn("grid grid-cols-[auto_1fr_130px_auto] items-center gap-2 rounded-xl border p-2", !it.ativo && "opacity-55")}>
          <Interruptor ligado={it.ativo} onChange={(v) => onChange(itens.map((x, j) => (j === i ? { ...x, ativo: v } : x)))} />
          <div className="min-w-0">
            <input className="bp-input border-transparent bg-transparent px-1 font-medium" value={it.nome} onChange={(e) => onChange(itens.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} />
            {it.sugerido && (
              <div className="px-1">
                <SeloSugerido />
              </div>
            )}
          </div>
          <CampoNumero prefixo="R$" valor={it.valor} onChange={(v) => onChange(itens.map((x, j) => (j === i ? { ...x, valor: v } : x)))} />
          <button type="button" title="Remover" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-rose-500" onClick={() => onChange(itens.filter((_, j) => j !== i))}>
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
        onClick={() => onChange([...itens, { id: novoId(), nome: rotuloNovo, valor: 0, ativo: true }])}
      >
        <Plus className="size-3.5" /> Adicionar item
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- 4. Custos */

export function CapCustos() {
  const { estado, setEstado, resultado: r, cenario } = useBP();
  const planilha = estado.custos.filter((c) => !c.sugerido);
  const sugeridos = estado.custos.filter((c) => c.sugerido);
  const outros = (lista: ItemValor[], sug: boolean) => setEstado((s) => ({ ...s, custos: [...s.custos.filter((c) => !!c.sugerido !== sug), ...lista.map((c) => ({ ...c, sugerido: sug || undefined }))] }));

  return (
    <Capitulo
      id="custos"
      numero={4}
      titulo="Quanto custa manter a Arena"
      subtitulo="À esquerda, as despesas que o Marco listou. À direita, as que costumam aparecer depois da compra. Os cenários decidem se as sugeridas entram na conta."
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi titulo="Despesas da planilha" valor={moedaCurta(r.custosPlanilha)} detalhe="por mês" />
        <Kpi titulo="Custos que faltavam" valor={moedaCurta(estado.custos.filter((c) => c.sugerido && c.ativo).reduce((a, c) => a + c.valor, 0))} detalhe={cenario.incluirSugeridos ? `entram no ${cenario.nome}` : `fora do ${cenario.nome}`} />
        <Kpi titulo="Impostos e taxas" valor={moedaCurta(r.impostos + r.taxasCartao)} detalhe={`${cenario.impostoPct}% + ${cenario.taxaCartaoPct}% cartão`} />
        <Kpi titulo="Custo total do mês" valor={moedaCurta(r.custosTotais + r.impostos + r.taxasCartao)} detalhe={`cenário ${cenario.nome}`} destaque />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card titulo="Despesas fixas da planilha" descricao={`Total: ${moeda(planilha.filter((c) => c.ativo).reduce((a, c) => a + c.valor, 0))} por mês`}>
          <ListaValores itens={planilha} onChange={(l) => outros(l, false)} rotuloNovo="Nova despesa" />
        </Card>
        <Card titulo="Custos que faltavam na conta" descricao="Valores de referência para uma arena deste porte. Ajustem com o que o Marco sabe da operação.">
          <ListaValores itens={sugeridos} onChange={(l) => outros(l, true)} rotuloNovo="Novo custo" />
        </Card>
      </div>
    </Capitulo>
  );
}

/* ---------------------------------------------------------------- 5. Cenários */

type CampoCenario = {
  chave: keyof Cenario;
  rotulo: string;
  tipo: "pct" | "num" | "moeda" | "bool" | "pctNum";
  ajuda?: string;
};

const CAMPOS: CampoCenario[] = [
  { chave: "ocupacaoLocacao", rotulo: "Ocupação das locações", tipo: "pct", ajuda: "Parte dos horários de locação marcados na grade que é realmente vendida." },
  { chave: "ocupacaoLigas", rotulo: "Ocupação das ligas", tipo: "pct", ajuda: "Inscritos em relação aos 16 por liga." },
  { chave: "ocupacaoDayUse", rotulo: "Ocupação do day use", tipo: "pct" },
  { chave: "ocupacaoFds", rotulo: "Ocupação do fim de semana", tipo: "pct" },
  { chave: "ocupacaoPlacas", rotulo: "Placas vendidas", tipo: "pct" },
  { chave: "clubePessoas", rotulo: "Pessoas no Clube", tipo: "num" },
  { chave: "barLucro", rotulo: "Lucro do bar (mês)", tipo: "moeda", ajuda: "Estimativa. Substituir pelo número real assim que o Antônio enviar." },
  { chave: "impostoPct", rotulo: "Impostos sobre faturamento", tipo: "pctNum" },
  { chave: "taxaCartaoPct", rotulo: "Taxas de cartão e Pix", tipo: "pctNum" },
  { chave: "mesesFracos", rotulo: "Meses fracos no ano", tipo: "num", ajuda: "Inverno, chuva e férias." },
  { chave: "quedaMesesFracos", rotulo: "Queda nos meses fracos", tipo: "pct" },
  { chave: "corrigir18h", rotulo: "Erro das 18h corrigido (R$ 60)", tipo: "bool", ajuda: "Ligado: usa R$ 60 por quadra às 18h, como o Marco confirmou. Desligado: R$ 560 por quadra, como está na planilha." },
  { chave: "incluirSugeridos", rotulo: "Custos que faltavam", tipo: "bool" },
  { chave: "incluirProfessores", rotulo: "Professores parceiros", tipo: "bool" },
];

export function CapCenarios() {
  const { estado, setEstado, resultados, cenario } = useBP();
  const [comPlanilha, setComPlanilha] = useState(false);
  const linhas = estado.cenarios.filter((c) => comPlanilha || c.id !== "planilha");

  const setCampo = (id: string, chave: keyof Cenario, valor: number | boolean) =>
    setEstado((s) => ({ ...s, cenarios: s.cenarios.map((c) => (c.id === id ? { ...c, [chave]: valor } : c)) }));

  const lucros = resultados.map((r) => ({ id: r.cenario.id, nome: r.cenario.nome, lucro: r.lucroMensal, parcela: r.parcela }));

  const caixa = useMemo(() => {
    const fluxos = estado.cenarios.map((c) => fluxoCaixa(estado, c));
    return fluxos[0].map((_, m) => {
      const linha: Record<string, number> = { mes: m };
      estado.cenarios.forEach((c, i) => (linha[c.id] = fluxos[i][m].acumulado));
      return linha;
    });
  }, [estado]);

  return (
    <Capitulo
      id="cenarios"
      numero={5}
      titulo="Quatro futuros possíveis"
      subtitulo="O mesmo espaço, com quatro jeitos de encher as quadras. Escolha o cenário que guia o BI no topo da página. Todos os valores abaixo são editáveis."
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          titulo="Lucro mensal por cenário"
          descricao={`Média do ano, já com meses fracos. A linha tracejada é a parcela da compra (${moeda(lucros[0]?.parcela ?? 0)}).`}
          grafico={
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lucros} margin={{ top: 24, right: 8, left: 8, bottom: 4 }}>
                  <CartesianGrid vertical={false} stroke="var(--bp-grid)" />
                  <XAxis dataKey="nome" tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => moedaCurta(v)} tickLine={false} axisLine={false} width={78} />
                  <Tooltip cursor={{ fill: "hsl(var(--muted))" }} content={<TooltipGrafico formatar={(v) => moeda(v)} />} />
                  <ReferenceLine y={0} stroke="var(--bp-axis)" />
                  <ReferenceLine y={lucros[0]?.parcela ?? 0} stroke="var(--bp-neg)" strokeDasharray="5 4" />
                  <Bar dataKey="lucro" name="Lucro mensal" radius={[4, 4, 0, 0]} maxBarSize={64}>
                    {lucros.map((l, i) => (
                      <Cell key={l.id} fill={corCenario(l.id, i)} stroke={l.id === cenario.id ? "hsl(var(--foreground))" : undefined} strokeWidth={l.id === cenario.id ? 2 : 0} />
                    ))}
                    <LabelList
                      dataKey="lucro"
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
          tabela={<Tabela cabecalho={["Cenário", "Lucro/mês", "Retorno"]} linhas={resultados.map((r) => [r.cenario.nome, moeda(r.lucroMensal), meses(r.paybackMeses)])} />}
        />
        <ChartCard
          titulo="Caixa acumulado do Marco"
          descricao={`Entrada, reforma, capital de giro e parcelas, mês a mês, por ${estado.negociacao.horizonteMeses} meses.`}
          grafico={
            <div>
              <div className="-mt-2 mb-1 flex justify-end">
                <Interruptor ligado={comPlanilha} onChange={setComPlanilha} rotulo="Mostrar a planilha (muda a escala)" />
              </div>
              <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={caixa} margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
                  <CartesianGrid vertical={false} stroke="var(--bp-grid)" />
                  <XAxis dataKey="mes" tickLine={false} axisLine={false} tickFormatter={(m) => (m % 12 === 0 ? `${m / 12}º ano`.replace("0º ano", "início") : "")} interval={0} />
                  <YAxis tickFormatter={(v) => moedaCurta(v)} tickLine={false} axisLine={false} width={78} />
                  <ReferenceLine y={0} stroke="var(--bp-axis)" />
                  <Tooltip content={<TooltipGrafico formatar={(v) => moeda(v)} rotuloX={(m) => `Mês ${m}`} />} />
                  <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
                  {linhas.map((c) => (
                    <Line key={c.id} type="monotone" dataKey={c.id} name={c.nome} stroke={corCenario(c.id)} strokeWidth={c.id === cenario.id ? 3 : 2} dot={false} activeDot={{ r: 4 }} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
              </div>
            </div>
          }
          tabela={
            <Tabela
              cabecalho={["Mês", ...estado.cenarios.map((c) => c.nome)]}
              linhas={caixa.filter((l) => l.mes % 6 === 0).map((l) => [l.mes, ...estado.cenarios.map((c) => moeda(l[c.id]))])}
            />
          }
        />
      </div>

      <Card titulo="Premissas de cada cenário" descricao="Clique no nome para usar o cenário em todo o BI." className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm" data-tour="tabela-cenarios">
          <thead>
            <tr>
              <th className="w-[230px]" />
              {estado.cenarios.map((c, i) => (
                <th key={c.id} className="px-2 pb-3 text-left">
                  <button
                    type="button"
                    onClick={() => setEstado((s) => ({ ...s, cenarioAtivo: c.id }))}
                    className={cn("w-full rounded-xl border-2 px-3 py-2 text-left transition", c.id === cenario.id ? "border-primary bg-primary/10" : "border-transparent hover:border-border")}
                  >
                    <span className="flex items-center gap-2 font-display font-semibold">
                      <span className="inline-block size-2.5 rounded-full" style={{ background: corCenario(c.id, i) }} />
                      {c.nome}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-normal leading-snug text-muted-foreground">{c.descricao}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CAMPOS.map((f) => (
              <tr key={f.chave} className="border-t border-border/60">
                <td className="py-1.5 pr-2 text-muted-foreground" title={f.ajuda}>
                  {f.rotulo}
                </td>
                {estado.cenarios.map((c) => (
                  <td key={c.id} className="px-2 py-1.5">
                    {f.tipo === "bool" ? (
                      <Interruptor ligado={Boolean(c[f.chave])} onChange={(v) => setCampo(c.id, f.chave, v)} />
                    ) : f.tipo === "pct" ? (
                      <CampoPercentual valor={Number(c[f.chave])} onChange={(v) => setCampo(c.id, f.chave, v)} />
                    ) : (
                      <CampoNumero
                        valor={Number(c[f.chave])}
                        prefixo={f.tipo === "moeda" ? "R$" : undefined}
                        sufixo={f.tipo === "pctNum" ? "%" : undefined}
                        passo={f.tipo === "pctNum" ? 0.5 : 1}
                        onChange={(v) => setCampo(c.id, f.chave, v)}
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t-2">
              <td className="py-2 font-semibold">Lucro mensal</td>
              {resultados.map((r) => (
                <td key={r.cenario.id} className={cn("bp-num px-3 py-2 font-bold", r.lucroMensal < 0 && "text-rose-600 dark:text-rose-400")}>
                  {moeda(r.lucroMensal)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-1 font-semibold">Retorno do investimento</td>
              {resultados.map((r) => (
                <td key={r.cenario.id} className="bp-num px-3 py-1">
                  {meses(r.paybackMeses)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-1 font-semibold">Ocupação para empatar</td>
              {resultados.map((r) => (
                <td key={r.cenario.id} className="bp-num px-3 py-1">
                  {pct(r.ocupacaoEquilibrio)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Card>
    </Capitulo>
  );
}

/* ---------------------------------------------------------------- 6. Negociação */

export function CapNegociacao() {
  const { estado, setEstado, resultado: r, cenario } = useBP();
  const n = estado.negociacao;
  const set = (parcial: Partial<typeof n>) => setEstado((s) => ({ ...s, negociacao: { ...s.negociacao, ...parcial } }));
  const fluxo = useMemo(() => fluxoCaixa(estado, cenario), [estado, cenario]);
  const retorno = mesRetorno(fluxo);
  const exposicao = exposicaoMaxima(fluxo);
  const tir = tirMensal(fluxoProjeto(estado, cenario));
  const vplV = vpl(fluxoProjeto(estado, cenario), n.taxaDescontoPct);

  const precos = [450000, 500000, 550000, 600000, 650000];
  const sensibilidade = precos.map((p) => {
    const s2 = { ...estado, negociacao: { ...n, propostaValor: p } };
    return [moeda(p), ...estado.cenarios.map((c) => {
      const x = calcular(s2, c);
      return Number.isFinite(x.paybackMeses) ? `${Math.round(x.paybackMeses)} meses` : "não se paga";
    })];
  });

  return (
    <Capitulo
      id="negociacao"
      numero={6}
      titulo="Como pagar sem quebrar o caixa"
      subtitulo="Simule a proposta para o Antônio: preço, entrada, parcelas e carência. O gráfico mostra se a Arena paga a própria compra no cenário escolhido."
    >
      <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
        <Card titulo="Proposta" descricao="Tudo aqui é editável e salvo para os dois." className="space-y-3">
          <div className="grid grid-cols-2 gap-3" data-tour="proposta">
            <CampoNumero rotulo="Pedido do Antônio" prefixo="R$" passo={5000} valor={n.precoPedido} onChange={(v) => set({ precoPedido: v })} />
            <CampoNumero rotulo="Valor da proposta" prefixo="R$" passo={5000} valor={n.propostaValor} onChange={(v) => set({ propostaValor: v })} />
            <CampoNumero rotulo="Entrada" prefixo="R$" passo={5000} valor={n.entrada} onChange={(v) => set({ entrada: v })} />
            <CampoNumero rotulo="Parcelas" valor={n.parcelas} onChange={(v) => set({ parcelas: Math.max(0, Math.round(v)) })} />
            <CampoNumero rotulo="Juros ao mês" sufixo="%" passo={0.1} valor={n.jurosMensalPct} onChange={(v) => set({ jurosMensalPct: v })} />
            <CampoNumero rotulo="Carência" sufixo="meses" valor={n.carenciaMeses} onChange={(v) => set({ carenciaMeses: Math.max(0, Math.round(v)) })} ajuda="Meses sem parcela no começo, por exemplo durante a reforma." />
            <CampoNumero rotulo="Capital de giro" prefixo="R$" passo={1000} valor={n.capitalGiro} onChange={(v) => set({ capitalGiro: v })} />
            <CampoNumero rotulo="Aluguel que a Equipe paga hoje" prefixo="R$" valor={n.aluguelMarcoHoje} onChange={(v) => set({ aluguelMarcoHoje: v })} ajuda="Vira economia mensal quando o Marco é o dono. Somado ao lucro." />
          </div>
          <Interruptor ligado={n.reformaAbatidaDoPreco} onChange={(v) => set({ reformaAbatidaDoPreco: v })} rotulo="Reforma abatida do preço" />
          <details className="rounded-xl border p-3">
            <summary className="cursor-pointer text-sm font-semibold">Parâmetros da análise</summary>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <CampoNumero rotulo="Múltiplo do lucro anual" passo={0.1} valor={n.multiploValuation} onChange={(v) => set({ multiploValuation: v })} ajuda="Negócios pequenos de serviço costumam ser vendidos entre 2 e 4 vezes o lucro anual." />
              <CampoNumero rotulo="Retorno desejado" sufixo="meses" valor={n.paybackAlvoMeses} onChange={(v) => set({ paybackAlvoMeses: v })} />
              <CampoNumero rotulo="Taxa de desconto" sufixo="% a.m." passo={0.1} valor={n.taxaDescontoPct} onChange={(v) => set({ taxaDescontoPct: v })} ajuda="Quanto o dinheiro do Marco renderia em outra aplicação." />
              <CampoNumero rotulo="Horizonte" sufixo="meses" valor={n.horizonteMeses} onChange={(v) => set({ horizonteMeses: Math.max(12, Math.min(120, Math.round(v))) })} />
            </div>
          </details>
        </Card>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi titulo="Parcela" valor={moedaCurta(r.parcela)} detalhe={`${n.parcelas}× de ${moeda(r.parcela)}`} />
            <Kpi titulo="Sobra após parcela" valor={moedaCurta(r.folgaAposParcela)} detalhe={`cenário ${cenario.nome}`} destaque />
            <Kpi titulo="Dinheiro necessário" valor={moedaCurta(-exposicao)} detalhe="ponto mais baixo do caixa" />
            <Kpi titulo="Caixa volta ao positivo" valor={retorno ? `mês ${retorno}` : "não volta"} detalhe={`em ${n.horizonteMeses} meses`} />
            <Kpi titulo="Valor pelos números" valor={moedaCurta(r.valorJusto)} detalhe={`${n.multiploValuation}× lucro anual`} />
            <Kpi titulo="Preço teto" valor={moedaCurta(Math.max(0, r.precoMaxPayback))} detalhe={`retorno em ${n.paybackAlvoMeses} meses`} />
            <Kpi titulo="TIR do negócio" valor={tir === null ? "n/d" : `${pct(tir, 1)} a.m.`} detalhe="sem valor de revenda" />
            <Kpi titulo="VPL" valor={moedaCurta(vplV)} detalhe={`a ${n.taxaDescontoPct}% a.m.`} />
          </div>
          <ChartCard
            titulo={`Caixa do Marco mês a mês · ${cenario.nome}`}
            descricao="Saldo acumulado: abaixo de zero é dinheiro que o Marco precisa ter."
            grafico={
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={fluxo} margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
                    <defs>
                      <linearGradient id="bp-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--bp-s1)" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="var(--bp-s1)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--bp-grid)" />
                    <XAxis dataKey="mes" tickLine={false} axisLine={false} tickFormatter={(m) => (m % 6 === 0 ? `m${m}` : "")} interval={0} />
                    <YAxis tickFormatter={(v) => moedaCurta(v)} tickLine={false} axisLine={false} width={78} />
                    <ReferenceLine y={0} stroke="var(--bp-axis)" />
                    <Tooltip content={<TooltipGrafico formatar={(v) => moeda(v)} rotuloX={(m) => `Mês ${m}`} />} />
                    <Area type="monotone" dataKey="acumulado" name="Caixa acumulado" stroke="var(--bp-s1)" strokeWidth={2} fill="url(#bp-area)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            }
            tabela={<Tabela cabecalho={["Mês", "Lucro", "Parcela", "Acumulado"]} linhas={fluxo.map((p) => [p.mes, moeda(p.lucro), moeda(p.parcela), moeda(p.acumulado)])} />}
          />
        </div>
      </div>
      <Card titulo="Quanto o preço muda o retorno" descricao="Tempo de retorno do investimento total (compra + reforma + giro) para cada valor de compra.">
        <Tabela cabecalho={["Preço", ...estado.cenarios.map((c) => c.nome)]} linhas={sensibilidade} />
      </Card>
    </Capitulo>
  );
}

/* ---------------------------------------------------------------- 7. Reforma */

export function CapReforma() {
  const { estado, setEstado, resultado: r } = useBP();
  const ref = estado.reforma;
  const set = (p: Partial<typeof ref>) => setEstado((s) => ({ ...s, reforma: { ...s.reforma, ...p } }));
  const perda = (r.receitaMedia - r.placasMensal) * (ref.diasParados / 30);

  return (
    <Capitulo
      id="reforma"
      numero={7}
      titulo="A reforma da areia e da drenagem"
      subtitulo="A drenagem ruim já existe hoje e tira dias de jogo depois de cada chuva. A obra entra no investimento e as quadras paradas entram no caixa do primeiro mês."
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi titulo="Custo da reforma" valor={moedaCurta(r.reformaTotal)} detalhe="itens ativos" destaque />
        <Kpi titulo="Peso no preço" valor={pct(r.reformaTotal / Math.max(1, estado.negociacao.precoPedido), 1)} detalhe="do pedido do Antônio" />
        <Kpi titulo="Receita perdida" valor={moedaCurta(perda)} detalhe={`${ref.diasParados} dias parados`} />
        <Kpi titulo="Quem paga" valor={estado.negociacao.reformaAbatidaDoPreco ? "Abatida" : "Comprador"} detalhe="ajuste em Negociação" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card titulo="Orçamento" descricao="Trocar a estimativa pelos orçamentos assim que chegarem.">
          <ListaValores itens={ref.itens} onChange={(itens) => set({ itens })} rotuloNovo="Novo item da obra" />
        </Card>
        <Card titulo="Planejamento" className="space-y-3">
          <CampoNumero rotulo="Dias de quadras paradas" valor={ref.diasParados} onChange={(v) => set({ diasParados: Math.max(0, Math.round(v)) })} />
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Início previsto</span>
            <input type="month" className="bp-input" value={ref.inicioPrevisto} onChange={(e) => set({ inicioPrevisto: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Notas da obra</span>
            <textarea rows={5} className="bp-input" value={ref.notas} placeholder="Empresas consultadas, prazos, tipo de areia, garantia..." onChange={(e) => set({ notas: e.target.value })} />
          </label>
        </Card>
      </div>
    </Capitulo>
  );
}
