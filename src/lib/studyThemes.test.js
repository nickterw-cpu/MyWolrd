import { describe, it, expect } from "vitest";
import { guessCourseTheme, organizeCourseThemes } from "./studyThemes.js";

describe("temas dos estudos", () => {
  it("adivinha pelo nome, descrição ou área", () => {
    expect(guessCourseTheme({ title: "Figma do zero" })).toBe("Design");
    expect(guessCourseTheme({ title: "Curso de CRM" })).toBe("Marketing");
    expect(guessCourseTheme({ title: "Reportagem investigativa" })).toBe("Jornalismo");
    expect(guessCourseTheme({ title: "Power BI" })).toBe("Dados");
    expect(guessCourseTheme({ title: "Oratória" })).toBe("Comunicação");
    expect(guessCourseTheme({ title: "Módulo 1" }, "Marketing digital")).toBe("Marketing");
  });
  it("sem palavra conhecida, usa o nome da área como tema novo", () => {
    const { study, themes, changed } = organizeCourseThemes(
      [{ id: "1", title: "Módulo 1", areaId: "a" }, { id: "2", title: "Já tem", theme: "Design", areaId: "a" }],
      [{ id: "a", name: "Moda" }], undefined);
    expect(changed).toBe(1);
    expect(study[0].theme).toBe("Moda");
    expect(study[1].theme).toBe("Design");
    expect(themes).toContain("Moda");
    expect(themes).toContain("Marketing");
  });
  it("não mexe em quem já tem tema", () => {
    const list = [{ id: "1", title: "Figma", theme: "Outro" }];
    expect(organizeCourseThemes(list, [], ["Outro"]).study).toBe(list);
  });
});
