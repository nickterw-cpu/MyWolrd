import { describe, expect, it } from "vitest";
import { investmentGoalFor, monthInvestments, setDefaultInvestmentGoal, setMonthInvestmentGoal } from "./investmentGoals.js";
import { monthGroups } from "./monthGroups.js";

const card = { id: "c1", name: "Nubank", closingDay: 3, dueDay: 10 };
const salary = { id: "s", type: "entrada", status: "pago", amount: 5000, date: "2026-11-05" };
const pix = { id: "p1", type: "saida", status: "pago", paymentMethod: "Pix", amount: 150, date: "2026-11-10" };

describe("meta de investimento mensal", () => {
  it("padrão vale a partir do mês em que foi definido; mês específico vale só para ele", () => {
    let goals = setDefaultInvestmentGoal({}, 500, "2026-11");
    goals = setMonthInvestmentGoal(goals, "2026-12", 800);
    expect(investmentGoalFor(goals, "2026-10")).toEqual({ amount: null, source: "none" });
    expect(investmentGoalFor(goals, "2026-11")).toEqual({ amount: 500, source: "default" });
    expect(investmentGoalFor(goals, "2026-12")).toEqual({ amount: 800, source: "month" });
    expect(investmentGoalFor(goals, "2027-01")).toEqual({ amount: 500, source: "default" });
  });
  it("mudar o padrão depois não muda os meses anteriores", () => {
    let goals = setDefaultInvestmentGoal({}, 500, "2026-11");
    goals = setDefaultInvestmentGoal(goals, 700, "2027-02");
    expect(investmentGoalFor(goals, "2026-12").amount).toBe(500);
    expect(investmentGoalFor(goals, "2027-02").amount).toBe(700);
    goals = setDefaultInvestmentGoal(goals, 650, "2027-02");
    expect(goals.defaults).toHaveLength(2);
    expect(investmentGoalFor(goals, "2027-03").amount).toBe(650);
  });
  it("limpar a meta de um mês volta ao padrão", () => {
    let goals = setMonthInvestmentGoal(setDefaultInvestmentGoal({}, 500, "2026-11"), "2026-12", 800);
    goals = setMonthInvestmentGoal(goals, "2026-12", null);
    expect(investmentGoalFor(goals, "2026-12")).toEqual({ amount: 500, source: "default" });
  });
});

describe("investimentos do mês", () => {
  const goals = setDefaultInvestmentGoal({}, 500, "2026-11");
  const aporte = { id: "a1", name: "Tesouro Selic", amount: 200, date: "2026-11-12", institution: "Nubank", status: "ativo" };

  it("sem aportes: falta a meta inteira", () => {
    expect(monthInvestments([], [], goals, "2026-11")).toMatchObject({ goal: 500, invested: 0, remaining: 500, exceeded: 0, committed: 500 });
  });
  it("aporte de 200: investido 200, falta 300, comprometido 500", () => {
    const m = monthInvestments([aporte], [], goals, "2026-11");
    expect(m).toMatchObject({ invested: 200, remaining: 300, committed: 500 });
    expect(m.items).toHaveLength(1);
  });
  it("passar da meta: falta 0 e mostra o excedente", () => {
    expect(monthInvestments([{ ...aporte, amount: 650 }], [], goals, "2026-11")).toMatchObject({ invested: 650, remaining: 0, exceeded: 150, committed: 650 });
  });
  it("sem meta: comprometido é só o investido", () => {
    expect(monthInvestments([aporte], [], {}, "2026-11")).toMatchObject({ goal: null, invested: 200, remaining: 0, committed: 200 });
  });
  it("lançamento de investimento em Finanças conta como aporte", () => {
    const transfer = { id: "t1", type: "saida", status: "pago", expenseClass: "investment", amount: 100, date: "2026-11-20", desc: "Corretora" };
    expect(monthInvestments([aporte], [transfer], goals, "2026-11")).toMatchObject({ invested: 300, remaining: 200 });
  });
  it("o mesmo aporte em Finanças e em Investimentos conta uma vez só (vínculo ou mesma data e valor)", () => {
    const same = { id: "t2", type: "saida", status: "pago", expenseClass: "investment", amount: 200, date: "2026-11-12" };
    expect(monthInvestments([aporte], [same], goals, "2026-11").invested).toBe(200);
    const linked = { ...same, id: "t3", date: "2026-11-11" };
    expect(monthInvestments([{ ...aporte, financeEntryId: "t3" }], [linked], goals, "2026-11").invested).toBe(200);
  });
  it("ignora outros meses, transferências não pagas e canceladas", () => {
    const list = [
      { id: "x1", type: "saida", status: "agendado", expenseClass: "investment", amount: 90, date: "2026-11-25" },
      { id: "x2", type: "saida", status: "cancelado", expenseClass: "investment", amount: 90, date: "2026-11-25" },
    ];
    expect(monthInvestments([{ ...aporte, date: "2026-10-30" }], list, goals, "2026-11").invested).toBe(0);
  });
});

