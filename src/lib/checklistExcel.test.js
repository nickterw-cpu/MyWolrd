import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { buildChecklistWorkbook, STATUS_OPTIONS } from "./checklistExcel.js";
import { checklistsForExport, defaultCareerHub, toggleChecklistItem } from "./careerHub.js";

const hub = toggleChecklistItem(toggleChecklistItem(defaultCareerHub(), "geral", "geral-0-0"), "show", "show-0-0");
const data = checklistsForExport(hub.checklists, "todos");

async function roundTrip() {
  const wb = await buildChecklistWorkbook(data, { exportedAt: new Date(2026, 11, 10), formatLabel: "Todos" });
  const buf = await wb.xlsx.writeBuffer();
  const back = new ExcelJS.Workbook();
  await back.xlsx.load(buf);
  return { wb, back };
}

describe("planilha de checklists (Excel)", () => {
  it("tem a aba Resumo e uma aba por checklist, nessa ordem", async () => {
    const { back } = await roundTrip();
    expect(back.worksheets.map((w) => w.name)).toEqual(["Resumo", ...data.map((d) => d.sheetName)]);
  });

  it("cada aba tem título, cabeçalho e uma linha por item com o status do app", async () => {
    const { back } = await roundTrip();
    const ws = back.getWorksheet(data[0].sheetName);
    expect(ws.getCell("A1").value).toBe("Checklist geral de eventos");
    expect(ws.getRow(5).values.slice(1)).toEqual(["Nº", "Fase", "Item", "Status", "Formato", "Responsável", "Prazo", "Observações"]);
    expect(ws.getCell("C6").value).toBe(data[0].rows[0].text);
    const doneRow = 6 + data[0].rows.findIndex((r) => r.status === "Feito");
    expect(ws.getCell(`D${doneRow}`).value).toBe("Feito");
    expect(ws.getCell(`D${6 + data[0].rows.length - 1}`).value).toBe("Pendente");
  });

  it("status é uma lista para escolher e o prazo aceita data", async () => {
    const { back } = await roundTrip();
    const ws = back.getWorksheet(data[0].sheetName);
    const dv = ws.getCell("D6").dataValidation;
    expect(dv.type).toBe("list");
    expect(dv.formulae[0]).toBe(`"${STATUS_OPTIONS.join(",")}"`);
    expect(ws.getCell("G6").dataValidation.type).toBe("date");
  });

  it("progresso é fórmula (atualiza sozinho) e já vem com o valor calculado", async () => {
    const { back } = await roundTrip();
    const ws = back.getWorksheet(data[0].sheetName);
    const total = data[0].rows.length;
    const g3 = ws.getCell("G3").value;
    expect(g3.formula).toMatch(/COUNTIF\(D6:D\d+,"Feito"\)/);
    expect(g3.result).toBeCloseTo(1 / total, 6);
  });

  it("linhas mudam de cor conforme o status e prazo vencido fica destacado", async () => {
    const { wb } = await roundTrip();
    const ws = wb.getWorksheet(data[0].sheetName);
    const formulas = ws.conditionalFormattings.flatMap((cf) => cf.rules.map((r) => (r.formulae || []).join(" ")));
    expect(formulas.some((f) => f.includes('$D6="Feito"'))).toBe(true);
    expect(formulas.some((f) => f.includes("TODAY()"))).toBe(true);
  });

  it("filtros no cabeçalho, cabeçalho fixo ao rolar e pronta para imprimir", async () => {
    const { back } = await roundTrip();
    const ws = back.getWorksheet(data[0].sheetName);
    expect(ws.autoFilter).toBeTruthy();
    expect(ws.views[0]).toMatchObject({ state: "frozen", ySplit: 5 });
    expect(ws.pageSetup.orientation).toBe("landscape");
  });

  it("resumo lista cada checklist com link para a aba e progresso por fórmula", async () => {
    const { back } = await roundTrip();
    const ws = back.getWorksheet("Resumo");
    const first = ws.getCell("A5").value;
    expect(first.text).toBe("Checklist geral de eventos");
    expect(first.hyperlink).toBe(`#'${data[0].sheetName}'!A1`);
    const feitos = ws.getCell("C5").value;
    expect(feitos.formula).toContain(`'${data[0].sheetName}'!D6:D`);
    expect(feitos.result).toBe(1);
  });

  it("cores em roxo / lilás, sem rosa nem vinho", async () => {
    const { wb } = await roundTrip();
    const ws = wb.getWorksheet(data[0].sheetName);
    expect(ws.getCell("A5").fill.fgColor.argb).toBe("FF5B3E8E");
    expect(wb.getWorksheet("Resumo").getCell("A4").fill.fgColor.argb).toBe("FF5B3E8E");
    const all = JSON.stringify([ws.model, wb.getWorksheet("Resumo").model, ws.conditionalFormattings]);
    for (const pink of ["591208", "C9A79F", "FBE3E1"]) expect(all).not.toContain(pink);
  });
});
