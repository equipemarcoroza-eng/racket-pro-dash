import { describe, expect, it } from "vitest";
import { estadoInicial } from "./defaults";
import { calcular, contaPassoAPasso, fluxoCaixa, mesRetorno, ocupacaoEquilibrio, parcelaPrice, receitaGrade, tirMensal } from "./model";

const cen = (s: ReturnType<typeof estadoInicial>, id: string) => s.cenarios.find((c) => c.id === id)!;

describe("Beach Park: reproduz a planilha do Marco", () => {
  const s = estadoInicial();
  const planilha = cen(s, "planilha");
  const r = calcular(s, planilha);

  it("grade semanal soma R$ 20.790", () => {
    expect(receitaGrade(s, planilha).total).toBe(20790);
  });

  it("10 ligas por semana às 19h", () => {
    expect(r.ligasSemana).toBe(10);
    expect(r.gradeSemanal.ligas).toBe(5600);
  });

  it("faturamento mensal de segunda a sexta R$ 92.160 (A + B)", () => {
    expect(r.gradeMensal + r.clubeMensal).toBe(92160);
  });

  it("recebíveis totais R$ 111.200 e resultado R$ 91.200", () => {
    expect(r.receitaMedia).toBe(111200);
    expect(r.custosTotais).toBe(20000);
    expect(r.lucroMensal).toBe(91200);
  });

  it("linha das 18h: R$ 10.640 na planilha, R$ 1.140 corrigida para R$ 60 a hora", () => {
    expect(r.gradeSemanal.confirmar18h).toBe(10640);
    const corrigido = receitaGrade(s, { ...planilha, corrigir18h: true });
    // erro confirmado pelo Marco: 19 quadras às 18h com o valor da liga; o certo é R$ 60 por hora
    expect(corrigido.confirmar18h).toBe(19 * 60);
  });
});

describe("Beach Park: conta passo a passo", () => {
  it("degraus somam do lucro da planilha até o cenário alvo", () => {
    const s = estadoInicial();
    const alvo = cen(s, "realista");
    const conta = contaPassoAPasso(s, alvo);
    const soma = conta.degraus.reduce((a, d) => a + d.delta, conta.inicio);
    expect(soma).toBeCloseTo(calcular(s, alvo).lucroMensal, 6);
    expect(conta.inicio).toBe(91200);
  });
});

describe("Beach Park: finanças", () => {
  it("parcela sem juros é divisão simples", () => {
    expect(parcelaPrice(360000, 36, 0)).toBe(10000);
  });

  it("parcela Price com juros", () => {
    expect(parcelaPrice(100000, 12, 1)).toBeCloseTo(8884.88, 1);
  });

  it("ocupação de equilíbrio zera o lucro", () => {
    const s = estadoInicial();
    const c = cen(s, "realista");
    const k = ocupacaoEquilibrio(s, c, 0);
    const r = calcular(s, { ...c, ocupacaoLocacao: k, ocupacaoLigas: k, ocupacaoDayUse: k, ocupacaoFds: k });
    expect(r.lucroMensal).toBeCloseTo(0, 4);
  });

  it("fluxo começa com o desembolso inicial e TIR existe no cenário da planilha", () => {
    const s = estadoInicial();
    const f = fluxoCaixa(s, cen(s, "planilha"));
    expect(f[0].acumulado).toBe(-(150000 + 88000 + 20000));
    expect(mesRetorno(f)).not.toBeNull();
    expect(tirMensal([-100, 110])).toBeCloseTo(0.1, 6);
  });
});
