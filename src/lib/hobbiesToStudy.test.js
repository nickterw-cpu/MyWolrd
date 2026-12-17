import { describe, expect, it } from "vitest";
import { isEducationCategory, moveEducationHobbies, segmentHobbyCourses } from "./hobbiesToStudy.js";

let n = 0;
const newId = () => `id${++n}`;

describe("moveEducationHobbies", () => {
  it("reconhece a categoria Educação pelo id ou pelo nome", () => {
    expect(isEducationCategory("Educação")).toBe(true);
    expect(isEducationCategory("c9", [{ id: "c9", name: "Educacional" }])).toBe(true);
    expect(isEducationCategory("Corpo")).toBe(false);
  });
  it("move os hobbies de educação para Estudos e tira de Hobbies", () => {
    const hobbies = [
      { id: "h1", name: "Inglês", category: "Educação", status: "praticando", link: "https://x.com", cost: 120, notes: "aulas" },
      { id: "h2", name: "Corrida", category: "Corpo" },
    ];
    const out = moveEducationHobbies(hobbies, [], [], [], newId);
    expect(out.hobbies.map((h) => h.id)).toEqual(["h2"]);
    expect(out.areas).toHaveLength(1);
    expect(out.areas[0].name).toBe("Idiomas");
    expect(out.study[0]).toMatchObject({ title: "Inglês", status: "estudando", areaId: out.areas[0].id, paymentMode: "pago", price: 120 });
    expect(out.study[0].links[0].url).toBe("https://x.com");
  });
  it("cada curso vai para a sua área: a que já existe, a do assunto ou uma nova com o nome do curso", () => {
    const areas = [{ id: "a1", name: "Marketing" }, { id: "a2", name: "Educação" }];
    const out = moveEducationHobbies([
      { id: "h1", name: "Curso de tráfego pago", category: "Educação" },
      { id: "h2", name: "Libras", category: "Educação" },
      { id: "h3", name: "Cerâmica", category: "Educação" },
    ], [], areas, [], newId);
    const areaName = (c) => out.areas.find((a) => a.id === c.areaId).name;
    expect(out.study.map(areaName)).toEqual(["Marketing", "Idiomas", "Cerâmica"]);
  });
  it("conserta os que ficaram em Educação e tira a área vazia", () => {
    const areas = [{ id: "e", name: "Educação" }, { id: "d", name: "Design" }];
    const study = [{ id: "c1", title: "Figma do zero", areaId: "e", fromHobby: "h1" }, { id: "c2", title: "Inglês", areaId: "e", fromHobby: "h2" }, { id: "c3", title: "Outro", areaId: "d" }];
    const out = segmentHobbyCourses(study, areas, newId);
    expect(out.areas.map((a) => a.name)).toEqual(["Design", "Idiomas"]);
    expect(out.study[0].areaId).toBe("d");
    expect(out.study[2]).toBe(study[2]);
  });
  it("sem hobbies de educação não muda nada", () => {
    const hobbies = [{ id: "h2", name: "Corrida", category: "Corpo" }];
    expect(moveEducationHobbies(hobbies, [], [], [], newId).changed).toBe(false);
  });
});
