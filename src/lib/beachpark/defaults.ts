// Valores de partida do estudo, extraídos da planilha "EMR - Projeção de Faturamento.xlsx"
// feita pelo Marco Roza. Itens marcados como `sugerido` não estão na planilha: entraram
// na análise para deixar a conta completa e podem ser editados ou desligados no BI.

import type { BeachParkState, Celula, Cenario, ChecklistItem, Grade, TipoCelula } from "./types";

const HORAS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta"];
const QUADRAS = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6"];

// Valores por [hora][dia][quadra], exatamente como estão na grade semanal da planilha.
const VALORES_PLANILHA: number[][][] = [
  [[60, 0, 0, 0, 60, 0], [60, 0, 0, 0, 60, 0], [60, 0, 0, 0, 60, 0], [60, 0, 0, 0, 60, 0], [60, 0, 0, 0, 60, 0]],
  [[60, 0, 0, 0, 60, 0], [60, 0, 0, 0, 60, 0], [60, 0, 0, 0, 60, 0], [60, 0, 0, 0, 60, 0], [60, 0, 0, 0, 60, 0]],
  [[0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [500, 0, 0, 0, 60, 0]],
  [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]],
  [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]],
  [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]],
  [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]],
  [[0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0]],
  [[0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0]],
  [[0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0], [0, 0, 0, 0, 60, 0]],
  [[60, 60, 60, 60, 60, 0], [60, 60, 60, 60, 60, 0], [60, 60, 60, 60, 60, 0], [60, 60, 60, 60, 60, 0], [0, 0, 0, 0, 60, 0]],
  [[60, 560, 560, 560, 560, 0], [560, 560, 560, 560, 560, 0], [560, 560, 560, 560, 560, 0], [560, 560, 560, 560, 560, 0], [0, 0, 0, 0, 80, 0]],
  [[560, 0, 560, 0, 25, 0], [560, 0, 560, 0, 25, 0], [560, 0, 560, 0, 25, 0], [560, 0, 560, 0, 25, 0], [560, 0, 560, 0, 25, 0]],
  [[0, 0, 0, 0, 25, 0], [0, 0, 0, 0, 25, 0], [0, 0, 0, 0, 25, 0], [0, 0, 0, 0, 25, 0], [0, 0, 0, 0, 25, 0]],
  [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]],
  [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]],
];

/** Classifica cada célula conforme o desenho da planilha (células mescladas e rótulos). */
function classificar(h: number, d: number, q: number, v: number): TipoCelula {
  const hora = HORAS[h];
  // Q6 é a "Quadra Marco Roza" das 7h às 20h
  if (q === 5) return hora <= 20 ? "marco" : "vazio";
  // Bloco do Clube (Q2 a Q4, manhã de segunda a quinta; sexta 7h e 8h)
  if (q >= 1 && q <= 3 && v === 0) {
    if (d <= 3 && hora <= 13) return "clube";
    if (d === 4 && hora <= 8) return "clube";
  }
  // Bloco mesclado da sexta (Q1 a Q4, 9h às 18h) com R$ 500
  if (d === 4 && q <= 3 && hora >= 9 && hora <= 18) return "evento";
  // Ligas das 19h: Q1+Q2 e Q3+Q4, das 19h às 22h (células mescladas)
  if (hora >= 19 && q <= 3) {
    if (hora === 19 && (q === 0 || q === 2) && v === 560) return "liga";
    return "liga_ocupada";
  }
  if (hora === 18 && v === 560) return "confirmar";
  if (v === 25) return "dayuse";
  if (v > 0) return "locacao";
  return "vazio";
}

export function gradePlanilha(): Grade {
  const celulas: Celula[][][] = VALORES_PLANILHA.map((dias, h) =>
    dias.map((quadras, d) => quadras.map((v, q) => ({ v, t: classificar(h, d, q, v) }))),
  );
  return { horas: [...HORAS], dias: [...DIAS], quadras: [...QUADRAS], celulas };
}

