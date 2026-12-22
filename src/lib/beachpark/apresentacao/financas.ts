// Motor de cálculo das apresentações: histórico da Equipe, capacidade de pagamento
// (Arena + Equipe contra Sicoob + vendedor) e estruturas para investidores.
// Funções puras, sem acesso a rede.

import { calcular, ocupacaoEquilibrio, parcelaPrice, tirMensal, type Resultado } from "../model";
import type { BeachParkState, Cenario } from "../types";
import type { MesEquipe, Proposta, Snapshot } from "./types";

export const CENARIOS_APRESENTACAO = ["otimista", "realista", "conservador"] as const;
export type CenarioApresentacao = (typeof CENARIOS_APRESENTACAO)[number];

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const media = (xs: number[]) => (xs.length ? soma(xs) / xs.length : 0);

/* ------------------------------------------------------------------ Equipe Marco Roza */

export interface AnoEquipe {
  ano: number;
  meses: number;
  receita: number;
  despesa: number;
  saldo: number;
  saldoMedio: number;
  parcial: boolean;
}

export interface TrimestreEquipe {
  rotulo: string;
  receita: number;
  despesa: number;
  saldo: number;
}

export interface ResumoEquipe {
  /** do primeiro mês com receita até o mês do retrato (o último pode estar em andamento) */
  meses: MesEquipe[];
  /** meses já encerrados na data do retrato */
  fechados: MesEquipe[];
  inicio: string;
  mesesOperando: number;
  receitaTotal: number;
  despesaTotal: number;
  saldoTotal: number;
  previstoTotal: number;
  /** recebido ÷ faturado */
  recebimento: number;
  margem: number;
  mesesNegativos: number;
  media12: { receita: number; despesa: number; saldo: number };
  min24: number;
  max24: number;
  porAno: AnoEquipe[];
  trimestres: TrimestreEquipe[];
  /** saldo médio do último ano fechado ÷ saldo médio do primeiro ano */
  crescimento: number;
}

const saldoDe = (m: MesEquipe) => m.receita - m.despesa;

export function resumoEquipe(mesesBrutos: MesEquipe[], geradoEm: string, alunosAtivos = 0): ResumoEquipe & { alunosAtivos: number } {
  const ordenados = [...mesesBrutos].sort((a, b) => a.mes.localeCompare(b.mes));
  const primeiro = ordenados.findIndex((m) => m.receita > 0);
  const meses = primeiro >= 0 ? ordenados.slice(primeiro) : [];
  const mesRetrato = geradoEm.slice(0, 7);
  const fechados = meses.filter((m) => m.mes < mesRetrato);

  const receitaTotal = soma(meses.map((m) => m.receita));
  const despesaTotal = soma(meses.map((m) => m.despesa));
  const previstoTotal = soma(meses.map((m) => m.previsto));
  const ult12 = fechados.slice(-12);
  const ult24 = fechados.slice(-24).map(saldoDe);

  const anos = new Map<number, MesEquipe[]>();
  meses.forEach((m) => {
    const a = Number(m.mes.slice(0, 4));
    anos.set(a, [...(anos.get(a) ?? []), m]);
  });
  const porAno: AnoEquipe[] = [...anos.entries()].map(([ano, ms]) => {
    const receita = soma(ms.map((m) => m.receita));
    const despesa = soma(ms.map((m) => m.despesa));
    return {
      ano,
      meses: ms.length,
      receita,
      despesa,
      saldo: receita - despesa,
      saldoMedio: (receita - despesa) / ms.length,
      parcial: ms.some((m) => m.mes >= mesRetrato) || ms.length < 12,
    };
  });

  const tri = new Map<string, MesEquipe[]>();
  meses.forEach((m) => {
    const t = `${Math.floor((Number(m.mes.slice(5, 7)) - 1) / 3) + 1}º tri ${m.mes.slice(2, 4)}`;
    tri.set(t, [...(tri.get(t) ?? []), m]);
  });
  const trimestres = [...tri.entries()].map(([rotulo, ms]) => {
    const receita = soma(ms.map((m) => m.receita));
    const despesa = soma(ms.map((m) => m.despesa));
    return { rotulo, receita, despesa, saldo: receita - despesa };
  });

  const anosCheios = porAno.filter((a) => a.meses >= 6);
  const crescimento = anosCheios.length >= 2 ? anosCheios[anosCheios.length - 1].saldoMedio / anosCheios[0].saldoMedio : 1;

  return {
    meses,
    fechados,
    inicio: meses[0]?.mes ?? mesRetrato,
    mesesOperando: meses.length,
    receitaTotal,
    despesaTotal,
    saldoTotal: receitaTotal - despesaTotal,
    previstoTotal,
    recebimento: previstoTotal > 0 ? receitaTotal / previstoTotal : 1,
    margem: receitaTotal > 0 ? (receitaTotal - despesaTotal) / receitaTotal : 0,
    mesesNegativos: meses.filter((m) => saldoDe(m) < 0).length,
    media12: {
      receita: media(ult12.map((m) => m.receita)),
      despesa: media(ult12.map((m) => m.despesa)),
      saldo: media(ult12.map(saldoDe)),
    },
    min24: ult24.length ? Math.min(...ult24) : 0,
    max24: ult24.length ? Math.max(...ult24) : 0,
    porAno,
    trimestres,
    crescimento,
    alunosAtivos,
  };
}

