// Orientações Executivas e parecer de viabilidade, gerados a partir dos números do estudo.
// Tudo aqui se recalcula quando alguém muda um valor no BI.

import { calcular, contaPassoAPasso, linhas18h, receitaGrade, exposicaoMaxima, fluxoCaixa, fluxoProjeto, meses, mesRetorno, moeda, pct, tirMensal, vpl } from "./model";
import type { BeachParkState, Cenario } from "./types";

export type Nivel = "critico" | "atencao" | "ok";

export interface Orientacao {
  id: string;
  titulo: string;
  nivel: Nivel;
  diretriz: string;
  diagnostico: string;
  acao: string;
  metricas: { rotulo: string; valor: string }[];
  impacto: string;
}

export interface Parecer {
  veredito: "viavel" | "condicional" | "inviavel";
  titulo: string;
  resumo: string;
  passos: { titulo: string; texto: string }[];
  precoRecomendado: number;
  /** valor sugerido para abrir a negociação */
  abertura: number;
  /** até onde subir */
  limite: number;
  precoTeto: number;
}

const cen = (s: BeachParkState, id: string): Cenario => s.cenarios.find((c) => c.id === id) ?? s.cenarios[0];

export function parecerViabilidade(s: BeachParkState): Parecer {
  const planilha = calcular(s, cen(s, "planilha"));
  const realista = calcular(s, cen(s, "realista"));
  const conservador = calcular(s, cen(s, "conservador"));
  const otimista = calcular(s, cen(s, "otimista"));
  const conta = contaPassoAPasso(s, cen(s, "realista"));
  const n = s.negociacao;
  const fluxoReal = fluxoCaixa(s, cen(s, "realista"));
  const retornoReal = mesRetorno(fluxoReal);
  const tir = tirMensal(fluxoProjeto(s, cen(s, "realista")));

  // Preço recomendado: o menor entre o valor por múltiplo e o teto pelo payback alvo, no cenário realista.
  const precoTeto = Math.max(0, realista.precoMaxPayback);
  // Nunca recomendar acima do que o Antônio pediu.
  const precoRecomendado = Math.max(0, Math.min(realista.valorJusto, precoTeto, n.precoPedido));
  const arred = (v: number) => Math.round(v / 5000) * 5000;
  const ref = realista.reformaTotal;
  // Se os números cobrem o pedido, a margem de negociação é a reforma (problema que já existe hoje).
  const abertura = precoRecomendado >= n.precoPedido ? arred(Math.max(0, n.precoPedido - ref)) : arred(precoRecomendado * 0.9);
  const limite = arred(precoRecomendado);

  let veredito: Parecer["veredito"];
  if (realista.lucroMensal > 0 && realista.paybackMeses <= n.paybackAlvoMeses && realista.folgaAposParcela >= 0) veredito = "viavel";
  else if (realista.lucroMensal > 0 && realista.paybackMeses <= 72) veredito = "condicional";
  else veredito = "inviavel";

  const titulo =
    veredito === "viavel"
      ? "Compra viável nas condições atuais"
      : veredito === "condicional"
        ? `Viável só com preço e pagamento renegociados`
        : "Inviável no preço e nas condições atuais";

  const maiorDegrau = [...conta.degraus].sort((a, b) => a.delta - b.delta)[0];

  const resumo =
    `A planilha mostra ${moeda(planilha.lucroMensal)} de resultado por mês, o que pagaria ${moeda(planilha.investimentoTotal)} em ${meses(planilha.paybackMeses)}. ` +
    `Com os ajustes do cenário realista, o lucro fica em ${moeda(realista.lucroMensal)} por mês e o retorno passa para ${meses(realista.paybackMeses)}. ` +
    (realista.folgaAposParcela < 0
      ? `A parcela de ${moeda(realista.parcela)} é maior que o lucro: a Arena não paga a própria compra e o Marco teria que pôr ${moeda(-realista.folgaAposParcela)} por mês do bolso.`
      : `Depois da parcela de ${moeda(realista.parcela)}, sobram ${moeda(realista.folgaAposParcela)} por mês.`);

  const passos = [
    {
      titulo: "1. O que a planilha diz",
      texto: `Receita de ${moeda(planilha.receitaMedia)} e despesas de ${moeda(planilha.custosTotais)}: resultado de ${moeda(planilha.lucroMensal)} por mês. A conta considera todas as quadras marcadas vendidas o tempo todo, sem impostos, sem equipe além do caixa e sem meses fracos.`,
    },
    {
      titulo: "2. O que muda quando a conta fica completa",
      texto:
        conta.degraus.map((d) => `${d.rotulo}: ${d.delta >= 0 ? "+" : ""}${moeda(d.delta)}`).join("; ") +
        `. ${maiorDegrau ? `O ajuste que mais pesa é "${maiorDegrau.rotulo}" (${moeda(maiorDegrau.delta)} por mês).` : ""}`,
    },
    {
      titulo: "3. O investimento real",
      texto: `Compra de ${moeda(realista.valorCompra)}, reforma de ${moeda(realista.reformaTotal)} e capital de giro de ${moeda(n.capitalGiro)}: ${moeda(realista.investimentoTotal)} no total. No começo, o Marco precisa ter ${moeda(-exposicaoMaxima(fluxoReal))} disponíveis para atravessar a entrada, a obra e os primeiros meses.`,
    },
    {
      titulo: "4. Retorno em cada cenário",
      texto: `Otimista: ${moeda(otimista.lucroMensal)} por mês, retorno em ${meses(otimista.paybackMeses)}. Realista: ${moeda(realista.lucroMensal)}, ${meses(realista.paybackMeses)}. Conservador: ${moeda(conservador.lucroMensal)}, ${meses(conservador.paybackMeses)}. ${tir !== null ? `A taxa interna de retorno no realista, em ${n.horizonteMeses} meses e sem valor de revenda, é ${pct(tir, 1)} ao mês.` : ""}`,
    },
    {
      titulo: "5. A Arena paga a própria compra?",
      texto:
        `Com entrada de ${moeda(n.entrada)} e ${n.parcelas} parcelas de ${moeda(realista.parcela)}${n.carenciaMeses ? ` (com ${n.carenciaMeses} meses de carência)` : ""}, ` +
        (retornoReal ? `o caixa do Marco volta ao positivo no mês ${retornoReal} no cenário realista.` : `o caixa do Marco não volta ao positivo em ${n.horizonteMeses} meses no cenário realista.`),
    },
    {
      titulo: "6. Quanto vale a Arena pelos números",
      texto: `Pelo múltiplo de ${n.multiploValuation.toLocaleString("pt-BR")} vezes o lucro anual, a Arena vale cerca de ${moeda(realista.valorJusto)} no cenário realista. Para o investimento se pagar em ${n.paybackAlvoMeses} meses, o preço máximo seria ${moeda(precoTeto)}. O pedido do Antônio é ${moeda(n.precoPedido)}.`,
    },
  ];

  if (conservador.folgaAposParcela < 0) {
    passos.push({
      titulo: "7. O risco do cenário conservador",
      texto: `Se o primeiro ano vier fraco, o lucro cai para ${moeda(conservador.lucroMensal)} por mês e faltam ${moeda(-conservador.folgaAposParcela)} por mês para a parcela. A proteção é negociar carência, parcelas menores no inverno ou parte do preço atrelada ao faturamento.`,
    });
  }

  return { veredito, titulo, resumo, passos, precoRecomendado, precoTeto, abertura, limite };
}

