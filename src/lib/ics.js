// Leitura do arquivo .ics do Google Agenda (endereço secreto iCal).
// Converte cada evento para o horário local do aparelho, respeitando o fuso (TZID) de cada evento:
// eventos criados por integrações/agentes costumam vir em UTC ou em outro fuso.

export function gcalLocalStr(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export function gcalDateStr(d) { return gcalLocalStr(d).slice(0, 10); }

export function findMeetLink(text) {
  const m = (text || "").match(/https:\/\/meet\.google\.com\/[a-z0-9-]+/i);
  return m ? m[0] : "";
}

// ---------- fusos horários
const tzFormatters = new Map();
function tzFormatter(tz) {
  if (!tzFormatters.has(tz)) {
    let f = null;
    try {
      f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch { f = null; } // fuso desconhecido (ex.: nomes do Outlook)
    tzFormatters.set(tz, f);
  }
  return tzFormatters.get(tz);
}
// diferença (ms) entre o relógio no fuso `tz` e UTC, num instante
function tzOffset(ms, f) {
  const parts = Object.fromEntries(f.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  return asUtc - (ms - (ms % 1000));
}
function zonedToDate(y, mo, d, h, mi, s, tz) {
  const f = tz && tzFormatter(tz);
  if (!f) return new Date(y, mo - 1, d, h, mi, s); // sem fuso válido: usa o horário como está
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  const off1 = tzOffset(guess, f);
  let t = guess - off1;
  const off2 = tzOffset(t, f);
  if (off2 !== off1) t = guess - off2;
  return new Date(t);
}

function paramsOf(head) {
  const out = {};
  head.split(";").slice(1).forEach((kv) => {
    const i = kv.indexOf("=");
    if (i > 0) out[kv.slice(0, i).toUpperCase()] = kv.slice(i + 1).replace(/^"|"$/g, "");
  });
  return out;
}

export function parseICSDate(value, params = {}) {
  const v = (value || "").trim();
  if (/^\d{8}$/.test(v)) return { str: `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`, allDay: true, date: new Date(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8)) };
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (!m) return null;
  const [y, mo, d, h, mi, s] = [+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] || 0)];
  const date = m[7] ? new Date(Date.UTC(y, mo - 1, d, h, mi, s)) : zonedToDate(y, mo, d, h, mi, s, params.TZID);
  return { str: gcalLocalStr(date), allDay: false, date };
}

// DURATION (ex.: PT1H30M, P1D)
function parseDuration(v) {
  const m = (v || "").match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!m) return 0;
  const ms = (((+m[2] || 0) * 7 + (+m[3] || 0)) * 86400 + (+m[4] || 0) * 3600 + (+m[5] || 0) * 60 + (+m[6] || 0)) * 1000;
  return m[1] === "-" ? -ms : ms;
}

export function expandRRule(rule, startDate, exdates, windowStart, windowEnd) {
  const parts = {};
  rule.split(";").forEach((kv) => { const [k, v] = kv.split("="); if (k) parts[k.toUpperCase()] = v; });
  const freq = parts.FREQ;
  const interval = Math.max(1, Number(parts.INTERVAL) || 1);
  const count = parts.COUNT ? Number(parts.COUNT) : null;
  let until = null;
  if (parts.UNTIL) { const u = parseICSDate(parts.UNTIL); until = u ? u.date : null; if (until && parts.UNTIL.length === 8) until = new Date(until.getTime() + 86399000); }
  const dayMap = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 0 };
  const byday = (parts.BYDAY || "").split(",").map((x) => dayMap[x.replace(/[^A-Z]/g, "")]).filter((x) => x !== undefined);
  const out = [];
  const ex = new Set(exdates);
  let emitted = 0, guard = 0;
  const push = (d) => {
    if (until && d > until) return false;
    if (count && emitted >= count) return false;
    emitted++;
    if (d >= windowStart && d <= windowEnd && !ex.has(gcalLocalStr(d))) out.push(new Date(d));
    return true;
  };
  const cur = new Date(startDate);
  if (freq === "DAILY") {
    while (guard++ < 4000 && cur <= windowEnd) { if (!push(cur)) break; cur.setDate(cur.getDate() + interval); }
  } else if (freq === "WEEKLY") {
    const days = byday.length ? byday : [startDate.getDay()];
    const weekStart = new Date(startDate); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    while (guard++ < 1000 && weekStart <= windowEnd) {
      for (const wd of [...days].sort((a, b) => a - b)) {
        const d = new Date(weekStart); d.setDate(d.getDate() + wd);
        d.setHours(startDate.getHours(), startDate.getMinutes(), 0, 0);
        if (d < startDate) continue;
        if (!push(d)) return out;
      }
      weekStart.setDate(weekStart.getDate() + 7 * interval);
    }
  } else if (freq === "MONTHLY") {
    while (guard++ < 400 && cur <= windowEnd) { if (!push(cur)) break; cur.setMonth(cur.getMonth() + interval); }
  } else if (freq === "YEARLY") {
    while (guard++ < 100 && cur <= windowEnd) { if (!push(cur)) break; cur.setFullYear(cur.getFullYear() + interval); }
  } else {
    push(cur);
  }
  return out;
}

