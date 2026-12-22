import { describe, expect, it } from "vitest";
import { estadoInicial } from "../defaults";
import { calcular } from "../model";
import {
  capacidade,
  capitalNecessario,
  cronogramaEmprestimo,
  cronogramaVendedor,
  fluxoCombinado,
  PARAMS_INVESTIDOR_PADRAO,
  parcelaVendedor,
  resumoEquipe,
  simularEstrutura,
} from "./financas";
import { agregarEquipe, aplicarProjecao, mesDe, montarSnapshot, PROJECAO_MARCO, PROPOSTA_REVISAO, propostaPadrao, sanitizarEstado } from "./snapshot";
import type { MesEquipe } from "./types";

// Dados sintéticos (não são os números reais da Equipe)
const meses: MesEquipe[] = [
  { mes: "2023-12", receita: 0, despesa: 0, previsto: 0 },
  ...Array.from({ length: 24 }, (_, k) => {
    const a = 2024 + Math.floor(k / 12);
    const m = String((k % 12) + 1).padStart(2, "0");
    return { mes: `${a}-${m}`, receita: 20000 + k * 100, despesa: 5000, previsto: 20000 + k * 100 + 50 };
  }),
  { mes: "2026-01", receita: 9000, despesa: 0, previsto: 25000 },
];

describe("Equipe: agregação e resumo", () => {
  it("lê as datas do banco e do app", () => {
    expect(mesDe("2025-03-10")).toBe("2025-03");
    expect(mesDe("10/03/2025")).toBe("2025-03");
    expect(mesDe("")).toBeNull();
  });

  it("agrega como o Fluxo de Caixa: só pago entra em receita e despesa", () => {
    const r = agregarEquipe(
      [
        { vencimento: "2025-03-10", status: "Pago", valor: 100 },
        { vencimento: "2025-03-11", status: "Em atraso", valor: 40 },
        { vencimento: "2025-03-12", status: "Cancelado", valor: 999 },
      ],
      [
        { vencimento: "2025-03-05", status: "Pago", valor: 30 },
        { vencimento: "2025-03-06", status: "Pendente", valor: 70 },
      ],
    );
    expect(r).toEqual([{ mes: "2025-03", receita: 100, despesa: 30, previsto: 140 }]);
  });

  it("começa no primeiro mês com receita e separa o mês em andamento", () => {
    const r = resumoEquipe(meses, "2026-01-20T10:00:00Z");
    expect(r.inicio).toBe("2024-01");
    expect(r.mesesOperando).toBe(25);
    expect(r.fechados).toHaveLength(24);
    expect(r.media12.saldo).toBeCloseTo(15000 + 100 * (12 + 23) / 2, 5);
    expect(r.mesesNegativos).toBe(0);
    expect(r.porAno.map((a) => a.ano)).toEqual([2024, 2025, 2026]);
    expect(r.porAno[2].parcial).toBe(true);
  });
});

describe("Retrato publicado", () => {
  it("não leva checklist nem anotações", () => {
    const s = estadoInicial();
    s.checklist[0].nota = "interno";
    s.notasOrientacoes = { x: "interno" };
    s.reforma.notas = "interno";
    const limpo = sanitizarEstado(s);
    expect(limpo.checklist).toEqual([]);
    expect(limpo.notasOrientacoes).toEqual({});
    expect(limpo.reforma.notas).toBe("");
    expect(JSON.stringify(limpo)).not.toContain("interno");
  });

  it("a proposta padrão segue o arquivo do Sicoob", () => {
    const p = propostaPadrao(21480);
    expect(p.usos.reduce((a, u) => a + u.valor, 0)).toBe(p.sicoob.valor);
    // 498 mil em 36 parcelas a 1% ao mês (Price)
    expect(parcelaVendedor(p)).toBeCloseTo(16540.73, 1);
    expect(p.sicoob).toMatchObject({ prazoMeses: 36, carenciaMeses: 6 });
    expect(p.revisao).toBe(PROPOSTA_REVISAO);
    expect(p.equipeMensal).toBe(21500);
  });
});

