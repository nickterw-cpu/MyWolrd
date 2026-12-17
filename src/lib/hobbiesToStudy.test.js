import { describe, expect, it } from "vitest";
import { isEducationCategory, moveEducationHobbies } from "./hobbiesToStudy.js";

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
    expect(out.areas[0].name).toBe("Educação");
    expect(out.study[0]).toMatchObject({ title: "Inglês", status: "estudando", areaId: out.areas[0].id, paymentMode: "pago", price: 120 });
    expect(out.study[0].links[0].url).toBe("https://x.com");
  });
  it("usa a área Educação que já existe", () => {
    const out = moveEducationHobbies([{ id: "h1", name: "Libras", category: "Educação" }], [], [{ id: "a1", name: "Educação" }], [], newId);
    expect(out.areas).toHaveLength(1);
    expect(out.study[0].areaId).toBe("a1");
  });
  it("sem hobbies de educação não muda nada", () => {
    const hobbies = [{ id: "h2", name: "Corrida", category: "Corpo" }];
    expect(moveEducationHobbies(hobbies, [], [], [], newId).changed).toBe(false);
  });
});