export const CENARIOS_PADRAO: Cenario[] = [
  {
    id: "planilha",
    nome: "Planilha do Marco",
    descricao: "Exatamente como está na planilha: tudo cheio, sem impostos e só com as despesas listadas.",
    ocupacaoLocacao: 1,
    ocupacaoLigas: 1,
    ocupacaoDayUse: 1,
    ocupacaoFds: 1,
    ocupacaoPlacas: 1,
    clubePessoas: 50,
    barLucro: 5000,
    impostoPct: 0,
    taxaCartaoPct: 0,
    incluirSugeridos: false,
    corrigir18h: false,
    incluirProfessores: false,
    mesesFracos: 0,
    quedaMesesFracos: 0,
  },
  {
    id: "otimista",
    nome: "Otimista",
    descricao: "Arena quase cheia o ano todo, com custos completos e o erro da linha das 18h corrigido.",
    ocupacaoLocacao: 0.85,
    ocupacaoLigas: 0.95,
    ocupacaoDayUse: 0.85,
    ocupacaoFds: 0.9,
    ocupacaoPlacas: 0.9,
    clubePessoas: 50,
    barLucro: 5000,
    impostoPct: 6,
    taxaCartaoPct: 2,
    incluirSugeridos: true,
    corrigir18h: true,
    incluirProfessores: false,
    mesesFracos: 3,
    quedaMesesFracos: 0.25,
  },
  {
    id: "realista",
    nome: "Realista",
    descricao: "Ocupação de uma arena bem gerida, com inverno e férias mais fracos.",
    ocupacaoLocacao: 0.65,
    ocupacaoLigas: 0.85,
    ocupacaoDayUse: 0.7,
    ocupacaoFds: 0.75,
    ocupacaoPlacas: 0.7,
    clubePessoas: 40,
    barLucro: 3500,
    impostoPct: 8,
    taxaCartaoPct: 2,
    incluirSugeridos: true,
    corrigir18h: true,
    incluirProfessores: false,
    mesesFracos: 3,
    quedaMesesFracos: 0.35,
  },
  {
    id: "conservador",
    nome: "Conservador",
    descricao: "Primeiro ano de transição: reforma, clientes migrando e bar ainda se ajustando.",
    ocupacaoLocacao: 0.45,
    ocupacaoLigas: 0.7,
    ocupacaoDayUse: 0.5,
    ocupacaoFds: 0.55,
    ocupacaoPlacas: 0.5,
    clubePessoas: 30,
    barLucro: 2000,
    impostoPct: 10,
    taxaCartaoPct: 2.5,
    incluirSugeridos: true,
    corrigir18h: true,
    incluirProfessores: false,
    mesesFracos: 4,
    quedaMesesFracos: 0.45,
  },
];

const CHECKLIST: Omit<ChecklistItem, "status" | "nota">[] = [
  { id: "imovel-contrato", grupo: "Imóvel", texto: "Contrato de locação do terreno: prazo restante, valor, índice de reajuste e cláusula de cessão para o novo dono", critico: true },
  { id: "imovel-proprietario", grupo: "Imóvel", texto: "Proprietário do terreno concorda por escrito com a transferência e com um prazo longo (mínimo 5 anos)", critico: true },
  { id: "imovel-benfeitorias", grupo: "Imóvel", texto: "Quem fica com as benfeitorias (quadras, iluminação, bar) se o contrato do terreno acabar" },
  { id: "empresa-cnpj", grupo: "Empresa", texto: "Compra do CNPJ ou só dos ativos? Definir com o contador antes de fechar valor", critico: true },
  { id: "empresa-certidoes", grupo: "Empresa", texto: "Certidões negativas: Receita, INSS, FGTS, trabalhista, municipal e estadual" },
  { id: "empresa-passivos", grupo: "Empresa", texto: "Dívidas, processos e passivos trabalhistas de funcionários atuais" },
  { id: "operacao-faturamento", grupo: "Operação", texto: "Faturamento real dos últimos 12 meses (extratos, maquininhas e Pix), mês a mês", critico: true },
  { id: "operacao-bar", grupo: "Operação", texto: "Números reais do bar: vendas, custo das mercadorias, estoque e funcionários", critico: true },
  { id: "operacao-placas", grupo: "Operação", texto: "Contratos de placas publicitárias vigentes: quem paga, quanto e até quando" },
  { id: "operacao-clientes", grupo: "Operação", texto: "Lista de mensalistas, professores e ligas que alugam hoje, e quais continuam com o novo dono" },
  { id: "ativos-inventario", grupo: "Ativos", texto: "Inventário com estado de conservação: quadras, redes, iluminação, bar, cozinha, móveis e equipamentos" },
  { id: "ativos-iluminacao", grupo: "Ativos", texto: "Laudo da parte elétrica e da iluminação das quadras (custo de troca para LED, se necessário)" },
  { id: "estrutura-drenagem", grupo: "Estrutura", texto: "Laudo da drenagem e 2 a 3 orçamentos da reforma da areia", critico: true },
  { id: "estrutura-alvara", grupo: "Estrutura", texto: "Alvará de funcionamento, AVCB dos bombeiros e licença sanitária do bar" },
  { id: "negocio-transicao", grupo: "Negócio", texto: "Período de transição com o administrador atual e passagem de contatos e fornecedores" },
  { id: "negocio-naoconcorrencia", grupo: "Negócio", texto: "Cláusula de não concorrência do vendedor na região por alguns anos" },
  { id: "negocio-marca", grupo: "Negócio", texto: "Uso da marca Beach Park, redes sociais e domínio passam para o comprador" },
];

