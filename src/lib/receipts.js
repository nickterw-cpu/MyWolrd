// Recebimentos previstos (Finanças > Planejamento): datas do mês, lançamento correspondente e o que falta confirmar.

// Data do recebimento no mês "AAAA-MM" ("" se não cai nesse mês).
export function receiptDateFor(receipt, month) {
  if (!receipt?.date) return "";
  if (receipt.frequency !== "mensal") return receipt.date.slice(0, 7) === month ? receipt.date : "";
  if (month < receipt.date.slice(0, 7)) return "";
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return `${month}-${String(Math.min(Number(receipt.date.slice(8, 10)), lastDay)).padStart(2, "0")}`;
}

// Lançamento de entrada que corresponde ao recebimento (registrado pelo Planejamento ou mesmo dia e valor).
export function findReceiptIncome(finance, receipt, month, date) {
  return (Array.isArray(finance) ? finance : []).find((t) => t && t.type === "entrada" && t.status !== "cancelado"
    && ((t.sourceRef?.type === "receiptSchedule" && t.sourceRef.sourceId === receipt.id && t.sourceRef.eventId === month)
      || (t.date === date && Number(t.amount) === Number(receipt.amount)))) || null;
}

const isPaid = (t) => !!t && (!t.status || t.status === "pago");

// Recebimentos do mês de `today` cuja data já chegou e que ainda não estão como recebidos.
export function pendingReceipts(plan, finance, today) {
  const month = String(today).slice(0, 7);
  const receipts = Array.isArray(plan?.receipts) ? plan.receipts : [];
  return receipts.map((receipt) => {
    const date = receiptDateFor(receipt, month);
    if (!date || date > today) return null;
    const transaction = findReceiptIncome(finance, receipt, month, date);
    return isPaid(transaction) ? null : { receipt, date, month, transaction };
  }).filter(Boolean);
}

// Confirma: marca o lançamento existente como pago ou cria o lançamento de entrada (uma vez só).
export function confirmReceipt(finance, { receipt, date, month, transaction }) {
  const list = Array.isArray(finance) ? finance : [];
  if (transaction && list.some((t) => t.id === transaction.id)) {
    return list.map((t) => (t.id === transaction.id ? { ...t, status: "pago", date: t.date || date } : t));
  }
  const id = `income:${receipt.id}:${month}`;
  if (list.some((t) => t.id === id)) return list;
  return [...list, {
    id, type: "entrada", category: "Recebimentos", desc: receipt.description, amount: Number(receipt.amount), date, status: "pago",
    sourceRef: { type: "receiptSchedule", sourceId: receipt.id, eventId: month }, sourceLabel: receipt.description,
  }];
}