/* ------------------------------------------------------------------ Arena */

export function cenarioBase(estado: BeachParkState, id: string): Cenario {
  return estado.cenarios.find((c) => c.id === id) ?? estado.cenarios[0];
}

/**
 * Cenário com a ocupação das locações trocada por `ocupacao` (0 a 1). As demais ocupações
 * (ligas, day use, fim de semana) acompanham na mesma proporção, sem passar de 100%.
 */
export function comOcupacao(c: Cenario, ocupacao?: number): Cenario {
  if (ocupacao === undefined || c.ocupacaoLocacao <= 0) return c;
  const k = ocupacao / c.ocupacaoLocacao;
  const lim = (v: number) => Math.min(1, Math.max(0, v * k));
  return {
    ...c,
    ocupacaoLocacao: Math.min(1, Math.max(0, ocupacao)),
    ocupacaoLigas: lim(c.ocupacaoLigas),
    ocupacaoDayUse: lim(c.ocupacaoDayUse),
    ocupacaoFds: lim(c.ocupacaoFds),
  };
}

export function resultadoArena(estado: BeachParkState, id: string, ocupacao?: number): Resultado {
  return calcular(estado, comOcupacao(cenarioBase(estado, id), ocupacao));
}

/* ------------------------------------------------------------------ Dívida */

/** Pagamentos mensais de um empréstimo: carência só com juros e depois parcelas pelo sistema Price. */
export function cronogramaEmprestimo(valor: number, prazo: number, taxaPct: number, carencia: number, horizonte: number): number[] {
  const i = taxaPct / 100;
  const parcela = parcelaPrice(valor, prazo, taxaPct);
  return Array.from({ length: horizonte }, (_, k) => {
    const m = k + 1;
    if (m <= carencia) return valor * i;
    if (m <= carencia + prazo) return parcela;
    return 0;
  });
}

export function parcelaSicoob(p: Proposta): number {
  return parcelaPrice(p.sicoob.valor, p.sicoob.prazoMeses, p.sicoob.taxaMensalPct);
}

export function saldoVendedor(p: Proposta): number {
  return Math.max(0, p.preco - p.entrada);
}

export function parcelaVendedor(p: Proposta): number {
  return parcelaPrice(saldoVendedor(p), p.parcelasVendedor, p.jurosVendedorPct);
}

/** Parcelas ao vendedor: a carência só adia o início (sem juros nesse período). */
export function cronogramaVendedor(p: Proposta, horizonte: number): number[] {
  const parcela = parcelaVendedor(p);
  return Array.from({ length: horizonte }, (_, k) => {
    const m = k + 1 - p.carenciaVendedorMeses;
    return m >= 1 && m <= p.parcelasVendedor ? parcela : 0;
  });
}

export const totalObras = (p: Proposta) => soma(p.usos.filter((u) => u.tipo === "obra").map((u) => u.valor));
export const totalReserva = (p: Proposta) => soma(p.usos.filter((u) => u.tipo === "reserva").map((u) => u.valor));

/** Caixa no dia da compra: crédito recebido menos entrada e obras. */
export function caixaInicial(p: Proposta, credito = p.sicoob.valor): number {
  return credito - p.entrada - totalObras(p);
}

/* ------------------------------------------------------------------ Fluxo combinado */

export interface MesFluxo {
  mes: number;
  arena: number;
  equipe: number;
  sicoob: number;
  vendedor: number;
  servico: number;
  saldo: number;
  caixa: number;
}

export interface OpcoesFluxo {
  ocupacao?: number;
  /** fração do saldo da Equipe que se mantém (1 = igual ao histórico) */
  fatorEquipe?: number;
  proposta?: Proposta;
  /** pagamentos de dívida alternativos ao Sicoob (estruturas de investidor) */
  credito?: { valor: number; pagamentos: number[] };
  /** compra à vista: sem parcelas ao vendedor */
  semVendedor?: boolean;
}

/** Lucro da Arena mês a mês, com a perda de receita dos dias de obra no começo. */
export function lucroArenaMensal(estado: BeachParkState, c: Cenario, horizonte: number): number[] {
  const r = calcular(estado, c);
  const receitaOperacional = r.receitaMedia - r.placasMensal;
  let dias = estado.reforma.diasParados;
  return Array.from({ length: horizonte }, () => {
    let lucro = r.lucroMensal;
    if (dias > 0) {
      const frac = Math.min(1, dias / 30);
      lucro -= receitaOperacional * frac * (1 - c.impostoPct / 100 - c.taxaCartaoPct / 100);
      dias -= 30;
    }
    return lucro;
  });
}