export function estadoInicial(): BeachParkState {
  return {
    versao: 1,
    premissas: {
      semanasMes: 4,
      precoHoraDia: 50,
      precoHora18: 60,
      precoHoraNoite: 80,
      inscricaoLiga: 35,
      inscritosLiga: 16,
      dayUse: 25,
    },
    grade: gradePlanilha(),
    clube: { pessoas: 50, mensalidade: 180 },
    fds: [
      { id: "liga-sab", nome: "Ligas de sábado", vezesMes: 4, pessoas: 16, preco: 35, ativo: true },
      { id: "dayuse-sab", nome: "Day use de sábado", vezesMes: 4, pessoas: 20, preco: 25, ativo: true },
      { id: "dayuse-dom", nome: "Day use de domingo", vezesMes: 4, pessoas: 20, preco: 25, ativo: true },
      {
        id: "torneio",
        nome: "Torneio mensal",
        vezesMes: 1,
        pessoas: 100,
        preco: 80,
        ativo: false,
        nota: "Na planilha, o total de R$ 111.200 usa o fim de semana sem torneio. Com torneio, o fim de semana sobe de R$ 6.240 para R$ 12.680.",
      },
    ],
    placas: [
      { id: "espacos", nome: "Espaços publicitários (10 × R$ 500)", valor: 5000, ativo: true },
      { id: "painel-grande", nome: "Painel grande", valor: 1000, ativo: true },
      { id: "nome-quadras", nome: "Nome das quadras (4 × R$ 150)", valor: 600, ativo: true },
      { id: "paineis-quadras", nome: "Painéis das quadras 1, 2 e 5 (2 × R$ 600)", valor: 1200, ativo: true },
    ],
    professores: {
      valorMensal: 74940,
      nota: "Bloco \"Faturamento Mensal com 2 outros professores\" da planilha. Não entra no total do Marco. Falta definir se soma ou substitui as locações.",
    },
    custos: [
      { id: "aluguel", nome: "Aluguel do terreno", valor: 7500, ativo: true },
      { id: "limpeza", nome: "Limpeza", valor: 2000, ativo: true },
      { id: "material", nome: "Material de limpeza", valor: 1000, ativo: true },
      { id: "quadras", nome: "Cuidar das quadras", valor: 2000, ativo: true },
      { id: "utilidades", nome: "Luz, água e internet", valor: 2500, ativo: true },
      { id: "caixa", nome: "Caixa", valor: 5000, ativo: true },
      { id: "equipe", nome: "Equipe operacional (recepção e manutenção, com encargos)", valor: 6000, ativo: true, sugerido: true },
      { id: "contabilidade", nome: "Contabilidade e sistemas", valor: 800, ativo: true, sugerido: true },
      { id: "manutencao", nome: "Manutenção e reposição (redes, bolas, areia)", valor: 1500, ativo: true, sugerido: true },
      { id: "marketing", nome: "Marketing e eventos", valor: 1000, ativo: true, sugerido: true },
      { id: "seguro", nome: "Seguro e licenças", valor: 400, ativo: true, sugerido: true },
      { id: "reinvestimento", nome: "Reserva de reinvestimento", valor: 1000, ativo: true, sugerido: true },
    ],
    cenarios: CENARIOS_PADRAO.map((c) => ({ ...c })),
    cenarioAtivo: "realista",
    negociacao: {
      precoPedido: 650000,
      propostaValor: 650000,
      entrada: 150000,
      parcelas: 36,
      jurosMensalPct: 0,
      carenciaMeses: 3,
      capitalGiro: 20000,
      taxaDescontoPct: 1,
      horizonteMeses: 60,
      multiploValuation: 2.5,
      paybackAlvoMeses: 36,
      aluguelMarcoHoje: 0,
      reformaAbatidaDoPreco: false,
    },
    reforma: {
      itens: [
        { id: "drenagem", nome: "Drenagem e troca da areia (estimativa do Marco)", valor: 80000, ativo: true },
        { id: "contingencia", nome: "Contingência de obra (10%)", valor: 8000, ativo: true, sugerido: true },
      ],
      diasParados: 30,
      inicioPrevisto: "",
      notas: "",
    },
    checklist: CHECKLIST.map((c) => ({ ...c, status: "pendente", nota: "" })),
    notasOrientacoes: {},
  };
}

export const ROTULO_TIPO: Record<TipoCelula, string> = {
  vazio: "Livre",
  locacao: "Locação",
  liga: "Liga",
  liga_ocupada: "Ocupada pela liga",
  dayuse: "Day use",
  clube: "Clube",
  evento: "Evento / grupo",
  marco: "Quadra Marco Roza",
  confirmar: "18h: erro da planilha",
};
