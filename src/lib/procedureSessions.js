// Sessões futuras de um procedimento: marcada no app (scheduledDate) ou vinda do Google Agenda (gcalSessions).
// É a única regra usada pelo alerta "Para marcar", pela bolinha do card e por "Próximas sessões".

function gcalTime(start) {
  const match = String(start || "").match(/T(\d{2}:\d{2})/);
  return match ? match[1] : "";
}

export function procedureFutureSessions(b, today) {
  const list = [];
  if (b?.scheduledDate && b.scheduledDate >= today) list.push({ date: b.scheduledDate, time: b.scheduledTime || "", fromGoogle: false });
  (b?.gcalSessions || []).forEach((session) => {
    const date = String(session.start || "").slice(0, 10);
    if (date && date >= today) list.push({ date, time: session.allDay ? "" : gcalTime(session.start), fromGoogle: true });
  });
  return list.sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
}

export function procedureHasFutureSession(b, today) {
  return procedureFutureSessions(b, today).length > 0;
}

export function procedureNextSession(b, today) {
  return procedureFutureSessions(b, today)[0] || null;
}