let fallbackSeq = 0;
export function parseICS(text, { now = new Date() } = {}) {
  const lines = (text || "").replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "").split(/\r?\n/);
  const raw = [];
  let cur = null;
  lines.forEach((line) => {
    if (line === "BEGIN:VEVENT") { cur = { ex: [] }; return; }
    if (line === "END:VEVENT") { if (cur) raw.push(cur); cur = null; return; }
    if (!cur) return;
    const idx = line.indexOf(":");
    if (idx < 0) return;
    const head = line.slice(0, idx), value = line.slice(idx + 1);
    const name = head.split(";")[0].toUpperCase();
    const params = paramsOf(head);
    const unesc = (v) => v.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
    if (name === "SUMMARY") cur.t = unesc(value);
    else if (name === "DTSTART") cur.start = parseICSDate(value, params);
    else if (name === "DTEND") cur.end = parseICSDate(value, params);
    else if (name === "DURATION") cur.duration = parseDuration(value);
    else if (name === "LOCATION") cur.loc = unesc(value);
    else if (name === "DESCRIPTION") cur.desc = unesc(value);
    else if (name === "RRULE") cur.rrule = value;
    else if (name === "EXDATE") value.split(",").forEach((x) => { const d = parseICSDate(x, params); if (d) cur.ex.push(d.allDay ? d.str + "T00:00" : d.str); });
    else if (name === "UID") cur.uid = value;
    else if (name === "STATUS") cur.status = value;
    else if (name === "URL") cur.url = value;
    else if (name === "RECURRENCE-ID") cur.recId = parseICSDate(value, params);
  });
  const wStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
  const wEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 365);
  const overridden = new Set(raw.filter((r) => r.recId && r.uid).map((r) => r.uid + "|" + gcalDateStr(r.recId.date)));
  const events = [];
  raw.forEach((r) => {
    if (!r.start || r.status === "CANCELLED") return;
    const dur = r.end ? r.end.date.getTime() - r.start.date.getTime() : (r.duration || 0);
    const base = { t: r.t || "(sem título)", ad: r.start.allDay, loc: r.loc || "", meet: findMeetLink((r.desc || "") + " " + (r.loc || "")), url: r.url || "", uid: r.uid || "", rec: !!(r.rrule || r.recId) };
    const make = (d, i) => {
      const s = r.start.allDay ? gcalDateStr(d) : gcalLocalStr(d);
      const e = r.start.allDay ? gcalDateStr(new Date(d.getTime() + (dur || 86400000))) : gcalLocalStr(new Date(d.getTime() + dur));
      return { ...base, id: (r.uid || `sem-uid-${++fallbackSeq}`) + "_" + i + "_" + s, s, e };
    };
    if (r.rrule && !r.recId) {
      const occ = expandRRule(r.rrule, r.start.date, r.ex, wStart, wEnd);
      occ.forEach((d, i) => { if (!(r.uid && overridden.has(r.uid + "|" + gcalDateStr(d)))) events.push(make(d, i)); });
    } else if (r.start.date >= wStart && r.start.date <= wEnd) {
      events.push(make(r.start.date, 0));
    }
  });
  return events.sort((a, b) => a.s.localeCompare(b.s));
}

// Atualização automática: ao abrir, ao voltar para o app e a cada poucos minutos,
// sem repetir em menos de 2 minutos.
export const CALENDAR_REFRESH_MIN_GAP_MS = 2 * 60 * 1000;
export const CALENDAR_REFRESH_EVERY_MS = 5 * 60 * 1000;
export function calendarRefreshDue(lastAtMs, nowMs, minGapMs = CALENDAR_REFRESH_MIN_GAP_MS) {
  return !lastAtMs || nowMs - lastAtMs >= minGapMs;
}
