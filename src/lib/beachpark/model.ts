// Motor de cálculo do Estudo de Aquisição da Arena Beach Park.
// Funções puras: recebem o estado editável e um cenário, devolvem os números do BI.

import type { BeachParkState, Cenario, TipoCelula } from "./types";

export interface ReceitaGrade {
  locacao: number;
  ligas: number;
  dayuse: number;
  eventos: number;
  confirmar18h: number;
  total: number;
}

export interface Resultado {
  cenario: Cenario;
  gradeSemanal: ReceitaGrade;
  gradeMensal: number;
  ligasSemana: number;
  fdsMensal: number;
  clubeMensal: number;
  placasMensal: number;
  barMensal: number;
  professoresMensal: number;
  /** receita de um mês cheio, antes da sazonalidade */
  receitaMesCheio: number;
  fatorSazonal: number;
  /** média mensal ao longo do ano, já com os meses fracos */
  receitaMedia: number;
  impostos: number;
  taxasCartao: number;
  custosPlanilha: number;
  custosSugeridos: number;
  custosTotais: number;
  lucroMensal: number;
  lucroAnual: number;
  margem: number;
  reformaTotal: number;
  valorCompra: number;
  investimentoTotal: number;
  paybackMeses: number;
  roiAnual: number;
  ocupacaoEquilibrio: number;
  parcela: number;
  folgaAposParcela: number;
  valorJusto: number;
  precoMaxPayback: number;
}

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function reformaTotal(s: BeachParkState): number {
  return soma(s.reforma.itens.filter((i) => i.ativo).map((i) => i.valor));
}

export function receitaGrade(s: BeachParkState, c: Cenario): ReceitaGrade {
  const r: ReceitaGrade = { locacao: 0, ligas: 0, dayuse: 0, eventos: 0, confirmar18h: 0, total: 0 };
  const p = s.premissas;
  s.grade.celulas.forEach((dias) =>
    dias.forEach((quadras) =>
      quadras.forEach((cel) => {
        const v = Number(cel.v) || 0;
        switch (cel.t as TipoCelula) {
          case "locacao":
            r.locacao += v * c.ocupacaoLocacao;
            break;
          case "liga":
            r.ligas += v * c.ocupacaoLigas;
            break;
          case "dayuse":
            r.dayuse += v * c.ocupacaoDayUse;
            break;
          case "evento":
            r.eventos += v * c.ocupacaoLocacao;
            break;
          case "confirmar":
            // Linha das 18h: tratada por horário, logo abaixo.
            break;
          default:
            break;
        }
      }),
    ),
  );
  // Linha 15 da planilha (18h). O Marco confirmou (áudio de 19/12/2026) que repetiu ali o valor
  // da liga, R$ 560, por engano. O certo é a hora de quadra às 18h (premissa de R$ 60).
  linhas18h(s).forEach((g) => {
    r.confirmar18h += g.quadras * (c.corrigir18h ? p.precoHora18 : g.valor) * c.ocupacaoLocacao;
  });
  r.total = r.locacao + r.ligas + r.dayuse + r.eventos + r.confirmar18h;
  return r;
}

export interface Grupo18h {
  hora: number;
  dia: number;
  quadras: number;
  valor: number;
}

/** Agrupa, por horário e dia, as quadras da linha das 18h lançadas com o valor da liga. */
export function linhas18h(s: BeachParkState): Grupo18h[] {
  const grupos: Grupo18h[] = [];
  s.grade.celulas.forEach((dias, h) =>
    dias.forEach((qs, d) => {
      const cels = qs.filter((c) => c.t === "confirmar");
      if (!cels.length) return;
      const valor = cels.reduce((a, c) => a + (Number(c.v) || 0), 0) / cels.length;
      grupos.push({ hora: s.grade.horas[h], dia: d, quadras: cels.length, valor });
    }),
  );
  return grupos;
}

/** Ligas por semana: uma célula "liga" por liga (as 10 das 19h, em células mescladas de 2 quadras). */
export function contarLigasSemana(s: BeachParkState): number {
  let n = 0;
  s.grade.celulas.forEach((dias) => dias.forEach((qs) => qs.forEach((cel) => cel.t === "liga" && n++)));
  return n;
}

/** Parcela pelo sistema Price; com juros zero, divisão simples. */
export function parcelaPrice(valor: number, n: number, jurosPct: number): number {
  if (valor <= 0 || n <= 0) return 0;
  const i = jurosPct / 100;
  if (i === 0) return valor / n;
  return (valor * i) / (1 - Math.pow(1 + i, -n));
}

export function valorFinanciado(s: BeachParkState): number {
  const n = s.negociacao;
  const compra = valorCompra(s);
  return Math.max(0, compra - n.entrada);
}

