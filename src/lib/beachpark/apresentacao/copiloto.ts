// Copiloto das apresentações: responde às perguntas típicas de um analista de crédito ou
// de um investidor com os números atuais da tela. Sem serviço externo: nada sai do navegador.

import { meses as fmtMeses, moeda, pct } from "../model";
import { capacidade, capitalNecessario, ROTULO_ESTRUTURA, totalObras, totalReserva, type Capacidade, type CenarioApresentacao, type Estrutura, type ResultadoEstrutura, type ResumoEquipe } from "./financas";
import type { Snapshot, VersaoApresentacao } from "./types";

export interface EntradaCopiloto {
  versao: VersaoApresentacao;
  snap: Snapshot;
  resumo: ResumoEquipe & { alunosAtivos: number };
  cenario: CenarioApresentacao;
  cap: Record<CenarioApresentacao, Capacidade>;
  aluguel: number;
  estruturas: Record<Estrutura, ResultadoEstrutura>;
  estrutura: Estrutura;
  modo: "complemento" | "avista";
}

export interface RespostaCopiloto {
  texto: string;
  slide?: string;
}

export const SUGESTOES: Record<VersaoApresentacao, string[]> = {
  sicoob: [
    "Qual a capacidade de pagamento?",
    "E se a Arena for mal?",
    "Qual o histórico da Equipe?",
    "Para que serve o crédito?",
    "Por que a Arena está à venda?",
    "E se os juros subirem?",
    "Quanto sobra por mês?",
    "Quais as garantias?",
  ],
  investidores: [
    "Quanto é preciso?",
    "Qual o retorno do investidor?",
    "Qual estrutura custa menos?",
    "Quem controla o negócio?",
    "E se der errado?",
    "Qual o histórico da Equipe?",
  ],
};

const norm = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const NOME_CENARIO: Record<CenarioApresentacao, string> = { otimista: "otimista", realista: "realista", conservador: "conservador" };
const x = (v: number) => (Number.isFinite(v) ? `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}×` : "sem dívida");

