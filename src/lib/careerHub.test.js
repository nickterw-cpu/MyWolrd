import { describe, expect, it } from "vitest";
import {
  addChecklistItem, checklistProgress, daysUntil, defaultCareerHub, normalizeCareerHub, removeChecklistItem, resetChecklist,
  sortOpportunities, toggleChecklistItem,
} from "./careerHub.js";

describe("carreira: dados iniciais", () => {
  it("começa com os 4 planos, oportunidades e o checklist geral + específicos", () => {
    const hub = normalizeCareerHub(null);
    expect(hub.plans.map((p) => p.level)).toEqual(["principal", "segundo", "b", "b"]);
    expect(hub.checklists.map((c) => c.id)).toEqual(["geral", "almier", "show", "feira", "ingresso"]);
    expect(hub.checklists.find((c) => c.id === "geral").group).toBe("geral");
    expect(hub.opportunities.every((o) => hub.plans.some((p) => p.id === o.planId))).toBe(true);
  });
  it("ids dos itens são únicos", () => {
    const ids = defaultCareerHub().checklists.flatMap((c) => c.sections.flatMap((s) => s.items.map((i) => i.id)));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("mantém o que já foi salvo", () => {
    const saved = { plans: [{ id: "x", title: "Meu", level: "b" }], opportunities: [], checklists: [], driveLink: "https://drive" };
    expect(normalizeCareerHub(saved)).toEqual({ ...saved, templatesVersion: 2 });
  });
});

describe("checklists", () => {
  const hub = defaultCareerHub();
  const first = hub.checklists[0].sections[0];
  it("marca, conta o progresso e zera", () => {
    const marked = toggleChecklistItem(hub, "geral", first.items[0].id);
    expect(checklistProgress(marked.checklists[0]).done).toBe(1);
    expect(checklistProgress(marked.checklists[1]).done).toBe(0);
    expect(checklistProgress(resetChecklist(marked, "geral").checklists[0]).done).toBe(0);
  });
  it("adiciona e remove item numa seção", () => {
    const added = addChecklistItem(hub, "geral", first.id, "  Levar adaptador  ", "novo");
    expect(added.checklists[0].sections[0].items.at(-1)).toEqual({ id: "novo", text: "Levar adaptador", done: false });
    expect(addChecklistItem(hub, "geral", first.id, "   ", "x")).toBe(hub);
    const removed = removeChecklistItem(added, "geral", "novo");
    expect(removed.checklists[0].sections[0].items.some((i) => i.id === "novo")).toBe(false);
  });
});

describe("oportunidades", () => {
  it("conta os dias até o prazo", () => {
    expect(daysUntil("2026-12-14", "2026-12-10")).toBe(4);
    expect(daysUntil("", "2026-12-10")).toBe(null);
  });
  it("ordena: prazo mais próximo primeiro, sem prazo depois, encerradas e vencidas no fim", () => {
    const list = [
      { id: "sem", deadline: "", status: "De olho" },
      { id: "enc", deadline: "2026-12-20", status: "Encerrada" },
      { id: "longe", deadline: "2027-01-18", status: "De olho" },
      { id: "perto", deadline: "2026-12-14", status: "Inscrita" },
      { id: "vencida", deadline: "2026-12-01", status: "De olho" },
    ];
    expect(sortOpportunities(list, "2026-12-10").map((o) => o.id)).toEqual(["perto", "longe", "sem", "enc", "vencida"]);
  });
});

describe("nome Omie", () => {
  it("o modelo padrão se chama só Omie", () => {
    const c = defaultCareerHub().checklists.find((x) => x.id === "almier");
    expect(c.name).toBe("Omie");
  });
  it.each(["Almier – feira como expositora", "Omier – feira como expositora"])("corrige '%s' em dados já salvos sem perder marcações", (oldName) => {
    const saved = defaultCareerHub();
    saved.checklists = saved.checklists.map((c) => (c.id === "almier" ? { ...c, name: oldName, sections: c.sections.map((s, i) => (i === 0 ? { ...s, items: s.items.map((it, j) => (j === 0 ? { ...it, done: true } : it)) } : s)) } : c));
    const c = normalizeCareerHub(saved).checklists.find((x) => x.id === "almier");
    expect(c.name).toBe("Omie");
    expect(c.sections[0].items[0].done).toBe(true);
  });
});

import GERAL_V1 from "./fixtures/geral-v1.json";

describe("checklist geral ampliado (só adiciona)", () => {
  const geral = (hub) => hub.checklists.find((c) => c.id === "geral");
  const allItems = (c) => c.sections.flatMap((s) => s.items);

  it("mantém os 55 itens originais com o mesmo id, texto e ordem relativa", () => {
    const items = allItems(geral(defaultCareerHub()));
    const v1 = GERAL_V1.flatMap((s) => s.items);
    expect(v1).toHaveLength(55);
    const kept = items.filter((i) => v1.some(([id]) => id === i.id)).map((i) => [i.id, i.text]);
    expect(kept).toEqual(v1);
  });

  it("mantém as 10 seções originais com o mesmo id e título", () => {
    const secs = geral(defaultCareerHub()).sections.map((s) => [s.id, s.title]);
    for (const s of GERAL_V1) expect(secs).toContainEqual([s.id, s.title]);
  });

  it("passa de 100 itens e tem seções de comunicação interna, imprensa e convidados", () => {
    const g = geral(defaultCareerHub());
    expect(allItems(g).length).toBeGreaterThan(100);
    const titles = g.sections.map((s) => s.title).join(" | ");
    expect(titles).toMatch(/Comunicação interna/);
    expect(titles).toMatch(/Imprensa/);
    expect(titles).toMatch(/Convidados/);
  });

  it("ids são únicos", () => {
    const ids = allItems(geral(defaultCareerHub())).map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("dados salvos na versão antiga ganham os itens novos sem perder marcações, itens próprios nem remoções", () => {
    const old = defaultCareerHub();
    delete old.templatesVersion;
    const v1Sections = GERAL_V1.map((s) => ({ id: s.id, title: s.title, items: s.items.map(([id, text]) => ({ id, text, done: id === "geral-0-0" })) }));
    v1Sections[1].items.push({ id: "meu-item", text: "Item que eu criei", done: true });
    v1Sections[2].items = v1Sections[2].items.filter((i) => i.id !== "geral-2-1");
    old.checklists = old.checklists.map((c) => (c.id === "geral" ? { ...c, sections: v1Sections } : c));

    const g = geral(normalizeCareerHub(old));
    const items = allItems(g);
    const fresh = allItems(geral(defaultCareerHub()));
    expect(items.find((i) => i.id === "geral-0-0").done).toBe(true);
    expect(items.find((i) => i.id === "meu-item")).toMatchObject({ text: "Item que eu criei", done: true });
    expect(items.find((i) => i.id === "geral-2-1")).toBeUndefined();
    expect(items).toHaveLength(fresh.length); // +1 próprio −1 removido
    expect(g.sections.map((s) => s.id)).toEqual(geral(defaultCareerHub()).sections.map((s) => s.id));
    // ordem do checklist novo respeitada nas seções originais
    const s0 = g.sections[0].items.map((i) => i.id);
    expect(s0).toEqual(geral(defaultCareerHub()).sections[0].items.map((i) => i.id));
  });

  it("depois de migrado, um item novo que eu apaguei não volta", () => {
    const hub = defaultCareerHub();
    const newId = allItems(geral(hub)).find((i) => !GERAL_V1.some((s) => s.items.some(([id]) => id === i.id))).id;
    const removed = removeChecklistItem(hub, "geral", newId);
    const again = normalizeCareerHub(JSON.parse(JSON.stringify(removed)));
    expect(allItems(geral(again)).find((i) => i.id === newId)).toBeUndefined();
  });
});