export function valorCompra(s: BeachParkState): number {
  const n = s.negociacao;
  return n.reformaAbatidaDoPreco ? Math.max(0, n.propostaValor - reformaTotal(s)) : n.propostaValor;
}

export function calcular(s: BeachParkState, c: Cenario): Resultado {
  const g = receitaGrade(s, c);
  const semanas = s.premissas.semanasMes;
  const gradeMensal = g.total * semanas;
  const fdsMensal = soma(s.fds.filter((f) => f.ativo).map((f) => f.vezesMes * f.pessoas * f.preco)) * c.ocupacaoFds;
  const clubeMensal = c.clubePessoas * s.clube.mensalidade;
  const placasMensal = soma(s.placas.filter((p) => p.ativo).map((p) => p.valor)) * c.ocupacaoPlacas;
  const barMensal = c.barLucro;
  const professoresMensal = c.incluirProfessores ? s.professores.valorMensal : 0;

  const operacional = gradeMensal + fdsMensal + clubeMensal + professoresMensal;
  const receitaMesCheio = operacional + placasMensal + barMensal;
  const fatorSazonal = (12 - c.mesesFracos * c.quedaMesesFracos) / 12;
  // Placas são contratos mensais: não caem nos meses fracos.
  const receitaMedia = (operacional + barMensal) * fatorSazonal + placasMensal;

  const baseImposto = operacional * fatorSazonal + placasMensal;
  const impostos = baseImposto * (c.impostoPct / 100);
  const taxasCartao = operacional * fatorSazonal * (c.taxaCartaoPct / 100);

  const custosPlanilha = soma(s.custos.filter((x) => x.ativo && !x.sugerido).map((x) => x.valor));
  const custosSugeridos = c.incluirSugeridos ? soma(s.custos.filter((x) => x.ativo && x.sugerido).map((x) => x.valor)) : 0;
  const custosTotais = custosPlanilha + custosSugeridos;

  const lucroMensal = receitaMedia - impostos - taxasCartao - custosTotais + s.negociacao.aluguelMarcoHoje;
  const lucroAnual = lucroMensal * 12;

  const ref = reformaTotal(s);
  const compra = valorCompra(s);
  const investimentoTotal = compra + ref + s.negociacao.capitalGiro;
  const paybackMeses = lucroMensal > 0 ? investimentoTotal / lucroMensal : Infinity;
  const roiAnual = investimentoTotal > 0 ? lucroAnual / investimentoTotal : 0;

  const parcela = parcelaPrice(valorFinanciado(s), s.negociacao.parcelas, s.negociacao.jurosMensalPct);

  return {
    cenario: c,
    gradeSemanal: g,
    gradeMensal,
    ligasSemana: contarLigasSemana(s),
    fdsMensal,
    clubeMensal,
    placasMensal,
    barMensal,
    professoresMensal,
    receitaMesCheio,
    fatorSazonal,
    receitaMedia,
    impostos,
    taxasCartao,
    custosPlanilha,
    custosSugeridos,
    custosTotais,
    lucroMensal,
    lucroAnual,
    margem: receitaMedia > 0 ? lucroMensal / receitaMedia : 0,
    reformaTotal: ref,
    valorCompra: compra,
    investimentoTotal,
    paybackMeses,
    roiAnual,
    ocupacaoEquilibrio: ocupacaoEquilibrio(s, c, 0),
    parcela,
    folgaAposParcela: lucroMensal - parcela,
    valorJusto: lucroAnual * s.negociacao.multiploValuation,
    precoMaxPayback: lucroMensal * s.negociacao.paybackAlvoMeses - ref - s.negociacao.capitalGiro,
  };
}

/** Cenário com todas as ocupações multiplicadas por k (relativas a 100%). */
function comOcupacao(c: Cenario, k: number): Cenario {
  return {
    ...c,
    ocupacaoLocacao: k,
    ocupacaoLigas: k,
    ocupacaoDayUse: k,
    ocupacaoFds: k,
  };
}

/**
 * Ocupação única (aplicada a locações, ligas, day use e fim de semana) em que o lucro
 * mensal fica igual a `alvo`. O lucro é linear na ocupação, então dois pontos bastam.
 */
export function ocupacaoEquilibrio(s: BeachParkState, c: Cenario, alvo: number): number {
  const l0 = lucroSimples(s, comOcupacao(c, 0));
  const l1 = lucroSimples(s, comOcupacao(c, 1));
  if (l1 === l0) return l0 >= alvo ? 0 : Infinity;
  const k = (alvo - l0) / (l1 - l0);
  return Math.max(0, k);
}

