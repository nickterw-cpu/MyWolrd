// Valores em reais nos campos: mostra "1.345,50" e guarda "1345.5" (o que Number() entende).
export function parseMoneyText(text) {
  let t = String(text ?? "").replace(/[R$\s]/g, "");
  if (!t) return "";
  const neg = t.startsWith("-");
  t = t.replace(/-/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  t = t.replace(/[^\d.]/g, "");
  const parts = t.split(".");
  if (parts.length > 2) t = parts.slice(0, -1).join("") + "." + parts.at(-1);
  if (t === "" || t === ".") return "";
  const n = Number(t);
  return Number.isFinite(n) ? String(neg ? -n : n) : "";
}

export function formatMoneyText(value) {
  if (value === "" || value === null || value === undefined) return "";
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  return n.toLocaleString("pt-BR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
}
