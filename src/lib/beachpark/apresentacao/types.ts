// Tipos das apresentações da Arena Beach Park (Sicoob e investidores).
// O retrato (Snapshot) é o que sai do sistema: só números agregados, sem nomes de alunos
// nem anotações internas do estudo.

import type { BeachParkState } from "../types";

export type VersaoApresentacao = "sicoob" | "investidores";

export interface MesEquipe {
  /** AAAA-MM */
  mes: string;
  /** receitas pagas no mês (vencimento no mês) */
  receita: number;
  /** despesas pagas no mês */
  despesa: number;
  /** receitas faturadas no mês (pagas, geradas e em atraso) */
  previsto: number;
}

export type TipoUso = "entrada" | "obra" | "reserva";

export interface UsoCredito {
  id: string;
  nome: string;
  valor: number;
  tipo: TipoUso;
}

/** Receita de um mês cheio (100%), como o Marco projetou para a apresentação. */
export interface ProjecaoReceita {
  locacoes: number;
  ligas: number;
  /** day use e torneio mensal de sábado e domingo */
  fimDeSemana: number;
  clube: number;
  placas: number;
  /** lucro do bar */
  bar: number;
}

export interface Proposta {
  /** versão das condições de partida; uma proposta publicada com revisão antiga é trocada pela nova */
  revisao?: number;
  /** preço pedido pelo vendedor */
  preco: number;
  /** entrada paga ao vendedor */
  entrada: number;
  parcelasVendedor: number;
  jurosVendedorPct: number;
  carenciaVendedorMeses: number;
  sicoob: {
    valor: number;
    prazoMeses: number;
    taxaMensalPct: number;
    /** meses pagando só juros antes das parcelas */
    carenciaMeses: number;
  };
  usos: UsoCredito[];
  /** saldo mensal projetado da Equipe Marco Roza (padrão: média dos últimos 12 meses fechados) */
  equipeMensal: number;
  horizonteMeses: number;
  /** projeção do Marco usada no lugar das receitas da grade do estudo */
  projecao?: ProjecaoReceita;
}

export interface Snapshot {
  versao: VersaoApresentacao;
  geradoEm: string;
  equipe: {
    meses: MesEquipe[];
    alunosAtivos: number;
  };
  /** estado do estudo sem checklist, anotações e notas internas */
  arena: BeachParkState;
  proposta: Proposta;
}

/** O que a função beachpark_abrir_apresentacao devolve para um link válido. */
export interface AberturaLink {
  versao: VersaoApresentacao;
  destinatario: string;
  expira_em: string;
  publicado_em: string;
  dados: Snapshot;
}

export interface LinkApresentacao {
  id: string;
  token: string;
  versao: VersaoApresentacao;
  destinatario: string;
  observacao: string | null;
  expira_em: string;
  revogado: boolean;
  criado_por: string | null;
  created_at: string;
}

export interface AcessoLink {
  id: string;
  link_id: string;
  aberto_em: string;
  agente: string | null;
}