function lucroSimples(s: BeachParkState, c: Cenario): number {
  // versão sem recursão do cálculo de lucro (evita ocupacaoEquilibrio chamar calcular)
  const g = receitaGrade(s, c);
  const gradeMensal = g.total * s.premissas.semanasMes;
  const fds = soma(s.fds.filter((f) => f.ativo).map((f) => f.vezesMes * f.pessoas * f.preco)) * c.ocupacaoFds;
  const clube = c.clubePessoas * s.clube.mensalidade;
  const placas = soma(s.placas.filter((p) => p.ativo).map((p) => p.valor)) * c.ocupacaoPlacas;
  const prof = c.incluirProfessores ? s.professores.valorMensal : 0;
  const operacional = gradeMensal + fds + clube + prof;
  const fator = (12 - c.mesesFracos * c.quedaMesesFracos) / 12;
  const receita = (operacional + c.barLucro) * fator + placas;
  const impostos = (operacional * fator + placas) * (c.impostoPct / 100);
  const cartao = operacional * fator * (c.taxaCartaoPct / 100);
  const custos =
    soma(s.custos.filter((x) => x.ativo && !x.sugerido).map((x) => x.valor)) +
    (c.incluirSugeridos ? soma(s.custos.filter((x) => x.ativo && x.sugerido).map((x) => x.valor)) : 0);
  return receita - impostos - cartao - custos + s.negociacao.aluguelMarcoHoje;
}

export interface PontoFluxo {
  mes: number;
  lucro: number;
  parcela: number;
  saldoMes: number;
  acumulado: number;
}

/**
 * Fluxo de caixa mês a mês do comprador: mês 0 = entrada + reforma + capital de giro;
 * depois, lucro operacional menos parcelas (com carência). No mês da reforma, a receita
 * cai proporcionalmente aos dias de quadras paradas.
 */
export function fluxoCaixa(s: BeachParkState, c: Cenario): PontoFluxo[] {
  const r = calcular(s, c);
  const n = s.negociacao;
  const pontos: PontoFluxo[] = [];
  const inicial = -(Math.min(n.entrada, r.valorCompra) + r.reformaTotal + n.capitalGiro);
  let acumulado = inicial;
  pontos.push({ mes: 0, lucro: 0, parcela: 0, saldoMes: inicial, acumulado });
  const receitaOperacional = r.receitaMedia - r.placasMensal;
  let diasRestantes = s.reforma.diasParados;
  for (let m = 1; m <= n.horizonteMeses; m++) {
    let lucro = r.lucroMensal;
    if (diasRestantes > 0) {
      const frac = Math.min(1, diasRestantes / 30);
      lucro -= receitaOperacional * frac * (1 - c.impostoPct / 100 - c.taxaCartaoPct / 100);
      diasRestantes -= 30;
    }
    const emParcela = m > n.carenciaMeses && m <= n.carenciaMeses + n.parcelas;
    const parcela = emParcela ? r.parcela : 0;
    const saldoMes = lucro - parcela;
    acumulado += saldoMes;
    pontos.push({ mes: m, lucro, parcela, saldoMes, acumulado });
  }
  return pontos;
}

/** Mês em que o caixa acumulado do comprador volta a ficar positivo (ou null). */
export function mesRetorno(fluxo: PontoFluxo[]): number | null {
  const p = fluxo.find((x) => x.mes > 0 && x.acumulado >= 0);
  return p ? p.mes : null;
}

/** Menor saldo acumulado: quanto dinheiro o comprador precisa ter para atravessar o período. */
export function exposicaoMaxima(fluxo: PontoFluxo[]): number {
  return Math.min(...fluxo.map((p) => p.acumulado));
}

/** Fluxo do negócio desalavancado (sem parcelas): investimento total no mês 0. */
export function fluxoProjeto(s: BeachParkState, c: Cenario): number[] {
  const r = calcular(s, c);
  const fluxo = fluxoCaixa(s, c);
  return [-r.investimentoTotal, ...fluxo.slice(1).map((p) => p.lucro)];
}

export function vpl(fluxos: number[], taxaMensalPct: number): number {
  const i = taxaMensalPct / 100;
  return fluxos.reduce((acc, f, t) => acc + f / Math.pow(1 + i, t), 0);
}

