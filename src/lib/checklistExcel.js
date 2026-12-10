// Planilha Excel dos checklists de eventos: aba Resumo + uma aba por checklist, em roxo e lilás,
// com status em lista, cores por status, prazo vencido em destaque, filtros e progresso por fórmula.
// Carregado só quando a pessoa toca em "Exportar Excel" (import dinâmico), para não pesar o app.
import ExcelJS from "exceljs";

export const STATUS_OPTIONS = ["Pendente", "Em andamento", "Feito", "Não se aplica"];

const C = {
  ink: "FF211D1A", soft: "FF8C8177", bg: "FFF0ECE1", card: "FFFBF8F2", line: "FFE2D8C9",
  purple: "FF5B3E8E", lilac: "FFC9B8E6", lilacSoft: "FFF1ECF8", white: "FFFFFFFF", doneFill: "FFE6EFDF", doneInk: "FF4E6B3F", doingFill: "FFFBEFD2", late: "FFB3261E",
};
const FIRST = 6; // primeira linha de itens
const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const thin = (argb = C.line) => ({ style: "thin", color: { argb } });
const COLS = [
  { header: "Nº", width: 6 }, { header: "Fase", width: 28 }, { header: "Item", width: 64 }, { header: "Status", width: 17 },
  { header: "Formato", width: 13 }, { header: "Responsável", width: 20 }, { header: "Prazo", width: 13 }, { header: "Observações", width: 38 },
];
const quote = (name) => `'${name.replace(/'/g, "''")}'`;

function counts(rows) {
  const done = rows.filter((r) => r.status === "Feito").length;
  return { total: rows.length, done, pending: rows.length - done };
}

