// Procedimentos agendados → gastos previstos (8ª rodada). Idempotente: rodar de novo não muda nada.
import { financeEntriesForProcedure } from "./financeEntries.js";
import { financeLinkKey, procedureTotal } from "./procedureLink.js";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Próxima data da sessão: agendada no app, próxima do Google Agenda, datas antigas (prevista/planejada).
export function procedureNextDate(card, today) {
  const future = (date) => DATE.test(date || "") && date > today;
  // a agenda do Google manda: com sessão futura lá, a data antiga marcada no app não vale mais
  const gcal = (card.gcalSessions || []).map((session) => String(session.start || "").slice(0, 10)).filter(future).sort()[0];
  if (gcal) return gcal;
  if (future(card.scheduledDate)) return card.scheduledDate;
  if (future(card.plannedDate)) return card.plannedDate;
  if (future(card.nextExpenseDate)) return card.nextExpenseDate;
  // data do procedimento informada no futuro (ainda vai acontecer)
  if (future(card.dateDone)) return card.dateDone;
  return "";
}

const isCredit = (entry) => !!entry.cardId && (!entry.paymentMethod || entry.paymentMethod === "Crédito");
const round2 = (value) => Math.round(value * 100) / 100;

// convertExisting: regra 1 (vinculados agendado/pendente → previsto) só no primeiro carregamento;
// depois disso, um lançamento efetivado como agendado não volta a previsto.
// reportMissingDate: lista no relatório os procedimentos com valor, ainda a fazer, sem data de sessão futura.
// "Registrar em Finanças" só deixa o procedimento de fora quando foi desmarcado por você (financeOptOut):
// a ficha antiga gravava "desmarcado" sozinha ao abrir um card sem vínculo.
export function reprocessProcedurePlanned(beauty, finance, { today, newId, creditCards = [], convertExisting = true, reportMissingDate = false }) {
  const cards = Array.isArray(beauty) ? beauty : [];
  let list = Array.isArray(finance) ? finance : [];
  const report = { converted: [], created: [], skipped: [], linked: [] };
  let beautyChanged = false;
  let financeChanged = false;
  const nextBeauty = cards.map((card) => {
    if (!card || card.archived) return card;
    const status = String(card.procStatus || "").toLowerCase();
    if (status === "nunca" || status.startsWith("paus")) return card;
    const next = procedureNextDate(card, today);
    if (!next) {
      if (reportMissingDate && !card.financeLink?.key && !card.financeOptOut && procedureTotal(card) > 0
        && ["quero", "comecei", "novamente"].includes(status)) {
        report.skipped.push({ id: card.id, name: card.name || "Sem nome", reason: "sem data de sessão futura" });
      }
      return card;
    }
    if (card.financeLink?.key) {
      if (!convertExisting) {
        const entries = list.filter((entry) => financeLinkKey(entry) === card.financeLink.key && entry.status !== "cancelado");
        if (entries.length) {
          report.linked.push({ id: card.id, name: card.name || "Sem nome", date: next,
            amount: round2(entries.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)),
            status: [...new Set(entries.map((entry) => entry.status || "pago"))].join(", ") });
        }
        return card;
      }
      // 1) vinculado: lançamentos futuros ainda "agendado/pendente" passam a previsto
      const ids = new Set(list.filter((entry) => financeLinkKey(entry) === card.financeLink.key
        && ["agendado", "pendente"].includes(entry.status) && entry.date > today
        && !(isCredit(entry) && (entry.installmentGroup?.purchaseDate || entry.date) <= today)).map((entry) => entry.id));
      if (!ids.size) return card;
      const amount = list.filter((entry) => ids.has(entry.id)).reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);
      list = list.map((entry) => (ids.has(entry.id) ? { ...entry, status: "previsto" } : entry));
      financeChanged = true;
      report.converted.push({ id: card.id, name: card.name || "Sem nome", date: next, amount: round2(amount) });
      return card;
    }
    if (card.financeOptOut) {
      report.skipped.push({ id: card.id, name: card.name || "Sem nome", reason: "\"Registrar em Finanças\" desmarcado por você" });
      return card;
    }
    if (!(procedureTotal(card) > 0)) {
      report.skipped.push({ id: card.id, name: card.name || "Sem nome", reason: "sem valor informado" });
      return card;
    }
    // 2) sem vínculo: cria o lançamento previsto na data da próxima sessão
    const mode = Number(card.plannedSessions) > 1 && card.financeMode === "sessions" ? "sessions" : "total";
    const settings = { paymentMethod: "Pix", ...(card.financeSettings || {}) };
    const dated = { ...card, scheduledDate: next, dateDone: "" };
    const generated = financeEntriesForProcedure(dated, { mode, settings, creditCards, today, newId });
    list = [...generated.entries, ...list];
    financeChanged = true;
    beautyChanged = true;
    report.created.push({ id: card.id, name: card.name || "Sem nome", date: next, amount: procedureTotal(card) });
    return { ...card, financeLink: generated.link, financeRegister: true };
  });
  return {
    beauty: beautyChanged ? nextBeauty : beauty,
    finance: financeChanged ? list : finance,
    cards: creditCards,
    report,
    changed: beautyChanged || financeChanged,
  };
}

// Data mudada no Google Agenda: o card e o gasto previsto acompanham a próxima sessão da agenda.
// Só mexe no que ainda é previsto (nada pago muda de data) e em lançamento único (parcelas e sessões têm datas próprias).
export function followAgendaDates(beauty, finance, today) {
  const cards = Array.isArray(beauty) ? beauty : [];
  let list = Array.isArray(finance) ? finance : [];
  let beautyChanged = false;
  let financeChanged = false;
  const nextBeauty = cards.map((card) => {
    if (!card || card.archived) return card;
    const gcalDates = (card.gcalSessions || []).map((session) => String(session.start || "").slice(0, 10)).filter((date) => DATE.test(date));
    const next = gcalDates.filter((date) => date >= today).sort()[0];
    if (!next) return card;
    let result = card;
    if (card.scheduledDate && card.scheduledDate >= today && card.scheduledDate !== next && !gcalDates.includes(card.scheduledDate)) {
      result = { ...card, scheduledDate: next };
      beautyChanged = true;
    }
    const key = card.financeLink?.key;
    if (key && !(card.dateDone && card.dateDone >= today)) {
      const linked = list.filter((entry) => financeLinkKey(entry) === key);
      if (linked.length === 1 && !linked[0].installmentGroup && linked[0].status === "previsto"
        && linked[0].date && linked[0].date >= today && linked[0].date !== next && !gcalDates.includes(linked[0].date)) {
        list = list.map((entry) => (entry.id === linked[0].id ? { ...entry, date: next } : entry));
        financeChanged = true;
      }
    }
    return result;
  });
  return { beauty: beautyChanged ? nextBeauty : beauty, finance: financeChanged ? list : finance, changed: beautyChanged || financeChanged };
}