/** TIR mensal por bisseção. Retorna null quando não há troca de sinal. */
export function tirMensal(fluxos: number[]): number | null {
  const f = (r: number) => fluxos.reduce((acc, v, t) => acc + v / Math.pow(1 + r, t), 0);
  let lo = -0.99;
  let hi = 1;
  if (f(lo) * f(hi) > 0) return null;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (f(lo) * f(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export interface DegrauConta {
  id: string;
  rotulo: string;
  explicacao: string;
  delta: number;
  acumulado: number;
}

/**
 * "A conta passo a passo": parte do lucro da planilha e aplica, uma a uma, as diferenças
 * até chegar ao cenário alvo. Cada degrau mostra quanto aquele ajuste muda o lucro mensal.
 */
export function contaPassoAPasso(s: BeachParkState, alvo: Cenario): { inicio: number; degraus: DegrauConta[]; fim: number } {
  const base = s.cenarios.find((c) => c.id === "planilha") ?? alvo;
  let atual: Cenario = { ...base };
  const inicio = calcular(s, atual).lucroMensal;
  const passos: { id: string; rotulo: string; explicacao: string; aplica: (c: Cenario) => Cenario }[] = [
    {
      id: "18h",
      rotulo: "Erro da linha das 18h",
      explicacao: "O Marco confirmou que repetiu o valor da liga (R$ 560) nas quadras das 18h por engano. O certo é a hora de quadra, R$ 60.",
      aplica: (c) => ({ ...c, corrigir18h: alvo.corrigir18h }),
    },
    {
      id: "ocupacao",
      rotulo: "Ocupação real",
      explicacao: "A planilha considera 100% das quadras vendidas em todos os horários marcados.",
      aplica: (c) => ({
        ...c,
        ocupacaoLocacao: alvo.ocupacaoLocacao,
        ocupacaoLigas: alvo.ocupacaoLigas,
        ocupacaoDayUse: alvo.ocupacaoDayUse,
        ocupacaoFds: alvo.ocupacaoFds,
        ocupacaoPlacas: alvo.ocupacaoPlacas,
        clubePessoas: alvo.clubePessoas,
      }),
    },
    {
      id: "sazonal",
      rotulo: "Meses fracos",
      explicacao: "Inverno, chuva e férias reduzem o movimento em parte do ano.",
      aplica: (c) => ({ ...c, mesesFracos: alvo.mesesFracos, quedaMesesFracos: alvo.quedaMesesFracos }),
    },
    {
      id: "bar",
      rotulo: "Bar",
      explicacao: "O lucro do bar é estimativa: ainda não temos os números reais.",
      aplica: (c) => ({ ...c, barLucro: alvo.barLucro }),
    },
    {
      id: "impostos",
      rotulo: "Impostos e taxas",
      explicacao: "Impostos sobre o faturamento e taxas de cartão e Pix não estão na planilha.",
      aplica: (c) => ({ ...c, impostoPct: alvo.impostoPct, taxaCartaoPct: alvo.taxaCartaoPct }),
    },
    {
      id: "custos",
      rotulo: "Custos que faltam",
      explicacao: "Equipe, contabilidade, manutenção, marketing, seguro e reserva de reinvestimento.",
      aplica: (c) => ({ ...c, incluirSugeridos: alvo.incluirSugeridos }),
    },
    {
      id: "professores",
      rotulo: "Professores parceiros",
      explicacao: "Receita do bloco com 2 outros professores, quando ligada no cenário.",
      aplica: (c) => ({ ...c, incluirProfessores: alvo.incluirProfessores }),
    },
  ];
  const degraus: DegrauConta[] = [];
  let anterior = inicio;
  for (const p of passos) {
    atual = p.aplica(atual);
    const lucro = calcular(s, atual).lucroMensal;
    const delta = lucro - anterior;
    if (Math.abs(delta) >= 1) {
      degraus.push({ id: p.id, rotulo: p.rotulo, explicacao: p.explicacao, delta, acumulado: lucro });
    }
    anterior = lucro;
  }
  return { inicio, degraus, fim: anterior };
}

export const moeda = (v: number, casas = 0) =>
  Number.isFinite(v)
    ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: casas, minimumFractionDigits: casas })
    : "Não se paga";

export const moedaCurta = (v: number) => {
  if (!Number.isFinite(v)) return "n/d";
  const a = Math.abs(v);
  const s = v < 0 ? "−" : "";
  if (a >= 1_000_000) return `${s}R$ ${(a / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} mi`;
  if (a >= 1_000) return `${s}R$ ${(a / 1_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return `${s}R$ ${a.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
};

export const pct = (v: number, casas = 0) =>
  Number.isFinite(v) ? `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: casas, minimumFractionDigits: casas })}%` : "n/d";

export const meses = (v: number) => {
  if (!Number.isFinite(v) || v <= 0) return "Não se paga";
  if (v > 120) return "mais de 10 anos";
  if (v < 12) return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} meses`;
  const anos = v / 12;
  return `${Math.round(v)} meses (${anos.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} anos)`;
};