function addChecklistSheet(wb, d) {
  const ws = wb.addWorksheet(d.sheetName, {
    properties: { tabColor: { argb: C.purple } },
    views: [{ state: "frozen", ySplit: 5, showGridLines: false }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9, printTitlesRow: "5:5",
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } },
  });
  ws.columns = COLS.map((c) => ({ width: c.width }));
  const last = Math.max(FIRST, FIRST + d.rows.length - 1);
  const { total, done } = counts(d.rows);

  // Título e descrição
  ws.mergeCells("A1:H1");
  Object.assign(ws.getCell("A1"), { value: d.name });
  ws.getCell("A1").font = { name: "Georgia", size: 18, bold: true, color: { argb: C.ink } };
  ws.getRow(1).height = 30;
  ws.mergeCells("A2:H2");
  ws.getCell("A2").value = d.description || " ";
  ws.getCell("A2").font = { italic: true, size: 10, color: { argb: C.soft } };
  for (const r of [1, 2]) for (let c = 1; c <= 8; c++) ws.getRow(r).getCell(c).fill = fill(C.lilacSoft);

  // Linha para preencher: evento, data e progresso
  const label = (addr, text) => { const cell = ws.getCell(addr); cell.value = text; cell.font = { bold: true, size: 10, color: { argb: C.soft } }; cell.alignment = { horizontal: "right", vertical: "middle" }; };
  const input = (addr) => { const cell = ws.getCell(addr); cell.fill = fill(C.lilacSoft); cell.border = { bottom: thin(C.soft) }; cell.font = { size: 11, color: { argb: C.ink } }; };
  label("A3", "Evento"); ws.mergeCells("B3:C3"); input("B3");
  label("D3", "Data"); input("E3"); ws.getCell("E3").numFmt = "dd/mm/yyyy";
  ws.getCell("E3").dataValidation = { type: "date", operator: "greaterThan", allowBlank: true, formulae: [new Date(2000, 0, 1)], showErrorMessage: true, error: "Digite uma data (dd/mm/aaaa)." };
  label("F3", "Progresso");
  const doneF = `COUNTIF(D${FIRST}:D${last},"Feito")`;
  const validF = `(COUNTA(C${FIRST}:C${last})-COUNTIF(D${FIRST}:D${last},"Não se aplica"))`;
  ws.getCell("G3").value = { formula: `IFERROR(${doneF}/${validF},0)`, result: total ? done / total : 0 };
  ws.getCell("G3").numFmt = "0%";
  ws.getCell("G3").font = { bold: true, size: 14, color: { argb: C.purple } };
  ws.getCell("H3").value = { formula: `${doneF}&" de "&${validF}&" feitos"`, result: `${done} de ${total} feitos` };
  ws.getCell("H3").font = { size: 10, color: { argb: C.soft } };
  ws.getRow(3).height = 24;

  // Cabeçalho
  const head = ws.getRow(5);
  head.values = COLS.map((c) => c.header);
  head.height = 22;
  head.eachCell((cell) => {
    cell.fill = fill(C.purple);
    cell.font = { bold: true, color: { argb: C.white }, size: 11 };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = { bottom: thin(C.purple) };
  });

  // Itens: fases alternam o fundo para agrupar visualmente
  let phaseIdx = -1, prevPhase = null;
  d.rows.forEach((r, i) => {
    const rowNum = FIRST + i;
    const newPhase = r.phase !== prevPhase;
    if (newPhase) { phaseIdx++; prevPhase = r.phase; }
    const row = ws.getRow(rowNum);
    row.values = [r.n, r.phase, r.text, r.status, r.format, "", null, ""];
    const bg = phaseIdx % 2 === 0 ? C.white : C.lilacSoft;
    for (let c = 1; c <= 8; c++) {
      const cell = row.getCell(c);
      cell.fill = fill(bg);
      cell.border = { bottom: thin(), ...(newPhase && i > 0 ? { top: { style: "medium", color: { argb: C.soft } } } : {}) };
      cell.alignment = { vertical: "top", wrapText: c === 2 || c === 3 || c === 8, horizontal: c === 1 || c === 4 || c === 5 || c === 7 ? "center" : "left" };
      cell.font = { size: 10.5, color: { argb: C.ink } };
    }
    row.getCell(1).font = { size: 9, color: { argb: C.soft } };
    row.getCell(2).font = newPhase ? { bold: true, size: 10, color: { argb: C.purple } } : { size: 9, color: { argb: C.soft } };
    row.getCell(4).dataValidation = { type: "list", allowBlank: false, formulae: [`"${STATUS_OPTIONS.join(",")}"`], showErrorMessage: true, error: "Escolha um status da lista." };
    row.getCell(7).numFmt = "dd/mm/yyyy";
    row.getCell(7).dataValidation = { type: "date", operator: "greaterThan", allowBlank: true, formulae: [new Date(2000, 0, 1)], showErrorMessage: true, error: "Digite uma data (dd/mm/aaaa)." };
  });

  // Cores automáticas por status e prazo vencido
  const range = `A${FIRST}:H${last}`;
  ws.addConditionalFormatting({ ref: range, rules: [
    { type: "expression", priority: 1, formulae: [`$D${FIRST}="Feito"`], style: { fill: fill(C.doneFill), font: { color: { argb: C.doneInk } } } },
    { type: "expression", priority: 2, formulae: [`$D${FIRST}="Em andamento"`], style: { fill: fill(C.doingFill) } },
    { type: "expression", priority: 3, formulae: [`$D${FIRST}="Não se aplica"`], style: { font: { color: { argb: C.soft }, strike: true } } },
  ] });
  ws.addConditionalFormatting({ ref: `G${FIRST}:G${last}`, rules: [
    { type: "expression", priority: 4, formulae: [`AND($G${FIRST}<>"",$G${FIRST}<TODAY(),$D${FIRST}<>"Feito",$D${FIRST}<>"Não se aplica")`], style: { font: { bold: true, color: { argb: C.late } } } },
  ] });
  ws.addConditionalFormatting({ ref: "G3", rules: [{ type: "dataBar", priority: 5, minLength: 0, maxLength: 100, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: C.lilac } }] });

  ws.autoFilter = `A5:H${last}`;
  return { last };
}

