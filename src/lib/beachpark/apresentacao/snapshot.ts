// Monta o retrato publicado das apresentações a partir dos dados do sistema.
// Só sai daqui o que é agregado: receita e despesa por mês, contagem de alunos ativos e
// o estado do estudo sem checklist, anotações e notas internas.

import type { BeachParkState } from "../types";
import { resumoEquipe } from "./financas";
import type { MesEquipe, ProjecaoReceita, Proposta, Snapshot, VersaoApresentacao } from "./types";

export interface LinhaReceita {
  vencimento: string;
  status: string;
  valor: number;
}

export interface LinhaPagamento {
  vencimento: string;
  status: string;
  valor: number;
}

/** Aceita AAAA-MM-DD (banco) e DD/MM/AAAA (app); devolve AAAA-MM. */
export function mesDe(data: string): string | null {
  if (!data) return null;
  if (data.includes("/")) {
    const [, m, a] = data.split("/");
    return a && m ? `${a.slice(0, 4)}-${m.padStart(2, "0")}` : null;
  }
  return /^\d{4}-\d{2}/.test(data) ? data.slice(0, 7) : null;
}

/**
 * Receita e despesa por mês, com a mesma regra do Fluxo de Caixa do sistema:
 * receita = mensalidades pagas pelo mês de vencimento; previsto = pagas + geradas + em atraso;
 * despesa = pagamentos agendados já pagos, pelo mês de vencimento.
 */
export function agregarEquipe(receitas: LinhaReceita[], pagamentos: LinhaPagamento[]): MesEquipe[] {
  const mapa = new Map<string, MesEquipe>();
  const pegar = (mes: string) => {
    let m = mapa.get(mes);
    if (!m) {
      m = { mes, receita: 0, despesa: 0, previsto: 0 };
      mapa.set(mes, m);
    }
    return m;
  };
  receitas.forEach((r) => {
    const mes = mesDe(r.vencimento);
    if (!mes) return;
    const v = Number(r.valor) || 0;
    const m = pegar(mes);
    if (r.status === "Pago") m.receita += v;
    if (r.status === "Pago" || r.status === "Gerada" || r.status === "Em atraso") m.previsto += v;
  });
  pagamentos.forEach((p) => {
    const mes = mesDe(p.vencimento);
    if (!mes || p.status !== "Pago") return;
    pegar(mes).despesa += Number(p.valor) || 0;
  });
  return [...mapa.values()]
    .map((m) => ({ ...m, receita: Math.round(m.receita * 100) / 100, despesa: Math.round(m.despesa * 100) / 100, previsto: Math.round(m.previsto * 100) / 100 }))
    .sort((a, b) => a.mes.localeCompare(b.mes));
}

/** Tira do estado do estudo tudo o que é interno: checklist, anotações e notas. */
export function sanitizarEstado(s: BeachParkState): BeachParkState {
  return {
    ...s,
    checklist: [],
    notasOrientacoes: {},
    professores: { valorMensal: s.professores.valorMensal, nota: "" },
    fds: s.fds.map((f) => ({ ...f, nota: undefined })),
    placas: s.placas.map((p) => ({ ...p, nota: undefined })),
    custos: s.custos.map((c) => ({ ...c, nota: undefined })),
    reforma: { ...s.reforma, notas: "", inicioPrevisto: "", itens: s.reforma.itens.map((i) => ({ ...i, nota: undefined })) },
  };
}

/**
 * Proposta de partida: a estrutura do arquivo "Projeto Beach Park ... Sicoob" do Marco.
 * Sicoob: R$ 300 mil para entrada, dreno, cobertura e reserva, em 36 meses com 6 de carência.
 * Vendedor: saldo em 36 parcelas com juros de 1% ao mês. A taxa do Sicoob é estimativa até a proposta do banco.
 * Revisão 2 (22/12/2026): prazo, carência e juros do vendedor confirmados pelo Marco.
 * Revisão 3 (22/12/2026): receitas da Arena pela projeção que o Marco passou para a apresentação.
 */
export const PROPOSTA_REVISAO = 3;

/** Projeção do Marco para um mês cheio (mensagem de 22/12/2026). */
export const PROJECAO_MARCO: ProjecaoReceita = {
  locacoes: 39600,
  ligas: 22400,
  fimDeSemana: 12400,
  clube: 7500,
  placas: 8400,
  bar: 8000,
};

const somar = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/**
 * Ajusta o estudo para que o cenário "Planilha do Marco" (tudo cheio) dê exatamente a projeção
 * do Marco em cada fonte. Os cenários continuam aplicando os próprios descontos (ocupação,
 * meses fracos, impostos, custos) sobre esses valores, na mesma proporção do estudo.
 * - Locações (inclui eventos e a linha das 18h, que hoje tem preço real de quadra) e ligas:
 *   as células da grade são escaladas. O day use da grade sai: o do Marco está no fim de semana.
 * - Fim de semana e placas: os valores dos itens ativos são escalados.
 * - Clube: mensalidade = projeção ÷ pessoas do cenário cheio.
 * - Bar: o lucro de cada cenário é escalado pela razão projeção ÷ lucro do cenário cheio.
 */