export function responder(pergunta: string, e: EntradaCopiloto): RespostaCopiloto {
  const q = norm(pergunta);
  const tem = (...ks: string[]) => ks.some((k) => q.includes(k));
  const c = e.cap[e.cenario];
  const r = e.cap.realista;
  const cons = e.cap.conservador;
  const p = e.snap.proposta;
  const res = e.resumo;
  const equipeSem = (cap: Capacidade) => cap.equipe + e.aluguel;

  if (tem("historico", "equipe", "marco", "experiencia", "quem e", "comprova")) {
    return {
      texto: `A Equipe Marco Roza começou em ${res.inicio.slice(5, 7)}/${res.inicio.slice(0, 4)} e já recebeu ${moeda(res.receitaTotal)}, com ${moeda(res.saldoTotal)} de sobra depois das despesas (${pct(res.margem)} de margem). Recebe ${pct(res.recebimento, 1)} do que fatura e não teve nenhum mês no vermelho. Nos últimos 12 meses, a sobra média foi de ${moeda(res.media12.saldo)} por mês.`,
      slide: "quem",
    };
  }
  if (tem("capacidade", "consegue pagar", "paga as parcelas", "cobertura", "dscr")) {
    return {
      texto: `No cenário ${NOME_CENARIO[e.cenario]}, Equipe e Arena geram ${moeda(c.geracao)} por mês. As parcelas somam até ${moeda(c.servicoPico)} (Sicoob e vendedor). A geração cobre as parcelas ${x(c.dscr)} e sobram ${moeda(c.sobra)} por mês. Só a Equipe, sem o aluguel que deixa de pagar, cobre ${pct(Math.min(1, equipeSem(c) / c.servicoPico))} das parcelas.`,
      slide: "capacidade",
    };
  }
  if (tem("mal", "pior", "der errado", "prejuizo", "fraco", "conservador", "risco")) {
    const so = capacidade(e.snap, "conservador", { ocupacao: 0.3 });
    return {
      texto: `No cenário conservador, com a Arena em transição, a geração é de ${moeda(cons.geracao)} contra ${moeda(cons.servicoPico)} de parcelas: ${cons.sobra >= 0 ? `ainda sobram ${moeda(cons.sobra)} por mês` : `faltam ${moeda(-cons.sobra)} por mês, cobertos pela reserva`}. Mesmo com só 30% das quadras alugadas, ${so.caixaMinimo >= 0 ? "o caixa não fica negativo no período" : `o ponto mais baixo do caixa é ${moeda(so.caixaMinimo)}, no mês ${so.mesCaixaMinimo}`}. A Arena precisa gerar só ${moeda(r.arenaNecessaria)} por mês para a conta fechar.`,
      slide: "capacidade",
    };
  }
  if (tem("juros", "taxa", "subir")) {
    const mais = capacidade({ ...e.snap, proposta: { ...p, sicoob: { ...p.sicoob, taxaMensalPct: p.sicoob.taxaMensalPct + 1 } } }, e.cenario);
    return {
      texto: `Com a taxa do Sicoob em ${p.sicoob.taxaMensalPct.toLocaleString("pt-BR")}% ao mês, a parcela é de ${moeda(c.parcelaSicoob)}. Se a taxa subir 1 ponto, a parcela vai a ${moeda(mais.parcelaSicoob)} e a sobra mensal no cenário ${NOME_CENARIO[e.cenario]} fica em ${moeda(mais.sobra)}. Dá para testar no simulador.`,
      slide: "simulador",
    };
  }
  if (tem("serve", "uso", "destino", "para que", "compra o que", "dinheiro vai")) {
    return {
      texto: `O crédito de ${moeda(p.sicoob.valor)} vai para: ${p.usos.map((u) => `${u.nome.toLowerCase()} (${moeda(u.valor)})`).join(", ")}. O restante do preço, ${moeda(p.preco - p.entrada)}, é a proposta de parcelamento direto com o vendedor.`,
      slide: "plano",
    };
  }
  if (tem("venda", "vendendo", "vender", "dono", "por que")) {
    return {
      texto: "O investidor que montou a Arena quer sair. O espaço tem movimento, mas a gestão atual não transforma esse movimento em resultado. Foi ele quem procurou o Marco, que já dá aulas na Arena e conhece alunos, ligas e a operação por dentro.",
      slide: "arena",
    };
  }
  if (tem("garantia", "aval", "seguranca")) {
    return {
      texto: "A proposta coloca como base a geração da Equipe, comprovada em 3 anos de histórico. As garantias ficam para combinar com o Sicoob. Sugestões: centralizar no Sicoob os recebimentos da Equipe e da Arena (maquininhas e Pix), aval do Marco Roza e as benfeitorias e equipamentos da Arena.",
      slide: "pedido",
    };
  }
  if (tem("sobra", "sobrar", "lucro", "quanto fica")) {
    return {
      texto: `Depois de todas as parcelas, sobram por mês: ${moeda(e.cap.otimista.sobra)} no otimista, ${moeda(r.sobra)} no realista e ${moeda(cons.sobra)} no conservador.`,
      slide: "capacidade",
    };
  }
  if (tem("quanto e preciso", "quanto precisa", "capital", "valor necessario", "aporte")) {
    return {
      texto: `Com o parcelamento direto com o vendedor, são ${moeda(capitalNecessario(p, "complemento"))}: entrada, obras e reserva. Se a compra for à vista, são ${moeda(capitalNecessario(p, "avista"))}: preço de ${moeda(p.preco)}, obras de ${moeda(totalObras(p))} e reserva de ${moeda(totalReserva(p))}.`,
      slide: "quanto",
    };
  }
  if (tem("retorno", "rende", "rentabilidade", "ganha")) {
    const s = e.estruturas[e.estrutura];
    return {
      texto: `Na estrutura "${ROTULO_ESTRUTURA[e.estrutura].nome}", o investidor coloca ${moeda(s.capital)} e recebe ${moeda(s.totalPago)} em ${fmtMeses(s.mesesDuracao)}: ${s.multiplo.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} vezes o capital, ${s.tirAnual === null ? "sem retorno calculável" : `cerca de ${pct(s.tirAnual, 1)} ao ano`}.`,
      slide: "estruturas",
    };
  }
  if (tem("custa menos", "melhor", "estrutura", "qual escolher", "barato")) {
    const lista = (Object.keys(e.estruturas) as Estrutura[]).map((k) => e.estruturas[k]).sort((a, b) => a.custo - b.custo);
    return {
      texto: `Pelo custo total para o Marco, a ordem é: ${lista.map((s) => `${ROTULO_ESTRUTURA[s.estrutura].nome} (${moeda(s.custo)} além do capital)`).join(", ")}. A escolha também depende do fôlego no começo: a participação no faturamento acompanha o movimento da Arena e pesa menos em mês fraco.`,
      slide: "estruturas",
    };
  }
  if (tem("controla", "controle", "manda", "socio", "participacao")) {
    return {
      texto: "No empréstimo privado e na participação no faturamento, o negócio continua 100% do Marco. Só a opção de sócio minoritário cede uma parte da Arena, e mesmo assim com recompra garantida em prazo e valor combinados. A gestão fica com o Marco nas três.",
      slide: "estruturas",
    };
  }
  return {
    texto: `Resumo do cenário ${NOME_CENARIO[e.cenario]}: Equipe e Arena geram ${moeda(c.geracao)} por mês, as parcelas somam até ${moeda(c.servicoPico)} e sobram ${moeda(c.sobra)}. Pergunte sobre histórico, capacidade de pagamento, riscos, juros, uso do crédito ou garantias.`,
  };
}
