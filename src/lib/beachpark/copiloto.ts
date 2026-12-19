// Copiloto do Estudo Beach Park: responde com os números atuais do BI, sem chamar serviço externo.

import { calcular, contaPassoAPasso, fluxoCaixa, meses, mesRetorno, moeda, ocupacaoEquilibrio, pct, exposicaoMaxima } from "./model";
import { parecerViabilidade } from "./orientacoes";
import type { BeachParkState } from "./types";

export interface RespostaCopiloto {
  texto: string;
  capitulo?: string;
}

export const SUGESTOES = [
  "A compra é viável?",
  "Quanto oferecer ao Antônio?",
  "Em quanto tempo se paga?",
  "A parcela cabe no lucro?",
  "Qual a ocupação para empatar?",
  "O que é a linha das 18h?",
  "Quanto preciso ter em caixa?",
  "O que falta checar?",
];

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export function responder(pergunta: string, s: BeachParkState): RespostaCopiloto {
  const q = normalizar(pergunta);
  const ativo = s.cenarios.find((c) => c.id === s.cenarioAtivo) ?? s.cenarios[0];
  const r = calcular(s, ativo);
  const p = parecerViabilidade(s);
  const tem = (...ks: string[]) => ks.some((k) => q.includes(k));

  if (tem("viavel", "viabilidade", "vale a pena", "compensa", "devo comprar", "parecer")) {
    return { texto: `${p.titulo}. ${p.resumo}`, capitulo: "orientacoes" };
  }
  if (tem("oferecer", "oferta", "contraproposta", "preco", "valor justo", "quanto vale", "pagar")) {
    return {
      texto: `Pelos números do cenário realista, a Arena vale cerca de ${moeda(calcular(s, s.cenarios.find((c) => c.id === "realista")!).valorJusto)}. O teto para retorno em ${s.negociacao.paybackAlvoMeses} meses é ${moeda(p.precoTeto)}. Minha sugestão: abrir perto de ${moeda(Math.round((p.precoRecomendado * 0.9) / 5000) * 5000)} e não passar de ${moeda(Math.round(p.precoRecomendado / 5000) * 5000)}, com a reforma abatida do preço.`,
      capitulo: "negociacao",
    };
  }
  if (tem("payback", "se paga", "retorno", "quanto tempo")) {
    const f = fluxoCaixa(s, ativo);
    const m = mesRetorno(f);
    return {
      texto: `No cenário ${ativo.nome}, o investimento de ${moeda(r.investimentoTotal)} se paga em ${meses(r.paybackMeses)} pelo lucro de ${moeda(r.lucroMensal)} por mês. Considerando a entrada e as parcelas, o caixa do Marco ${m ? `volta ao positivo no mês ${m}` : `não volta ao positivo em ${s.negociacao.horizonteMeses} meses`}.`,
      capitulo: "cenarios",
    };
  }
  if (tem("parcela", "cabe", "financiamento", "entrada")) {
    return {
      texto: `A parcela é de ${moeda(r.parcela)} (${s.negociacao.parcelas} vezes, ${s.negociacao.jurosMensalPct}% ao mês). No cenário ${ativo.nome}, o lucro é ${moeda(r.lucroMensal)}: ${r.folgaAposParcela >= 0 ? `sobram ${moeda(r.folgaAposParcela)} por mês` : `faltam ${moeda(-r.folgaAposParcela)} por mês`}.`,
      capitulo: "negociacao",
    };
  }
  if (tem("ocupacao", "empatar", "equilibrio", "zero")) {
    const k0 = ocupacaoEquilibrio(s, ativo, 0);
    const kp = ocupacaoEquilibrio(s, ativo, r.parcela);
    return {
      texto: `Com os custos do cenário ${ativo.nome}, a Arena empata com ${pct(k0)} de ocupação nos horários marcados da grade. Para também pagar a parcela de ${moeda(r.parcela)}, precisa de ${pct(kp)}.`,
      capitulo: "cenarios",
    };
  }
  if (tem("18h", "18 h", "560", "dezoito")) {
    const n = s.grade.celulas.flat(2).filter((c) => c.t === "confirmar").length;
    return {
      texto: `Às 18h, ${n} quadras estão com R$ 560 cada na planilha, o que dá ${moeda(n * 560)} por semana. A premissa da hora às 18h é R$ 60. As 10 ligas da planilha estão às 19h. Vale confirmar com o Marco: se for R$ 60, a receita cai cerca de ${moeda(n * 500 * s.premissas.semanasMes)} por mês.`,
      capitulo: "receitas",
    };
  }
  if (tem("caixa", "dinheiro", "preciso ter", "bolso", "exposicao")) {
    const f = fluxoCaixa(s, ativo);
    return {
      texto: `No cenário ${ativo.nome}, o ponto mais baixo do caixa é ${moeda(exposicaoMaxima(f))}. É quanto o Marco precisa ter disponível, somando entrada, reforma, capital de giro e eventuais meses em que o lucro não cobre a parcela.`,
      capitulo: "negociacao",
    };
  }
  if (tem("checar", "checklist", "falta", "documento", "due")) {
    const pend = s.checklist.filter((c) => c.status !== "ok");
    const crit = pend.filter((c) => c.critico);
    return {
      texto: `Faltam ${pend.length} itens, ${crit.length} críticos. Os críticos: ${crit.map((c) => c.texto.split(":")[0]).join("; ")}.`,
      capitulo: "checklist",
    };
  }
  if (tem("bar")) {
    return {
      texto: `O bar entra como lucro estimado: ${moeda(ativo.barLucro)} por mês no cenário ${ativo.nome}. Não temos os números reais. Peça ao Antônio vendas, custo das mercadorias e funcionários do bar dos últimos 12 meses.`,
      capitulo: "receitas",
    };
  }
  if (tem("reforma", "areia", "drenagem")) {
    return {
      texto: `A reforma soma ${moeda(r.reformaTotal)} com ${s.reforma.diasParados} dias de quadras paradas. A drenagem ruim é um problema atual da Arena: é argumento para abater o valor do preço.`,
      capitulo: "reforma",
    };
  }
  if (tem("planilha", "diferenca", "por que", "porque", "conta")) {
    const c = contaPassoAPasso(s, s.cenarios.find((x) => x.id === "realista")!);
    return {
      texto: `A planilha chega a ${moeda(c.inicio)} por mês. Até o realista: ${c.degraus.map((d) => `${d.rotulo} ${moeda(d.delta)}`).join(", ")}. Resultado: ${moeda(c.fim)} por mês.`,
      capitulo: "conta",
    };
  }
  if (tem("terreno", "imovel", "aluguel")) {
    return {
      texto: "A planilha tem aluguel de R$ 7.500: o terreno não está na venda. Antes de qualquer sinal, é preciso ver o contrato, o prazo restante e a concordância do proprietário com a transferência.",
      capitulo: "checklist",
    };
  }
  return {
    texto: `No cenário ${ativo.nome}: receita média de ${moeda(r.receitaMedia)}, custos de ${moeda(r.custosTotais)} e lucro de ${moeda(r.lucroMensal)} por mês. Pergunte sobre viabilidade, preço, parcela, ocupação, caixa, reforma, bar ou o checklist.`,
  };
}
