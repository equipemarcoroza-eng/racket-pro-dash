// Tipos do Estudo de Aquisição da Arena Beach Park (Maringá - PR)

export type TipoCelula =
  | "vazio"
  | "locacao"
  | "liga"
  | "liga_ocupada"
  | "dayuse"
  | "clube"
  | "evento"
  | "marco"
  | "confirmar";

export interface Celula {
  v: number;
  t: TipoCelula;
}

export interface Grade {
  horas: number[];
  dias: string[];
  quadras: string[];
  /** celulas[hora][dia][quadra] */
  celulas: Celula[][][];
}

export interface ItemValor {
  id: string;
  nome: string;
  valor: number;
  ativo: boolean;
  /** true quando o item não está na planilha do Marco e foi sugerido na análise */
  sugerido?: boolean;
  nota?: string;
}

export interface ItemFds {
  id: string;
  nome: string;
  vezesMes: number;
  pessoas: number;
  preco: number;
  ativo: boolean;
  nota?: string;
}

export interface Cenario {
  id: string;
  nome: string;
  descricao: string;
  /** ocupações em fração (0 a 1.5) */
  ocupacaoLocacao: number;
  ocupacaoLigas: number;
  ocupacaoDayUse: number;
  ocupacaoFds: number;
  ocupacaoPlacas: number;
  clubePessoas: number;
  barLucro: number;
  impostoPct: number;
  taxaCartaoPct: number;
  incluirSugeridos: boolean;
  corrigir18h: boolean;
  incluirProfessores: boolean;
  mesesFracos: number;
  /** queda de receita nos meses fracos, em fração */
  quedaMesesFracos: number;
}

export interface Negociacao {
  precoPedido: number;
  propostaValor: number;
  entrada: number;
  parcelas: number;
  jurosMensalPct: number;
  carenciaMeses: number;
  capitalGiro: number;
  taxaDescontoPct: number;
  horizonteMeses: number;
  multiploValuation: number;
  paybackAlvoMeses: number;
  aluguelMarcoHoje: number;
  /** a reforma é paga pelo vendedor (abatida do preço)? */
  reformaAbatidaDoPreco: boolean;
}

export interface Reforma {
  itens: ItemValor[];
  diasParados: number;
  inicioPrevisto: string;
  notas: string;
}

export type StatusChecklist = "pendente" | "andamento" | "ok" | "risco";

export interface ChecklistItem {
  id: string;
  grupo: string;
  texto: string;
  status: StatusChecklist;
  nota: string;
  critico?: boolean;
}

export interface Premissas {
  semanasMes: number;
  precoHoraDia: number;
  precoHora18: number;
  precoHoraNoite: number;
  inscricaoLiga: number;
  inscritosLiga: number;
  dayUse: number;
}

export interface BeachParkState {
  versao: 1;
  premissas: Premissas;
  grade: Grade;
  clube: { pessoas: number; mensalidade: number };
  fds: ItemFds[];
  placas: ItemValor[];
  professores: { valorMensal: number; nota: string };
  custos: ItemValor[];
  cenarios: Cenario[];
  cenarioAtivo: string;
  negociacao: Negociacao;
  reforma: Reforma;
  checklist: ChecklistItem[];
  notasOrientacoes: Record<string, string>;
}

export interface Registro {
  id: string;
  tipo: "nota" | "reuniao" | "decisao" | "pendencia" | "alteracao";
  texto: string;
  autor_nome: string | null;
  autor_email: string | null;
  created_at: string;
}