export function fluxoCombinado(snap: Snapshot, cenarioId: string, op: OpcoesFluxo = {}): MesFluxo[] {
  const p = op.proposta ?? snap.proposta;
  const H = p.horizonteMeses;
  const c = comOcupacao(cenarioBase(snap.arena, cenarioId), op.ocupacao);
  const arena = lucroArenaMensal(snap.arena, c, H);
  const equipe = p.equipeMensal * (op.fatorEquipe ?? 1);
  const credito = op.credito?.valor ?? p.sicoob.valor;
  const divida = op.credito?.pagamentos ?? cronogramaEmprestimo(p.sicoob.valor, p.sicoob.prazoMeses, p.sicoob.taxaMensalPct, p.sicoob.carenciaMeses, H);
  const vend = op.semVendedor ? Array(H).fill(0) : cronogramaVendedor(p, H);
  const inicio = op.semVendedor ? credito - p.preco - totalObras(p) : caixaInicial(p, credito);
  let caixa = inicio;
  return Array.from({ length: H }, (_, k) => {
    const sicoob = divida[k] ?? 0;
    const vendedor = vend[k] ?? 0;
    const servico = sicoob + vendedor;
    const saldo = arena[k] + equipe - servico;
    caixa += saldo;
    return { mes: k + 1, arena: arena[k], equipe, sicoob, vendedor, servico, saldo, caixa };
  });
}

export interface Capacidade {
  arena: number;
  equipe: number;
  geracao: number;
  parcelaSicoob: number;
  parcelaVendedor: number;
  /** maior serviço de dívida mensal no período */
  servicoPico: number;
  sobra: number;
  /** índice de cobertura: geração ÷ serviço da dívida */
  dscr: number;
  /** quanto das parcelas a Equipe cobre sozinha */
  coberturaEquipe: number;
  caixaInicial: number;
  caixaMinimo: number;
  mesCaixaMinimo: number;
  mesesNegativos: number;
  caixaFinal: number;
  /** lucro que a Arena precisa gerar para fechar a conta com a Equipe */
  arenaNecessaria: number;
  /** ocupação uniforme da grade que gera esse lucro */
  ocupacaoNecessaria: number;
  fluxo: MesFluxo[];
}

export function capacidade(snap: Snapshot, cenarioId: string, op: OpcoesFluxo = {}): Capacidade {
  const p = op.proposta ?? snap.proposta;
  const c = comOcupacao(cenarioBase(snap.arena, cenarioId), op.ocupacao);
  const r = calcular(snap.arena, c);
  const fluxo = fluxoCombinado(snap, cenarioId, op);
  const equipe = p.equipeMensal * (op.fatorEquipe ?? 1);
  const servicoPico = Math.max(0, ...fluxo.map((f) => f.servico));
  const geracao = r.lucroMensal + equipe;
  const arenaNecessaria = Math.max(0, servicoPico - equipe);
  let min = Infinity;
  let mesMin = 0;
  fluxo.forEach((f) => {
    if (f.caixa < min) {
      min = f.caixa;
      mesMin = f.mes;
    }
  });
  return {
    arena: r.lucroMensal,
    equipe,
    geracao,
    parcelaSicoob: op.credito ? Math.max(0, ...op.credito.pagamentos) : parcelaSicoob(p),
    parcelaVendedor: op.semVendedor ? 0 : parcelaVendedor(p),
    servicoPico,
    sobra: geracao - servicoPico,
    dscr: servicoPico > 0 ? geracao / servicoPico : Infinity,
    coberturaEquipe: servicoPico > 0 ? Math.min(1, equipe / servicoPico) : 1,
    caixaInicial: fluxo.length ? fluxo[0].caixa - fluxo[0].saldo : 0,
    caixaMinimo: min,
    mesCaixaMinimo: mesMin,
    mesesNegativos: fluxo.filter((f) => f.saldo < 0).length,
    caixaFinal: fluxo.length ? fluxo[fluxo.length - 1].caixa : 0,
    arenaNecessaria,
    ocupacaoNecessaria: ocupacaoEquilibrio(snap.arena, c, arenaNecessaria),
    fluxo,
  };
}

/* ------------------------------------------------------------------ Investidores */

export type ModoCaptacao = "complemento" | "avista";
export type Estrutura = "mutuo" | "resultado" | "minoritario";

