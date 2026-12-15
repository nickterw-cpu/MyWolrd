import { describe, it, expect } from "vitest";
import { AGENDA_ROUTINES, addAgendaRoutines, updateAgendaRoutines } from "./agendaImport.js";

const stepsOn = (day) => AGENDA_ROUTINES.flatMap((r) => r.steps.filter((s) => s.days.includes(day)));
const lines = (day) => stepsOn(day).map((s) => `${s.start}-${s.end} ${s.text}`);

describe("agenda completa", () => {
  it("cria quatro rotinas: manhã, treino, dia e noite", () => {
    expect(AGENDA_ROUTINES.map((r) => r.name)).toEqual(["Agenda · Manhã", "Treino da semana (agenda)", "Agenda · Dia", "Agenda · Noite"]);
  });
  it("monta a segunda-feira como na agenda", () => {
    const seg = lines(0);
    expect(seg).toContain("08:00-09:00 Treino — Pernas/Glúteo completo (40–45 min)");
    expect(seg).toContain("09:00-09:15 Banho depois do treino (sem lavar o cabelo)");
    expect(seg).toContain("09:25-18:00 Trabalho");
    expect(seg).toContain("19:00-19:30 Podcasts IA + Radar");
    expect(seg).toContain("19:30-20:30 Segundo cérebro (1h) + Slim Facial (15 min junto)");
    expect(seg).toContain("21:05-21:15 Skincare da noite (no mínimo 30 min antes de dormir)");
    expect(seg).toContain("21:15-21:35 Organização — Quarto (20 min)");
    expect(seg).toContain("21:35-23:00 Livre");
    expect(seg).toContain("23:00- Dormir");
    expect(seg).toHaveLength(17);
  });
  it("terça tem hidratação no cabelo e quinta nutrição", () => {
    expect(lines(1)).toContain("09:00-09:40 Banho depois do treino + cabelo: Hidratação (máscara 15 min + enxaguar)");
    expect(lines(1)).toContain("09:50-18:00 Trabalho");
    expect(lines(3)).toContain("09:00-09:40 Banho depois do treino + cabelo: Nutrição (máscara 15 min + enxaguar)");
  });
  it("leitura só no fim de semana; nos dias úteis é segundo cérebro", () => {
    [0, 1, 2, 3, 4].forEach((d) => expect(lines(d).some((l) => l.includes("Leitura"))).toBe(false));
    [5, 6].forEach((d) => expect(lines(d)).toContain("19:30-20:30 Leitura complementar/opcional (no tempo livre) + Slim Facial (15 min junto)"));
    [0, 1, 2, 3, 4].forEach((d) => expect(lines(d).some((l) => l.includes("Segundo cérebro"))).toBe(true));
  });
  it("quarta e quinta não têm nada das 19h às 19h30", () => {
    [2, 3].forEach((d) => expect(stepsOn(d).some((s) => s.start === "19:00")).toBe(false));
  });
  it("sexta é presencial: acorda 6h30, treina às 18h e o banho é à noite", () => {
    const sex = lines(4);
    expect(sex).toContain("06:30- Acordar");
    expect(sex).toContain("06:30-07:30 Café da manhã + skincare da manhã + se arrumar");
    expect(sex).toContain("07:30-18:00 Trabalho presencial");
    expect(sex).toContain("18:00-18:30 Treino — Alongamento perna (30 min)");
    expect(sex).toContain("18:30-19:30 Jantar (1h)");
    expect(sex).toContain("19:30-20:00 Podcast Currículo + Contorno em V (15 min junto)");
    expect(sex).toContain("20:15-20:35 Banho (o banho do dia na sexta)");
    expect(sex).toContain("21:00-21:10 Eye Lift (10 min)");
    expect(sex).toContain("21:10-21:20 Skincare da noite (última coisa, no mínimo 30 min antes de dormir)");
    expect(sex).toContain("21:20-23:00 Livre");
    expect(sex.some((l) => l.includes("Organização"))).toBe(false);
    expect(sex.some((l) => l.startsWith("07:00"))).toBe(false);
  });
  it("sábado não tem trabalho e o cabelo é das 9h às 10h", () => {
    const sab = lines(5);
    expect(sab).toContain("09:00-10:00 Cabelo — rodízio de sábado (semana 1: lavagem acidificante · 2: máscara pigmentante · 3: recarga de queratina · 4: reposição de massa)");
    expect(sab).toContain("10:00-10:25 Banho + Skincare da manhã");
    expect(sab).toContain("10:25-18:00 Livre");
    expect(stepsOn(5).some((s) => s.category === "trabalho")).toBe(false);
  });
  it("domingo é descanso total, sem treino nem trabalho", () => {
    const dom = lines(6);
    expect(dom).toContain("08:00-18:00 Livre, descanso total");
    expect(stepsOn(6).some((s) => s.category === "treino" || s.category === "trabalho")).toBe(false);
  });
  it("cada etapa tem categoria, horário de início e texto no campo time", () => {
    AGENDA_ROUTINES.forEach((r) => r.steps.forEach((s) => {
      expect(s.category).toBeTruthy(); expect(s.start).toMatch(/^\d\d:\d\d$/); expect(s.time).toContain(s.start);
    }));
  });
  it("só o treino fica na categoria treino", () => {
    const treino = AGENDA_ROUTINES.flatMap((r) => r.steps).filter((s) => s.category === "treino");
    expect(treino.every((s) => s.text.startsWith("Treino"))).toBe(true);
    expect(treino).toHaveLength(6);
  });
  it("ids das etapas não se repetem", () => {
    const ids = AGENDA_ROUTINES.flatMap((r) => r.steps.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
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
  it("atualiza a agenda antiga no mesmo lugar e mantém as outras rotinas", () => {
    const old = [
      { id: "agenda-manha", name: "velha", steps: [] },
      { id: "x", name: "Minha rotina", steps: [] },
      { id: "agenda-noite", name: "velha", steps: [] },
    ];
    const { routines } = updateAgendaRoutines(old);
    expect(routines.map((r) => r.id)).toEqual(["agenda-manha", "x", "agenda-noite", "agenda-treino", "agenda-dia"]);
    expect(routines[0]).toBe(AGENDA_ROUTINES[0]);
    expect(routines[1]).toBe(old[1]);
  });
});