export async function buildChecklistWorkbook(data, { exportedAt = new Date(), formatLabel = "Todos" } = {}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "MyWorld";
  wb.created = exportedAt;
  wb.calcProperties.fullCalcOnLoad = true;

  const resumo = wb.addWorksheet("Resumo", { properties: { tabColor: { argb: C.ink } }, views: [{ showGridLines: false }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 } });
  resumo.columns = [{ width: 38 }, { width: 10 }, { width: 10 }, { width: 15 }, { width: 12 }, { width: 14 }];
  const lasts = data.map((d) => addChecklistSheet(wb, d).last);

  resumo.mergeCells("A1:F1");
  resumo.getCell("A1").value = "Checklists de eventos";
  resumo.getCell("A1").font = { name: "Georgia", size: 20, bold: true, color: { argb: C.ink } };
  resumo.getRow(1).height = 32;
  resumo.mergeCells("A2:F2");
  const dd = String(exportedAt.getDate()).padStart(2, "0"), mm = String(exportedAt.getMonth() + 1).padStart(2, "0");
  resumo.getCell("A2").value = `Exportado do MyWorld em ${dd}/${mm}/${exportedAt.getFullYear()} · Formato: ${formatLabel}`;
  resumo.getCell("A2").font = { italic: true, size: 10, color: { argb: C.soft } };
  for (const r of [1, 2]) for (let c = 1; c <= 6; c++) resumo.getRow(r).getCell(c).fill = fill(C.lilacSoft);

  const head = resumo.getRow(4);
  head.values = ["Checklist", "Itens", "Feitos", "Em andamento", "Pendentes", "Progresso"];
  head.height = 22;
  head.eachCell((cell) => { cell.fill = fill(C.purple); cell.font = { bold: true, color: { argb: C.white } }; cell.alignment = { vertical: "middle", horizontal: "center" }; });

  data.forEach((d, i) => {
    const r = resumo.getRow(5 + i);
    const s = quote(d.sheetName), last = lasts[i];
    const { total, done, pending } = counts(d.rows);
    const ref = (col) => `${s}!${col}${FIRST}:${col}${last}`;
    r.getCell(1).value = { text: d.name, hyperlink: `#${s}!A1`, tooltip: "Abrir a aba" };
    r.getCell(1).font = { color: { argb: C.purple }, underline: true, bold: true };
    r.getCell(2).value = { formula: `COUNTA(${ref("C")})`, result: total };
    r.getCell(3).value = { formula: `COUNTIF(${ref("D")},"Feito")`, result: done };
    r.getCell(4).value = { formula: `COUNTIF(${ref("D")},"Em andamento")`, result: 0 };
    r.getCell(5).value = { formula: `COUNTIF(${ref("D")},"Pendente")`, result: pending };
    r.getCell(6).value = { formula: `IFERROR(C${5 + i}/(B${5 + i}-COUNTIF(${ref("D")},"Não se aplica")),0)`, result: total ? done / total : 0 };
    r.getCell(6).numFmt = "0%";
    r.height = 20;
    for (let c = 1; c <= 6; c++) {
      const cell = r.getCell(c);
      cell.fill = fill(i % 2 ? C.lilacSoft : C.white);
      cell.border = { bottom: thin() };
      cell.alignment = { vertical: "middle", horizontal: c === 1 ? "left" : "center" };
    }
  });
  const lastRow = 4 + data.length;
  if (data.length) resumo.addConditionalFormatting({ ref: `F5:F${lastRow}`, rules: [{ type: "dataBar", priority: 1, minLength: 0, maxLength: 100, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: C.lilac } }] });

  const tips = [
    "Como usar",
    "• Em cada aba, escolha o status na coluna Status (Pendente, Em andamento, Feito ou Não se aplica). A linha muda de cor sozinha.",
    "• Preencha Responsável, Prazo e Observações. Prazo vencido de item não feito fica em vermelho.",
    "• Use as setas do cabeçalho para filtrar por fase, status, formato ou responsável.",
    "• No topo de cada aba, escreva o nome e a data do evento. O progresso e este resumo atualizam sozinhos.",
  ];
  tips.forEach((t, i) => {
    const row = lastRow + 2 + i;
    resumo.mergeCells(`A${row}:F${row}`);
    const cell = resumo.getCell(`A${row}`);
    cell.value = t;
    cell.font = i === 0 ? { bold: true, color: { argb: C.ink } } : { size: 10, color: { argb: C.soft } };
    cell.alignment = { wrapText: true, vertical: "top" };
    if (i > 0) resumo.getRow(row).height = 28;
  });
  return wb;
}

export async function checklistWorkbookBlob(data, options) {
  const wb = await buildChecklistWorkbook(data, options);
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