export interface ParamsInvestidor {
  modo: ModoCaptacao;
  mutuo: { taxaMensalPct: number; prazoMeses: number; carenciaMeses: number };
  /** percentual da receita da Arena pago ao investidor até atingir o teto (múltiplo do capital) */
  resultado: { pctReceita: number; tetoMultiplo: number };
  /** participação na Arena com recompra garantida pelo Marco */
  minoritario: { pct: number; anosRecompra: number; premioPct: number };
}

export const PARAMS_INVESTIDOR_PADRAO: ParamsInvestidor = {
  modo: "complemento",
  mutuo: { taxaMensalPct: 1.8, prazoMeses: 36, carenciaMeses: 6 },
  resultado: { pctReceita: 15, tetoMultiplo: 1.6 },
  minoritario: { pct: 30, anosRecompra: 4, premioPct: 40 },
};

export function capitalNecessario(p: Proposta, modo: ModoCaptacao): number {
  return modo === "avista" ? p.preco + totalObras(p) + totalReserva(p) : p.sicoob.valor;
}

export interface ResultadoEstrutura {
  estrutura: Estrutura;
  capital: number;
  pagamentos: number[];
  totalPago: number;
  /** custo para o Marco além do capital recebido */
  custo: number;
  desembolsoMedio12: number;
  mesesDuracao: number;
  /** retorno anual do investidor */
  tirAnual: number | null;
  multiplo: number;
  participacaoMarco: string;
  capacidade: Capacidade;
}

const LIMITE_MESES = 120;

export function simularEstrutura(snap: Snapshot, cenarioId: string, params: ParamsInvestidor, estrutura: Estrutura, ocupacao?: number): ResultadoEstrutura {
  const p = snap.proposta;
  const capital = capitalNecessario(p, params.modo);
  const c = comOcupacao(cenarioBase(snap.arena, cenarioId), ocupacao);
  const r = calcular(snap.arena, c);
  let pagamentos: number[] = [];
  let participacaoMarco = "100% do negócio";

  if (estrutura === "mutuo") {
    const m = params.mutuo;
    pagamentos = cronogramaEmprestimo(capital, m.prazoMeses, m.taxaMensalPct, m.carenciaMeses, m.prazoMeses + m.carenciaMeses);
  } else if (estrutura === "resultado") {
    const teto = capital * params.resultado.tetoMultiplo;
    const mensal = Math.max(1, r.receitaMedia * (params.resultado.pctReceita / 100));
    let pago = 0;
    while (pago < teto - 0.5 && pagamentos.length < LIMITE_MESES) {
      const v = Math.min(mensal, teto - pago);
      pagamentos.push(v);
      pago += v;
    }
  } else {
    const mi = params.minoritario;
    const lucroArena = Math.max(0, r.lucroMensal - snap.arena.negociacao.aluguelMarcoHoje);
    const n = Math.max(1, Math.round(mi.anosRecompra * 12));
    pagamentos = Array.from({ length: n }, (_, k) => lucroArena * (mi.pct / 100) + (k === n - 1 ? capital * (1 + mi.premioPct / 100) : 0));
    participacaoMarco = `${100 - mi.pct}% da Arena até a recompra, depois 100%`;
  }

  const totalPago = soma(pagamentos);
  const tir = tirMensal([-capital, ...pagamentos]);
  // mesmo horizonte para todas as formas (no mínimo 5 anos), para comparar o caixa do Marco
  const H = Math.max(p.horizonteMeses, 60, pagamentos.length);
  const pag = Array.from({ length: H }, (_, k) => pagamentos[k] ?? 0);
  const cap = capacidade(snap, cenarioId, {
    ocupacao,
    proposta: { ...p, horizonteMeses: H },
    credito: { valor: capital, pagamentos: pag },
    semVendedor: params.modo === "avista",
  });
  return {
    estrutura,
    capital,
    pagamentos,
    totalPago,
    custo: totalPago - capital,
    desembolsoMedio12: media(pagamentos.slice(0, 12)),
    mesesDuracao: pagamentos.length,
    tirAnual: tir === null ? null : Math.pow(1 + tir, 12) - 1,
    multiplo: capital > 0 ? totalPago / capital : 0,
    participacaoMarco,
    capacidade: cap,
  };
}

export const ROTULO_ESTRUTURA: Record<Estrutura, { nome: string; resumo: string }> = {
  mutuo: {
    nome: "Empréstimo privado",
    resumo: "O investidor empresta com juros fixos e prazo combinado. Funciona como um banco, e o negócio continua 100% do Marco.",
  },
  resultado: {
    nome: "Participação no faturamento",
    resumo: "O investidor recebe um percentual do faturamento da Arena até atingir um teto combinado. Atingido o teto, o acordo termina.",
  },
  minoritario: {
    nome: "Sócio minoritário com recompra",
    resumo: "O investidor entra com uma parte da Arena e recebe a parte do lucro. O Marco recompra essa parte em prazo e valor já combinados.",
  },
};
