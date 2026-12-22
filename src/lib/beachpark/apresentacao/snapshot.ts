// Monta o retrato publicado das apresentações a partir dos dados do sistema.
// Só sai daqui o que é agregado: receita e despesa por mês, contagem de alunos ativos e
// o estado do estudo sem checklist, anotações e notas internas.

import type { BeachParkState } from "../types";
import { resumoEquipe } from "./financas";
import type { MesEquipe, Proposta, Snapshot, VersaoApresentacao } from "./types";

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
 */
export const PROPOSTA_REVISAO = 2;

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
  return {
    versao: args.versao,
    geradoEm,
    equipe: { meses: resumo.meses, alunosAtivos: args.alunosAtivos },
    arena: sanitizarEstado(args.estado),
    proposta: args.proposta ?? propostaPadrao(resumo.media12.saldo),
  };
}
