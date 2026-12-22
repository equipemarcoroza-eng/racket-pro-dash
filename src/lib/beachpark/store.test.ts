import { describe, expect, it } from "vitest";
import { estadoInicial } from "./defaults";
import { juntarEstado } from "./store";

describe("Salvar o estudo com outra pessoa editando", () => {
  it("a aba antiga não apaga o que outra pessoa salvou", () => {
    const base = estadoInicial();
    // Marco, em outro aparelho, mudou o Clube
    const servidor = { ...base, clube: { pessoas: 50, mensalidade: 150 } };
    // Esta aba, aberta antes, mudou só a negociação
    const local = { ...base, negociacao: { ...base.negociacao, jurosMensalPct: 1 } };
    const r = juntarEstado(base, local, servidor);
    expect(r.clube.mensalidade).toBe(150);
    expect(r.negociacao.jurosMensalPct).toBe(1);
  });

  it("na mesma parte, vale a edição de quem salva por último", () => {
    const base = estadoInicial();
    const servidor = { ...base, clube: { pessoas: 50, mensalidade: 150 } };
    const local = { ...base, clube: { pessoas: 40, mensalidade: 180 } };
    expect(juntarEstado(base, local, servidor).clube).toEqual({ pessoas: 40, mensalidade: 180 });
  });

  it("sem versão de partida, grava a edição local", () => {
    const local = estadoInicial();
    expect(juntarEstado(null, local, { ...local, cenarioAtivo: "otimista" })).toBe(local);
  });
});
