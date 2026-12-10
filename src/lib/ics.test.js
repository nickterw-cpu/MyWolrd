// Fuso fixo de São Paulo para os testes não dependerem da máquina.
process.env.TZ = "America/Sao_Paulo";
import { describe, expect, it } from "vitest";
import { calendarRefreshDue, parseICS } from "./ics.js";

const NOW = new Date(2026, 11, 10, 12, 0);
const cal = (...events) => ["BEGIN:VCALENDAR", ...events.flatMap((e) => ["BEGIN:VEVENT", ...e, "END:VEVENT"]), "END:VCALENDAR"].join("\r\n");
const parse = (text) => parseICS(text, { now: NOW });

describe("leitura do .ics do Google Agenda", () => {
  it("evento no fuso de São Paulo fica no horário certo", () => {
    const [e] = parse(cal(["UID:a", "SUMMARY:Reunião", "DTSTART;TZID=America/Sao_Paulo:20261215T100000", "DTEND;TZID=America/Sao_Paulo:20261215T110000"]));
    expect(e).toMatchObject({ t: "Reunião", s: "2026-12-15T10:00", e: "2026-12-15T11:00" });
  });

  it("evento criado por integração em UTC (TZID=UTC) é convertido para o horário local", () => {
    const [e] = parse(cal(["UID:b", "SUMMARY:Agente", "DTSTART;TZID=UTC:20261215T130000", "DTEND;TZID=UTC:20261215T140000"]));
    expect(e).toMatchObject({ s: "2026-12-15T10:00", e: "2026-12-15T11:00" });
  });

  it("evento em outro fuso (Nova York) é convertido", () => {
    const [e] = parse(cal(["UID:c", "SUMMARY:NY", "DTSTART;TZID=America/New_York:20261215T080000", "DTEND;TZID=America/New_York:20261215T090000"]));
    expect(e.s).toBe("2026-12-15T10:00");
  });

  it("horário com Z (UTC) continua funcionando", () => {
    const [e] = parse(cal(["UID:d", "SUMMARY:Z", "DTSTART:20261215T130000Z", "DTEND:20261215T133000Z"]));
    expect(e).toMatchObject({ s: "2026-12-15T10:00", e: "2026-12-15T10:30" });
  });

  it("evento que perto da meia-noite UTC cai no dia anterior aqui", () => {
    const [e] = parse(cal(["UID:e", "SUMMARY:Tarde", "DTSTART;TZID=UTC:20261216T013000", "DTEND;TZID=UTC:20261216T020000"]));
    expect(e.s).toBe("2026-12-15T22:30");
  });

  it("evento sem DTEND usa DURATION", () => {
    const [e] = parse(cal(["UID:f", "SUMMARY:Dur", "DTSTART:20261215T130000Z", "DURATION:PT1H30M"]));
    expect(e.e).toBe("2026-12-15T11:30");
  });

  it("fuso desconhecido não some com o evento (usa o horário como está)", () => {
    const [e] = parse(cal(["UID:g", "SUMMARY:Outlook", "DTSTART;TZID=E. South America Standard Time:20261215T100000", "DTEND;TZID=E. South America Standard Time:20261215T110000"]));
    expect(e.s).toBe("2026-12-15T10:00");
  });

  it("dia inteiro continua igual", () => {
    const [e] = parse(cal(["UID:h", "SUMMARY:Feriado", "DTSTART;VALUE=DATE:20261225", "DTEND;VALUE=DATE:20261226"]));
    expect(e).toMatchObject({ ad: true, s: "2026-12-25", e: "2026-12-26" });
  });

  it("recorrência semanal em UTC respeita o fuso e as exclusões (EXDATE com TZID)", () => {
    const events = parse(cal(["UID:r", "SUMMARY:Semanal", "DTSTART;TZID=UTC:20261214T130000", "DTEND;TZID=UTC:20261214T140000",
      "RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=3", "EXDATE;TZID=UTC:20261221T130000"]));
    expect(events.map((e) => e.s)).toEqual(["2026-12-14T10:00", "2026-12-28T10:00"]);
  });

  it("ocorrência alterada (RECURRENCE-ID com TZID) substitui a original", () => {
    const events = parse(cal(
      ["UID:o", "SUMMARY:Aula", "DTSTART;TZID=UTC:20261214T130000", "DTEND;TZID=UTC:20261214T140000", "RRULE:FREQ=WEEKLY;COUNT=2"],
      ["UID:o", "SUMMARY:Aula (mudou)", "RECURRENCE-ID;TZID=UTC:20261221T130000", "DTSTART;TZID=UTC:20261222T130000", "DTEND;TZID=UTC:20261222T140000"],
    ));
    expect(events.map((e) => `${e.s} ${e.t}`)).toEqual(["2026-12-14T10:00 Aula", "2026-12-22T10:00 Aula (mudou)"]);
  });

  it("cancelados não aparecem", () => {
    expect(parse(cal(["UID:x", "SUMMARY:Cancelado", "STATUS:CANCELLED", "DTSTART:20261215T130000Z"]))).toEqual([]);
  });
});

describe("quando atualizar a agenda sozinho", () => {
  const MIN = 60 * 1000;
  it("atualiza se nunca atualizou ou se passou o intervalo", () => {
    expect(calendarRefreshDue(0, Date.now())).toBe(true);
    expect(calendarRefreshDue(1000, 1000 + 2 * MIN)).toBe(true);
  });
  it("não repete em menos de 2 minutos", () => {
    expect(calendarRefreshDue(1000, 1000 + MIN)).toBe(false);
  });
});
