import { describe, it, expect } from "vitest";
import { FITNESS_GOAL_SEED, addFitnessGoals } from "./fitnessGoals.js";

describe("objetivos do treino", () => {
  it("tem os 4 de corpo e os 6 de alongamento", () => {
    expect(FITNESS_GOAL_SEED).toHaveLength(10);
    expect(FITNESS_GOAL_SEED.filter((g) => g.name.startsWith("Alongamento"))).toHaveLength(6);
    expect(FITNESS_GOAL_SEED.every((g) => g.status === "andamento")).toBe(true);
  });
  it("acrescenta sem apagar e sem repetir nome", () => {
    const mine = [{ id: "x", name: "Ter a barriga chapada" }];
    const once = addFitnessGoals(mine);
    expect(once.goals[0]).toBe(mine[0]);
    expect(once.added).toBe(9);
    expect(addFitnessGoals(once.goals).added).toBe(0);
  });
});
