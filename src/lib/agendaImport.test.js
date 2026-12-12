import { describe, it, expect } from "vitest";
import { AGENDA_ROUTINES, addAgendaRoutines } from "./agendaImport.js";

const stepsOn = (day) => AGENDA_ROUTINES.flatMap((r) => r.steps.filter((s) => s.days.includes(day)));

describe("agenda completa", () => {
  it("cria quatro rotinas: manhã, treino, dia e noite", () => {
    expect(AGENDA_ROUTINES.map((r) => r.name)).toEqual(["Agenda · Manhã", "Treino da semana (agenda)", "Agenda · Dia", "Agenda · Noite"]);
  });
  it("monta a segunda-feira como na agenda", () => {
    const seg = stepsOn(0).map((s) => `${s.start}-${s.end} ${s.text}`);
    expect(seg).toContain("08:00-09:00 Treino — Pernas/Glúteo completo (40–45 min)");
    expect(seg).toContain("09:00-09:40 Banho depois do treino + cabelo: Hidratação (máscara 15 min + enxaguar)");
    expect(seg).toContain("09:50-18:00 Trabalho");
    expect(seg).toContain("19:00-19:30 Podcasts IA + Radar");
    expect(seg).toContain("21:00-21:20 Organização — Quarto");
    expect(seg).toContain("23:00- Dormir");
    expect(seg).toHaveLength(17);
  });
  it("domingo não tem trabalho e o treino é descanso", () => {
    const dom = stepsOn(6).map((s) => s.text);
    expect(dom).toContain("Livre, sem trabalho");
    expect(dom).toContain("Treino — Descanso total");
    expect(dom).not.toContain("Trabalho");
  });
  it("cada etapa tem categoria, horário de início e texto no campo time", () => {
    AGENDA_ROUTINES.forEach((r) => r.steps.forEach((s) => {
      expect(s.category).toBeTruthy(); expect(s.start).toMatch(/^\d\d:\d\d$/); expect(s.time).toContain(s.start);
    }));
  });
  it("só o treino fica na categoria treino", () => {
    const treino = AGENDA_ROUTINES.flatMap((r) => r.steps).filter((s) => s.category === "treino");
    expect(treino.every((s) => s.text.startsWith("Treino"))).toBe(true);
    expect(treino).toHaveLength(7);
  });
  it("adiciona sem apagar nada e não duplica", () => {
    const mine = [{ id: "x", name: "Minha rotina", steps: [] }];
    const once = addAgendaRoutines(mine);
    expect(once.changed).toBe(true);
    expect(once.routines[0]).toBe(mine[0]);
    expect(once.routines).toHaveLength(5);
    const twice = addAgendaRoutines(once.routines);
    expect(twice.changed).toBe(false);
    expect(twice.routines).toHaveLength(5);
  });
});
