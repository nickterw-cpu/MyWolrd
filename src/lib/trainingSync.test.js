import { describe, it, expect } from "vitest";
import { diffDates, setTrainingDone, trainingDatesFromRoutines } from "./trainingSync.js";

const isTraining = (s) => s.category === "treino";
const stepDays = (s) => s.days || [];
const routines = [{ id: "r", steps: [
  { id: "t", category: "treino", days: [1], log: {} }, // terça
  { id: "x", category: "pessoal", days: [1], log: {} },
] }];

describe("treino sincronizado", () => {
  it("marcar o dia marca a etapa de treino daquele dia", () => {
    const next = setTrainingDone(routines, "2026-12-15", true, isTraining, stepDays); // terça
    expect(next[0].steps[0].log["2026-12-15"]).toBe(true);
    expect(next[0].steps[1].log["2026-12-15"]).toBeUndefined();
    expect(trainingDatesFromRoutines(next, isTraining).has("2026-12-15")).toBe(true);
    const back = setTrainingDone(next, "2026-12-15", false, isTraining, stepDays);
    expect(back[0].steps[0].log["2026-12-15"]).toBeUndefined();
  });
  it("dia sem treino na rotina não muda nada", () => {
    expect(setTrainingDone(routines, "2026-12-16", true, isTraining, stepDays)).toBe(routines);
  });
  it("diferença entre datas", () => {
    expect(diffDates({ a: true, b: true }, new Set(["b", "c"]))).toEqual({ added: ["c"], removed: ["a"] });
  });
});
