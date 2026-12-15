import { describe, it, expect } from "vitest";
import { confirmReceipt, pendingReceipts, receiptDateFor } from "./receipts.js";

const adiant = { id: "r1", description: "Adiantamento", amount: 1345, date: "2026-11-15", frequency: "mensal" };
const salario = { id: "r2", description: "Salário", amount: 2000, date: "2026-11-30", frequency: "mensal" };

describe("recebimentos previstos", () => {
  it("data mensal cai no mesmo dia (ou último dia do mês)", () => {
    expect(receiptDateFor(adiant, "2026-12")).toBe("2026-12-15");
    expect(receiptDateFor({ ...salario, date: "2026-01-31" }, "2027-02")).toBe("2027-02-28");
    expect(receiptDateFor(adiant, "2026-10")).toBe("");
  });
  it("lista só os que já chegaram e não estão recebidos", () => {
    const plan = { receipts: [adiant, salario] };
    const p = pendingReceipts(plan, [], "2026-12-15");
    expect(p.map((x) => x.receipt.id)).toEqual(["r1"]);
    expect(p[0].transaction).toBe(null);
    const pago = [{ id: "t", type: "entrada", amount: 1345, date: "2026-12-15", status: "pago" }];
    expect(pendingReceipts(plan, pago, "2026-12-15")).toEqual([]);
  });
  it("lançamento agendado no mesmo dia e valor: confirmar marca como pago, sem duplicar", () => {
    const fin = [{ id: "sal", type: "entrada", amount: 1345, date: "2026-12-15", status: "agendado" }];
    const [p] = pendingReceipts({ receipts: [adiant] }, fin, "2026-12-16");
    expect(p.transaction.id).toBe("sal");
    const out = confirmReceipt(fin, p);
    expect(out).toHaveLength(1);
    expect(out[0].status).toBe("pago");
  });
  it("sem lançamento: cria a entrada paga uma vez só", () => {
    const [p] = pendingReceipts({ receipts: [adiant] }, [], "2026-12-15");
    const once = confirmReceipt([], p);
    expect(once).toHaveLength(1);
    expect(once[0]).toMatchObject({ type: "entrada", status: "pago", amount: 1345, date: "2026-12-15" });
    expect(confirmReceipt(once, p)).toHaveLength(1);
  });
});