export function gerarOrientacoes(s: BeachParkState): Orientacao[] {
  const planilha = calcular(s, cen(s, "planilha"));
  const realista = calcular(s, cen(s, "realista"));
  const conservador = calcular(s, cen(s, "conservador"));
  const n = s.negociacao;
  const parecer = parecerViabilidade(s);
  const fluxo = fluxoCaixa(s, cen(s, "realista"));
  const g18 = linhas18h(s);
  const planilha18 = planilha.gradeSemanal.confirmar18h;
  const corrigido18 = receitaGrade(s, { ...cen(s, "planilha"), corrigir18h: true }).confirmar18h;
  const dif18h = planilha18 - corrigido18;
  const criticosPendentes = s.checklist.filter((c) => c.critico && c.status !== "ok");
  const riscos = s.checklist.filter((c) => c.status === "risco");
  const barPendente = s.checklist.find((c) => c.id === "operacao-bar")?.status !== "ok";
  const vplReal = vpl(fluxoProjeto(s, cen(s, "realista")), n.taxaDescontoPct);

  const lista: Orientacao[] = [];

  lista.push({
    id: "viabilidade",
    titulo: "Viabilidade da compra",
    nivel: parecer.veredito === "viavel" ? "ok" : parecer.veredito === "condicional" ? "atencao" : "critico",
    diretriz: "Decidir pelos números do cenário realista, nunca pelos da planilha cheia.",
    diagnostico: parecer.resumo,
    acao:
      parecer.veredito === "viavel"
        ? "Seguir para a checagem documental e fechar as condições por escrito."
        : `Levar ao Antônio uma proposta perto de ${moeda(parecer.precoRecomendado)}, com pagamento atrelado ao faturamento, e só avançar depois dos números reais de 12 meses.`,
    metricas: [
      { rotulo: "Lucro realista", valor: `${moeda(realista.lucroMensal)}/mês` },
      { rotulo: "Retorno", valor: meses(realista.paybackMeses) },
      { rotulo: "VPL em " + n.horizonteMeses + " meses", valor: moeda(vplReal) },
    ],
    impacto: "Evita comprar pelo potencial máximo e pagar o preço de um negócio que ainda não existe.",
  });

  lista.push({
    id: "preco",
    titulo: "Preço e contraproposta",
    nivel: n.propostaValor > parecer.precoTeto ? "critico" : n.propostaValor > parecer.precoRecomendado ? "atencao" : "ok",
    diretriz: "Ancorar a negociação no lucro comprovado e no custo da reforma, que é do vendedor.",
    diagnostico: `O pedido é ${moeda(n.precoPedido)}. Pelo cenário realista, a Arena vale cerca de ${moeda(realista.valorJusto)} e o teto para retorno em ${n.paybackAlvoMeses} meses é ${moeda(parecer.precoTeto)}. A drenagem ruim é um problema que já existe hoje: os ${moeda(realista.reformaTotal)} da reforma são um argumento direto para abater do preço.`,
    acao:
      parecer.precoRecomendado >= n.precoPedido
        ? `Os números do realista cobrem o pedido. Mesmo assim, abrir com ${moeda(parecer.abertura)} (pedido menos a reforma da drenagem, que é um problema atual da Arena) e fechar no máximo em ${moeda(parecer.limite)}, condicionado aos números reais de 12 meses.`
        : `Abrir com ${moeda(parecer.abertura)}, aceitar subir até ${moeda(parecer.limite)} e pedir a reforma abatida do valor ou feita pelo vendedor antes da entrega.`,
    metricas: [
      { rotulo: "Pedido", valor: moeda(n.precoPedido) },
      { rotulo: "Valor pelos números", valor: moeda(realista.valorJusto) },
      { rotulo: "Diferença", valor: moeda(n.precoPedido - realista.valorJusto) },
    ],
    impacto: `Cada R$ 50 mil a menos no preço encurta o retorno em cerca de ${realista.lucroMensal > 0 ? Math.round(50000 / realista.lucroMensal) : "n/d"} meses no cenário realista.`,
  });

  lista.push({
    id: "pagamento",
    titulo: "Estrutura de pagamento",
    nivel: realista.folgaAposParcela < 0 ? "critico" : realista.folgaAposParcela < realista.lucroMensal * 0.3 ? "atencao" : "ok",
    diretriz: "A parcela precisa caber no lucro do pior mês, não da média.",
    diagnostico: `Parcela de ${moeda(realista.parcela)} contra lucro médio de ${moeda(realista.lucroMensal)} no realista e ${moeda(conservador.lucroMensal)} no conservador. ${realista.folgaAposParcela < 0 ? "No realista, a conta não fecha." : `Sobram ${moeda(realista.folgaAposParcela)} por mês no realista.`}`,
    acao: "Propor carência durante a reforma, parcelas maiores no verão e menores no inverno, ou uma parte do preço paga como percentual do faturamento (earn-out) por 2 a 3 anos.",
    metricas: [
      { rotulo: "Parcela", valor: moeda(realista.parcela) },
      { rotulo: "Folga no realista", valor: moeda(realista.folgaAposParcela) },
      { rotulo: "Retorno do caixa", valor: mesRetorno(fluxo) ? `mês ${mesRetorno(fluxo)}` : "não volta" },
    ],
    impacto: "Protege o caixa do Marco e da Equipe Marco Roza se o primeiro ano vier mais fraco.",
  });

  if (g18.length) {
    const quadras18 = g18.reduce((a, g) => a + g.quadras, 0);
    lista.push({
      id: "linha18h",
      titulo: "Erro na linha 15 da planilha (18h)",
      nivel: "atencao",
      diretriz: "Usar a hora de quadra às 18h (R$ 60), não o valor da liga.",
      diagnostico: `O Marco confirmou que repetiu o valor da liga, R$ 560, nas ${quadras18} quadras das 18h, de segunda a quinta. As 10 ligas da semana estão às 19h, em células mescladas de 2 quadras, e estão certas. Corrigindo as 18h para R$ 60 a hora, a linha cai de ${moeda(planilha18)} para ${moeda(corrigido18)} por semana: ${moeda(dif18h)} a menos, cerca de ${moeda(dif18h * s.premissas.semanasMes)} por mês. A correção já vale nos cenários otimista, realista e conservador.`,
      acao: "Considerar o resultado da planilha superestimado nesse valor. Se o Marco quiser, ele pode corrigir a linha 15 da planilha original para R$ 60.",
      metricas: [
        { rotulo: "Na planilha", valor: `${moeda(planilha18)}/semana` },
        { rotulo: "Corrigido", valor: `${moeda(corrigido18)}/semana` },
        { rotulo: "Diferença no mês", valor: moeda(dif18h * s.premissas.semanasMes) },
      ],
      impacto: "É o maior ajuste isolado da conta: sozinho, tira cerca de 40% do resultado mensal da planilha.",
    });
  }

  lista.push({
    id: "imovel",
    titulo: "O terreno não está na venda",
    nivel: s.checklist.find((c) => c.id === "imovel-contrato")?.status === "ok" ? "ok" : "critico",
    diretriz: "Comprar o negócio só com contrato longo e garantido do terreno.",
    diagnostico: `A despesa de ${moeda(s.custos.find((c) => c.id === "aluguel")?.valor ?? 0)} de aluguel indica que o Marco compra a operação e as benfeitorias, não o imóvel. Se o contrato do terreno acabar ou não puder ser transferido, o investimento fica sem chão.`,
    acao: "Antes de qualquer sinal, ver o contrato do terreno e conseguir do proprietário a concordância com a transferência e um prazo de pelo menos 5 anos.",
    metricas: [
      { rotulo: "Aluguel", valor: `${moeda(s.custos.find((c) => c.id === "aluguel")?.valor ?? 0)}/mês` },
      { rotulo: "Retorno realista", valor: meses(realista.paybackMeses) },
    ],
    impacto: "O prazo do contrato precisa ser maior que o prazo de retorno, com folga.",
  });

  lista.push({
    id: "numeros-reais",
    titulo: "Números reais antes de fechar",
    nivel: criticosPendentes.length ? "atencao" : "ok",
    diretriz: "Substituir estimativas por extratos: faturamento de 12 meses e números do bar.",
    diagnostico: `${criticosPendentes.length} itens críticos da checagem ainda pendentes${criticosPendentes.length ? `: ${criticosPendentes.map((c) => c.texto.split(":")[0].split(" (")[0]).slice(0, 4).join("; ")}` : ""}. ${barPendente ? `O bar entrou com ${moeda(cen(s, "realista").barLucro)} de lucro no realista, sem dado real.` : ""}`,
    acao: "Pedir ao Antônio os extratos e relatórios das maquininhas e do bar dos últimos 12 meses, mês a mês. Lançar esses números no BI e rever o cenário realista.",
    metricas: [
      { rotulo: "Críticos pendentes", valor: String(criticosPendentes.length) },
      { rotulo: "Itens em risco", valor: String(riscos.length) },
    ],
    impacto: "Transforma a negociação de opinião contra opinião em números que o vendedor não consegue contestar.",
  });

  lista.push({
    id: "reforma",
    titulo: "Reforma da areia e drenagem",
    nivel: "atencao",
    diretriz: "Fazer a obra no período mais fraco e com orçamento fechado.",
    diagnostico: `Reforma de ${moeda(realista.reformaTotal)} com ${s.reforma.diasParados} dias de quadras paradas. Sem drenagem, a Arena perde dias de chuva o ano todo, o que já está embutido nos meses fracos.`,
    acao: "Pedir 2 a 3 orçamentos, programar a obra para o inverno e negociar que o custo saia do preço ou que o vendedor entregue a obra pronta.",
    metricas: [
      { rotulo: "Custo", valor: moeda(realista.reformaTotal) },
      { rotulo: "Dias parados", valor: String(s.reforma.diasParados) },
    ],
    impacto: "Drenagem boa reduz os dias perdidos com chuva e aumenta a ocupação dos meses fracos.",
  });

  lista.push({
    id: "sinergia",
    titulo: "Sinergia com a Equipe Marco Roza",
    nivel: "ok",
    diretriz: "Somar à conta o que a Equipe Marco Roza deixa de pagar e ganha sendo dona da Arena.",
    diagnostico: n.aluguelMarcoHoje
      ? `A Equipe Marco Roza deixaria de pagar ${moeda(n.aluguelMarcoHoje)} por mês de aluguel de quadra, valor já somado ao lucro.`
      : "O valor que a Equipe Marco Roza paga hoje à Arena ainda não foi lançado. Ele vira economia quando o Marco é o dono.",
    acao: "Lançar no capítulo Negociação quanto a Equipe paga hoje de aluguel de quadra. Considerar também alunos novos vindos do movimento da Arena.",
    metricas: [{ rotulo: "Economia lançada", valor: `${moeda(n.aluguelMarcoHoje)}/mês` }],
    impacto: "É um ganho que só o Marco tem: justifica pagar um pouco mais que outro comprador, mas não o pedido cheio.",
  });

  return lista;
}