export function aplicarProjecao(s: BeachParkState, proj: ProjecaoReceita): BeachParkState {
  const sem = s.premissas.semanasMes || 4;
  let loc = 0;
  let liga = 0;
  s.grade.celulas.forEach((d) =>
    d.forEach((qs) =>
      qs.forEach((c) => {
        const v = Number(c.v) || 0;
        if (c.t === "locacao" || c.t === "evento" || c.t === "confirmar") loc += v;
        if (c.t === "liga") liga += v;
      }),
    ),
  );
  const fator = (alvo: number, atual: number) => (atual > 0 ? alvo / atual : 0);
  const kLoc = fator(proj.locacoes, loc * sem);
  const kLiga = fator(proj.ligas, liga * sem);
  const celulas = s.grade.celulas.map((d) =>
    d.map((qs) =>
      qs.map((c) => {
        const v = Number(c.v) || 0;
        if (c.t === "locacao" || c.t === "evento" || c.t === "confirmar") return { v: v * kLoc, t: c.t === "confirmar" ? ("locacao" as const) : c.t };
        if (c.t === "liga") return { ...c, v: v * kLiga };
        if (c.t === "dayuse") return { ...c, v: 0 };
        return c;
      }),
    ),
  );
  const fdsAtual = somar(s.fds.filter((f) => f.ativo).map((f) => f.vezesMes * f.pessoas * f.preco));
  const kFds = fator(proj.fimDeSemana, fdsAtual);
  const placasAtual = somar(s.placas.filter((p) => p.ativo).map((p) => p.valor));
  const kPlacas = fator(proj.placas, placasAtual);
  const cheio = s.cenarios.find((c) => c.id === "planilha");
  const pessoasClube = cheio?.clubePessoas || s.clube.pessoas || 50;
  const barCheio = cheio?.barLucro ?? 0;
  return {
    ...s,
    grade: { ...s.grade, celulas },
    fds: s.fds.map((f) => (f.ativo ? { ...f, preco: f.preco * kFds } : f)),
    placas: s.placas.map((p) => (p.ativo ? { ...p, valor: p.valor * kPlacas } : p)),
    clube: { ...s.clube, mensalidade: proj.clube / pessoasClube },
    cenarios: s.cenarios.map((c) => ({
      ...c,
      // a linha das 18h passou a ter preço real de quadra: não há mais erro a corrigir
      corrigir18h: false,
      barLucro: barCheio > 0 ? c.barLucro * (proj.bar / barCheio) : c.id === "planilha" ? proj.bar : c.barLucro,
    })),
  };
}

/** O estudo como entra na apresentação: sem dados internos e com a projeção do Marco. */
export function arenaDaApresentacao(estado: BeachParkState, projecao?: ProjecaoReceita): BeachParkState {
  return aplicarProjecao(sanitizarEstado(estado), projecao ?? PROJECAO_MARCO);
}

export function propostaPadrao(equipeMensal: number): Proposta {
  return {
    revisao: PROPOSTA_REVISAO,
    preco: 618000,
    entrada: 120000,
    parcelasVendedor: 36,
    jurosVendedorPct: 1,
    carenciaVendedorMeses: 0,
    sicoob: { valor: 300000, prazoMeses: 36, taxaMensalPct: 1.5, carenciaMeses: 6 },
    usos: [
      { id: "entrada", nome: "Entrada ao vendedor", valor: 120000, tipo: "entrada" },
      { id: "dreno", nome: "Drenagem das 6 quadras", valor: 75000, tipo: "obra" },
      { id: "cobertura", nome: "Cobertura de 1 quadra", valor: 75000, tipo: "obra" },
      { id: "reserva", nome: "Reserva de capital de giro", valor: 30000, tipo: "reserva" },
    ],
    equipeMensal: Math.round(equipeMensal / 100) * 100,
    horizonteMeses: 48,
    projecao: { ...PROJECAO_MARCO },
  };
}

export function montarSnapshot(args: {
  versao: VersaoApresentacao;
  estado: BeachParkState;
  meses: MesEquipe[];
  alunosAtivos: number;
  proposta?: Proposta;
  agora?: Date;
}): Snapshot {
  const geradoEm = (args.agora ?? new Date()).toISOString();
  const resumo = resumoEquipe(args.meses, geradoEm);
  const proposta = args.proposta ?? propostaPadrao(resumo.media12.saldo);
  return {
    versao: args.versao,
    geradoEm,
    equipe: { meses: resumo.meses, alunosAtivos: args.alunosAtivos },
    arena: arenaDaApresentacao(args.estado, proposta.projecao),
    proposta,
  };
}