describe("investimentos nos grupos do mês", () => {
  const goals = setDefaultInvestmentGoal({}, 500, "2026-11");
  it("total comprometido soma a meta (investido + falta); o saldo após gastos cai só o investido", () => {
    const aporte = { id: "a1", name: "CDB", amount: 200, date: "2026-11-12" };
    const inv = monthInvestments([aporte], [], goals, "2026-11");
    const g = monthGroups([salary, pix], [card], "2026-11", { receivedIncome: 5000, investments: inv });
    expect(g.investments.total).toBe(500);
    expect(g.total).toBe(650);
    expect(g.expensesTotal).toBe(150);
    expect(g.available).toBe(4350);
    expect(g.balanceAfterSpent).toBe(4650);
  });
  it("transferência para investimento em Finanças não é somada duas vezes", () => {
    const transfer = { id: "t1", type: "saida", status: "pago", expenseClass: "investment", amount: 200, date: "2026-11-12" };
    const inv = monthInvestments([{ id: "a1", amount: 200, date: "2026-11-12" }], [transfer], goals, "2026-11");
    const g = monthGroups([salary, transfer], [card], "2026-11", { receivedIncome: 5000, investments: inv });
    expect(g.total).toBe(500);
    expect(g.available).toBe(4500);
    expect(g.balanceAfterSpent).toBe(4800);
  });
  it("sem investimentos informados, nada muda", () => {
    const g = monthGroups([pix], [card], "2026-11", { receivedIncome: 5000 });
    expect(g.investments.total).toBe(0);
    expect(g.total).toBe(150);
    expect(g.available).toBe(4850);
  });
});

describe("Disponível = renda − total comprometido (10ª rodada)", () => {
  const card = { id: "c1", name: "Nubank", closingDay: 3, dueDay: 10 };
  const dez = (extra) => ({ type: "saida", date: "2026-12-10", ...extra });
  const base = [
    dez({ id: "g", status: "pago", paymentMethod: "Pix", amount: 800 }),
    dez({ id: "a", status: "agendado", paymentMethod: "Boleto", amount: 150 }),
    { id: "k", type: "saida", status: "pago", paymentMethod: "Crédito", cardId: "c1", amount: 1200, date: "2026-11-20" },
    dez({ id: "l", status: "previsto", paymentMethod: "Pix", amount: 140 }),
    dez({ id: "m", status: "previsto", paymentMethod: "Pix", amount: 160 }),
  ];
  const goals = setDefaultInvestmentGoal({}, 500, "2026-11");
  const run = (finance, investments = []) => monthGroups(finance, [card], "2026-12",
    { receivedIncome: 5000, investments: monthInvestments(investments, finance, goals, "2026-12") });

  it("exemplo de dezembro: 5.000 − (800 + 150 + 1.200 + 300 + 500) = 2.050", () => {
    const g = run(base);
    expect([g.spent.total, g.scheduled.total, g.credit.total, g.planned.total, g.investments.total]).toEqual([800, 150, 1200, 300, 500]);
    expect(g.total).toBe(2950);
    expect(g.available).toBe(2050);
    expect(g.available + g.total).toBe(g.base);
  });
  it("efetivar um previsto de 140 não muda o Disponível", () => {
    const effected = base.map((e) => (e.id === "l" ? { ...e, status: "pago" } : e));
    expect(run(effected).available).toBe(2050);
  });
  it("aporte de 200 dentro da meta de 500 não muda o Disponível", () => {
    expect(run(base, [{ id: "ap", amount: 200, date: "2026-12-05" }]).available).toBe(2050);
  });
  it("compromissos acima da renda deixam o Disponível negativo", () => {
    const g = run([...base, dez({ id: "x", status: "pago", paymentMethod: "Pix", amount: 3000 })]);
    expect(g.available).toBe(-950);
  });
  it("o saldo após gastos de consumo continua sendo renda − gasto do mês − aportes", () => {
    expect(run(base, [{ id: "ap", amount: 200, date: "2026-12-05" }]).balanceAfterSpent).toBe(4000);
  });
});
