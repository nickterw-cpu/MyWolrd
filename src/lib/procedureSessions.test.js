import { describe, expect, it } from "vitest";
import { procedureHasFutureSession, procedureNextSession } from "./procedureSessions.js";

const today = "2026-12-03";

describe("procedureHasFutureSession", () => {
  it("sem nenhuma sessão: não tem sessão futura", () => {
    expect(procedureHasFutureSession({ name: "Lash Lifting" }, today)).toBe(false);
  });
  it("sessão marcada no app hoje ou depois conta", () => {
    expect(procedureHasFutureSession({ scheduledDate: "2026-12-10" }, today)).toBe(true);
    expect(procedureHasFutureSession({ scheduledDate: today }, today)).toBe(true);
  });
  it("sessão do app que já passou não conta", () => {
    expect(procedureHasFutureSession({ scheduledDate: "2026-11-30" }, today)).toBe(false);
  });
  it("sessão do Google Agenda futura conta, passada não", () => {
    expect(procedureHasFutureSession({ gcalSessions: [{ key: "k", start: "2026-12-05T10:00" }] }, today)).toBe(true);
    expect(procedureHasFutureSession({ gcalSessions: [{ key: "k", start: "2026-11-05T10:00" }] }, today)).toBe(false);
  });
});

describe("procedureNextSession", () => {
  it("devolve a sessão mais próxima entre app e agenda, com horário", () => {
    const b = { scheduledDate: "2026-12-20", scheduledTime: "09:00", gcalSessions: [{ key: "k", start: "2026-12-05T14:30" }] };
    expect(procedureNextSession(b, today)).toEqual({ date: "2026-12-05", time: "14:30", fromGoogle: true });
  });
  it("sem sessão futura devolve null", () => {
    expect(procedureNextSession({ scheduledDate: "2026-11-01" }, today)).toBeNull();
  });
});
