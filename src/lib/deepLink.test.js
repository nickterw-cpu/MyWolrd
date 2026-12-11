import { describe, it, expect } from "vitest";
import { careerDeepLink } from "./deepLink.js";

describe("careerDeepLink", () => {
  it("abre o Playbook Profissional", () => {
    expect(careerDeepLink("carreira/playbook")).toEqual({ section: "playbook", playbookTab: null });
  });
  it("abre uma aba do Playbook de eventos", () => {
    expect(careerDeepLink("carreira/playbook/checklists")).toEqual({ section: "playbook", playbookTab: "checklists" });
    expect(careerDeepLink("carreira/playbook/comunicacao")).toEqual({ section: "playbook", playbookTab: "comunicacao" });
  });
  it("abre Planos e Oportunidades", () => {
    expect(careerDeepLink("carreira/planos")).toEqual({ section: "planos", playbookTab: null });
    expect(careerDeepLink("carreira/oportunidades/")).toEqual({ section: "oportunidades", playbookTab: null });
  });
  it("ignora rotas sem subseção ou desconhecidas", () => {
    expect(careerDeepLink("carreira")).toBeNull();
    expect(careerDeepLink("carreira/xyz")).toBeNull();
    expect(careerDeepLink("financas/playbook")).toBeNull();
    expect(careerDeepLink("carreira/playbook/xyz")).toEqual({ section: "playbook", playbookTab: null });
  });
});