describe("Capacidade de pagamento", () => {
  const estado = estadoInicial();
  const snap = montarSnapshot({ versao: "sicoob", estado, meses, alunosAtivos: 80, agora: new Date("2026-01-20T10:00:00Z") });

  it("Sicoob: carência só com juros, depois Price", () => {
    const c = cronogramaEmprestimo(300000, 24, 1.5, 3, 30);
    expect(c[0]).toBeCloseTo(4500, 5);
    expect(c[3]).toBeCloseTo(14976.8, 0);
    expect(c[26]).toBeCloseTo(c[3], 5);
    expect(c[27]).toBe(0);
  });

  it("vendedor: carência adia as parcelas", () => {
    const p = { ...snap.proposta, carenciaVendedorMeses: 2 };
    const v = cronogramaVendedor(p, 40);
    expect(v[1]).toBe(0);
    expect(v[2]).toBeCloseTo(16540.73, 1);
    expect(v.filter((x) => x > 0)).toHaveLength(36);
  });

  it("caixa começa com a reserva e soma o saldo de cada mês", () => {
    const f = fluxoCombinado(snap, "realista");
    expect(f).toHaveLength(snap.proposta.horizonteMeses);
    const r = calcular(snap.arena, snap.arena.cenarios.find((c) => c.id === "realista")!);
    // a partir do 2º mês não há mais obra: lucro da Arena é o do cenário
    expect(f[1].arena).toBeCloseTo(r.lucroMensal, 5);
    expect(f[0].caixa).toBeCloseTo(30000 + f[0].saldo, 5);
    expect(f[5].caixa).toBeCloseTo(f[4].caixa + f[5].saldo, 5);
  });

  it("índice de cobertura usa o pico do serviço da dívida", () => {
    const c = capacidade(snap, "realista");
    // vendedor a 1% + Sicoob em 36 meses a 1,5%
    expect(c.servicoPico).toBeCloseTo(16540.73 + 10845.72, 0);
    expect(c.dscr).toBeCloseTo(c.geracao / c.servicoPico, 8);
    expect(c.sobra).toBeCloseTo(c.geracao - c.servicoPico, 8);
  });

  it("menos Equipe, menos sobra", () => {
    const a = capacidade(snap, "realista");
    const b = capacidade(snap, "realista", { fatorEquipe: 0.7 });
    expect(b.sobra).toBeCloseTo(a.sobra - a.equipe * 0.3, 6);
  });
});

describe("Investidores", () => {
  const snap = montarSnapshot({ versao: "investidores", estado: estadoInicial(), meses, alunosAtivos: 80, agora: new Date("2026-01-20T10:00:00Z") });

  it("capital: complemento é o valor do Sicoob, à vista é preço + obras + reserva", () => {
    expect(capitalNecessario(snap.proposta, "complemento")).toBe(300000);
    expect(capitalNecessario(snap.proposta, "avista")).toBe(618000 + 150000 + 30000);
  });

  it("empréstimo privado: o investidor recebe a taxa combinada", () => {
    const r = simularEstrutura(snap, "realista", PARAMS_INVESTIDOR_PADRAO, "mutuo");
    expect(r.tirAnual).toBeCloseTo(Math.pow(1.018, 12) - 1, 4);
    expect(r.participacaoMarco).toBe("100% do negócio");
  });

  it("participação no faturamento termina ao atingir o teto", () => {
    const r = simularEstrutura(snap, "realista", PARAMS_INVESTIDOR_PADRAO, "resultado");
    expect(r.totalPago).toBeCloseTo(300000 * 1.6, 0);
    expect(r.multiplo).toBeCloseTo(1.6, 3);
  });

  it("minoritário: recompra no último mês com prêmio", () => {
    const r = simularEstrutura(snap, "realista", PARAMS_INVESTIDOR_PADRAO, "minoritario");
    expect(r.mesesDuracao).toBe(48);
    expect(r.pagamentos[47]).toBeGreaterThan(300000 * 1.4);
  });
});

describe("Projeção do Marco", () => {
  const estado = estadoInicial();
  const ajustado = aplicarProjecao(estado, PROJECAO_MARCO);
  const cenario = (id: string) => ajustado.cenarios.find((c) => c.id === id)!;

  it("o cenário cheio dá exatamente a projeção em cada fonte", () => {
    const r = calcular(ajustado, cenario("planilha"));
    const sem = ajustado.premissas.semanasMes;
    const g = r.gradeSemanal;
    expect((g.locacao + g.confirmar18h + g.eventos) * sem).toBeCloseTo(39600, 4);
    expect(g.ligas * sem).toBeCloseTo(22400, 4);
    expect(g.dayuse).toBe(0);
    expect(r.fdsMensal).toBeCloseTo(12400, 4);
    expect(r.clubeMensal).toBeCloseTo(7500, 4);
    expect(r.placasMensal).toBeCloseTo(8400, 4);
    expect(r.barMensal).toBeCloseTo(8000, 4);
  });

  it("cada cenário desconta na mesma proporção do estudo", () => {
    const r = calcular(ajustado, cenario("realista"));
    const sem = ajustado.premissas.semanasMes;
    const g = r.gradeSemanal;
    expect((g.locacao + g.confirmar18h + g.eventos) * sem).toBeCloseTo(39600 * 0.65, 4);
    expect(g.ligas * sem).toBeCloseTo(22400 * 0.85, 4);
    expect(r.clubeMensal).toBeCloseTo(7500 * (40 / 50), 4);
    expect(r.barMensal).toBeCloseTo(3500 * (8000 / 5000), 4);
  });

  it("o retrato publicado usa a projeção da proposta", () => {
    const snap = montarSnapshot({ versao: "sicoob", estado, meses: [], alunosAtivos: 0 });
    expect(snap.proposta.projecao).toEqual(PROJECAO_MARCO);
    expect(calcular(snap.arena, snap.arena.cenarios.find((c) => c.id === "planilha")!).barMensal).toBeCloseTo(8000, 4);
  });
});
