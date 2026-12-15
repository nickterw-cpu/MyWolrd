import { describe, it, expect } from "vitest";
import { formatMoneyText, parseMoneyText } from "./money.js";

describe("valores com pontuação", () => {
  it("mostra milhar com ponto e centavos com vírgula", () => {
    expect(formatMoneyText(1345)).toBe("1.345");
    expect(formatMoneyText("4253.5")).toBe("4.253,50");
    expect(formatMoneyText("")).toBe("");
    expect(formatMoneyText(1234567.891)).toBe("1.234.567,89");
  });
  it("entende o que a pessoa digita", () => {
    expect(parseMoneyText("1.345")).toBe("1345");
    expect(parseMoneyText("1.345,50")).toBe("1345.5");
    expect(parseMoneyText("R$ 2.000,00")).toBe("2000");
    expect(parseMoneyText("12,5")).toBe("12.5");
    expect(parseMoneyText("1.5")).toBe("1.5");
    expect(parseMoneyText("150")).toBe("150");
    expect(parseMoneyText("")).toBe("");
    expect(parseMoneyText("abc")).toBe("");
  });
  it("ida e volta dá o mesmo número", () => {
    for (const v of [0.5, 10, 1345, 4253.5, 98765.43]) expect(Number(parseMoneyText(formatMoneyText(v)))).toBe(v);
  });
});
