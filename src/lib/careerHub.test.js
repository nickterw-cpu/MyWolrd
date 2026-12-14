import { describe, expect, it } from "vitest";
import {
  addChecklistItem, checklistProgress, daysUntil, defaultCareerHub, normalizeCareerHub, removeChecklistItem, resetChecklist,
  sortOpportunities, toggleChecklistItem, TEMPLATES_VERSION, filterChecklistByFormat, checklistMatchesFormat, checklistsForExport,
} from "./careerHub.js";

describe("carreira: dados iniciais", () => {
  it("começa com os 4 planos, oportunidades e o checklist geral + específicos", () => {
    const hub = normalizeCareerHub(null);
    expect(hub.plans.map((p) => p.level)).toEqual(["principal", "segundo", "b", "b"]);
    expect(hub.checklists.map((c) => c.id)).toEqual(["geral", "almier", "omie-webcafe", "show", "feira", "ingresso"]);
    expect(hub.checklists.find((c) => c.id === "geral").group).toBe("geral");
    expect(hub.opportunities.every((o) => hub.plans.some((p) => p.id === o.planId))).toBe(true);
  });
  it("ids dos itens são únicos", () => {
    const ids = defaultCareerHub().checklists.flatMap((c) => c.sections.flatMap((s) => s.items.map((i) => i.id)));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("mantém o que já foi salvo", () => {
    const saved = { plans: [{ id: "x", title: "Meu", level: "b" }], opportunities: [], checklists: [], commsGuide: [{ id: "c", title: "T", notes: ["n"] }], commsPlans: [], brainLink: "https://b", driveLink: "https://drive", templatesVersion: TEMPLATES_VERSION };
    expect(normalizeCareerHub(saved)).toEqual(saved);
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

import CHECKLISTS_V2 from "./fixtures/checklists-v2.json";

describe("versão 3: processos Omie (só adiciona)", () => {
  const byId = (hub, id) => hub.checklists.find((c) => c.id === id);
  const allItems = (c) => c.sections.flatMap((s) => s.items);
  const v2Hub = () => {
    const h = defaultCareerHub();
    h.templatesVersion = 2;
    h.checklists = h.checklists.filter((c) => CHECKLISTS_V2[c.id]).map((c) => ({ ...c, sections: CHECKLISTS_V2[c.id].map((s) => ({ id: s.id, title: s.title, items: s.items.map(([id, text]) => ({ id, text, done: false })) })) }));
    return h;
  };

  it("nenhum item da versão 2 muda de id, texto ou ordem relativa, em nenhum checklist", () => {
    const hub = defaultCareerHub();
    for (const [id, secs] of Object.entries(CHECKLISTS_V2)) {
      const old = secs.flatMap((s) => s.items);
      const kept = allItems(byId(hub, id)).filter((i) => old.some(([oid]) => oid === i.id)).map((i) => [i.id, i.text]);
      expect(kept).toEqual(old);
      const titles = byId(hub, id).sections.map((s) => [s.id, s.title]);
      for (const s of secs) expect(titles).toContainEqual([s.id, s.title]);
    }
  });

  it("geral ganha a seção de evento online/híbrido", () => {
    const g = byId(defaultCareerHub(), "geral");
    const online = g.sections.find((s) => /online/i.test(s.title));
    expect(online).toBeTruthy();
    expect(online.items.map((i) => i.text).join(" ")).toMatch(/grava/i);
  });

  it("Omie ganha processo, comunicação e logística (CLI) e tem o WebCafé ao lado", () => {
    const hub = defaultCareerHub();
    const titles = byId(hub, "almier").sections.map((s) => s.title).join(" | ");
    expect(titles).toMatch(/Logística/);
    expect(titles).toMatch(/Comunicação/);
    expect(allItems(byId(hub, "almier")).length).toBeGreaterThan(70);
    const wc = byId(hub, "omie-webcafe");
    expect(wc).toMatchObject({ name: "Omie – WebCafé", group: "especifico" });
    expect(allItems(wc).length).toBeGreaterThan(40);
  });

  it("ids são únicos em todos os checklists", () => {
    const ids = defaultCareerHub().checklists.flatMap((c) => allItems(c).map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("dados salvos na versão 2 recebem itens e checklist novos; o que eu apaguei na v2 não volta", () => {
    const saved = v2Hub();
    const geral = byId(saved, "geral");
    const v2ItemId = allItems(geral).find((i) => /-v2-/.test(i.id)).id;
    geral.sections = geral.sections.map((s) => ({ ...s, items: s.items.filter((i) => i.id !== v2ItemId).map((i) => (i.id === "geral-0-0" ? { ...i, done: true } : i)) }));
    const hub = normalizeCareerHub(JSON.parse(JSON.stringify(saved)));
    const fresh = defaultCareerHub();
    expect(allItems(byId(hub, "geral")).find((i) => i.id === v2ItemId)).toBeUndefined();
    expect(allItems(byId(hub, "geral")).find((i) => i.id === "geral-0-0").done).toBe(true);
    expect(allItems(byId(hub, "geral"))).toHaveLength(allItems(byId(fresh, "geral")).length - 1);
    expect(allItems(byId(hub, "almier"))).toHaveLength(allItems(byId(fresh, "almier")).length);
    expect(hub.checklists.map((c) => c.id)).toEqual(fresh.checklists.map((c) => c.id));
    expect(hub.templatesVersion).toBe(TEMPLATES_VERSION);
  });
});

import CHECKLISTS_V3 from "./fixtures/checklists-v3.json";

describe("versão 4: itens genéricos da Omie no geral (só adiciona)", () => {
  const byId = (hub, id) => hub.checklists.find((c) => c.id === id);
  const allItems = (c) => c.sections.flatMap((s) => s.items);

  it("nenhum item da versão 3 muda de id, texto ou ordem relativa", () => {
    const hub = defaultCareerHub();
    for (const [id, secs] of Object.entries(CHECKLISTS_V3)) {
      const old = secs.flatMap((s) => s.items);
      const kept = allItems(byId(hub, id)).filter((i) => old.some(([oid]) => oid === i.id)).map((i) => [i.id, i.text]);
      expect(kept).toEqual(old);
    }
  });

  it("geral ganha os itens genéricos que só estavam na Omie / WebCafé", () => {
    const texts = allItems(byId(defaultCareerHub(), "geral")).map((i) => i.text).join("\n");
    for (const re of [/apresentação pré-evento/i, /pré-briefing/i, /status de cada contratação/i, /estoque/i, /parceiros e patrocinadores nas peças/i, /time comercial divulgar/i, /big numbers/i, /follow-up com os palestrantes/i, /convite de calendário/i, /equipe que vai trabalhar/i]) {
      expect(texts).toMatch(re);
    }
  });

  it("dados salvos na versão 3 recebem só os itens da versão 4", () => {
    const saved = defaultCareerHub();
    saved.templatesVersion = 3;
    saved.checklists = saved.checklists.map((c) => ({ ...c, sections: CHECKLISTS_V3[c.id].map((s) => ({ id: s.id, title: s.title, items: s.items.map(([id, text]) => ({ id, text, done: false })) })) }));
    const v3Id = allItems(byId(saved, "geral")).find((i) => /-v3-/.test(i.id)).id;
    byId(saved, "geral").sections = byId(saved, "geral").sections.map((s) => ({ ...s, items: s.items.filter((i) => i.id !== v3Id) }));
    const hub = normalizeCareerHub(JSON.parse(JSON.stringify(saved)));
    expect(allItems(byId(hub, "geral")).find((i) => i.id === v3Id)).toBeUndefined();
    expect(allItems(byId(hub, "geral"))).toHaveLength(allItems(byId(defaultCareerHub(), "geral")).length - 1);
  });
});

describe("filtro por formato (presencial / online / híbrido)", () => {
  const hub = defaultCareerHub();
  const byId = (id) => hub.checklists.find((c) => c.id === id);
  const titles = (c) => c.sections.map((s) => s.title);
  const count = (c) => c.sections.reduce((a, s) => a + s.items.length, 0);

  it("'todos' e 'híbrido' mostram tudo", () => {
    for (const c of hub.checklists) {
      expect(count(filterChecklistByFormat(c, "todos"))).toBe(count(c));
      expect(count(filterChecklistByFormat(c, "hibrido"))).toBe(count(c));
    }
  });

  it("online esconde o que é só presencial e mantém a seção online", () => {
    const g = filterChecklistByFormat(byId("geral"), "online");
    expect(titles(g)).toContain("5.1 Se for online ou híbrido");
    expect(titles(g)).not.toContain("8. Montagem");
    const local = g.sections.find((s) => s.title === "3. Local e documentação");
    expect(local.items.map((i) => i.text)).toEqual(["LGPD: autorização de uso de imagem e de dados dos participantes"]);
    expect(count(g)).toBeLessThan(count(byId("geral")));
  });

  it("presencial esconde a seção online", () => {
    const g = filterChecklistByFormat(byId("geral"), "presencial");
    expect(titles(g)).not.toContain("5.1 Se for online ou híbrido");
    expect(titles(g)).toContain("8. Montagem");
  });

  it("item que eu criei numa seção segue o formato da seção", () => {
    const montagem = byId("geral").sections.find((s) => s.title === "8. Montagem");
    const withMine = { ...byId("geral"), sections: byId("geral").sections.map((s) => (s.id === montagem.id ? { ...s, items: [...s.items, { id: "meu", text: "Meu item", done: false }] } : s)) };
    expect(filterChecklistByFormat(withMine, "online").sections.some((s) => s.id === montagem.id)).toBe(false);
    expect(filterChecklistByFormat(withMine, "presencial").sections.find((s) => s.id === montagem.id).items.some((i) => i.id === "meu")).toBe(true);
  });

  it("quais checklists aparecem em cada formato", () => {
    const ids = (f) => hub.checklists.filter((c) => checklistMatchesFormat(c, f)).map((c) => c.id);
    expect(ids("todos")).toEqual(["geral", "almier", "omie-webcafe", "show", "feira", "ingresso"]);
    expect(ids("online")).toEqual(["geral", "almier", "omie-webcafe"]);
    expect(ids("presencial")).toEqual(["geral", "almier", "show", "feira", "ingresso"]);
    expect(ids("hibrido")).toEqual(["geral", "almier", "omie-webcafe", "show", "feira", "ingresso"]);
  });
});

describe("dados para exportar em Excel", () => {
  const hub = toggleChecklistItem(defaultCareerHub(), "geral", "geral-0-0");

  it("uma planilha por checklist visível no filtro, com fase, item, status e formato", () => {
    const data = checklistsForExport(hub.checklists, "online");
    expect(data.map((d) => d.name)).toEqual(["Checklist geral de eventos", "Omie", "Omie – WebCafé"]);
    const geral = data[0];
    expect(geral.rows[0]).toMatchObject({ n: 1, phase: "1. Briefing e definição" });
    const done = geral.rows.find((r) => r.text === "Reunião de briefing com a área solicitante / cliente");
    expect(done.status).toBe("Feito");
    expect(geral.rows.filter((r) => r.status === "Feito")).toHaveLength(1);
    expect(geral.rows.every((r) => ["Todos", "Online"].includes(r.format))).toBe(true);
    expect(geral.rows.some((r) => r.format === "Online")).toBe(true);
    expect(geral.rows.map((r) => r.n)).toEqual(geral.rows.map((_, i) => i + 1));
  });

  it("sem filtro traz tudo, inclusive o que é só presencial", () => {
    const data = checklistsForExport(hub.checklists, "todos");
    expect(data).toHaveLength(6);
    expect(data[0].rows.some((r) => r.format === "Presencial")).toBe(true);
    expect(data[0].rows).toHaveLength(hub.checklists[0].sections.reduce((a, s) => a + s.items.length, 0));
  });

  it("nomes de aba válidos no Excel: únicos, até 31 caracteres e sem caracteres proibidos", () => {
    const long = { id: "x", name: "Um nome de checklist bem comprido: [teste]/?*", sections: [{ id: "s", title: "S", items: [{ id: "i", text: "a", done: false }] }] };
    const data = checklistsForExport([...hub.checklists, long, { ...long, id: "y" }], "todos");
    const names = data.map((d) => d.sheetName);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) { expect(n.length).toBeLessThanOrEqual(31); expect(n).not.toMatch(/[[\]:*?/\\]/); }
    expect(names).not.toContain("Resumo");
    expect(names).toContain("Evento com ingresso e…");
  });
});

describe("oportunidades: só São Paulo capital e sem docência", () => {
  const FORA = ["op-jandira", "op-gcm-campinas", "op-osasco", "op-campinas", "op-paula-souza"];
  it("as sugestões iniciais não têm outras cidades nem vagas de ensino", () => {
    const ops = defaultCareerHub().opportunities;
    for (const id of FORA) expect(ops.some((o) => o.id === id)).toBe(false);
    for (const o of ops) {
      expect(`${o.title} ${o.org}`).not.toMatch(/Jandira|Campinas|Osasco|Guarulhos|Barueri|Santo André|professor|docente|docência|ensino|Etec|Fatec/i);
    }
  });
  it("tira essas sugestões de dados já salvos e mantém o resto (inclusive as que eu criei)", () => {
    const mine = { id: "minha", title: "Vaga que eu achei", org: "Empresa X", status: "Inscrita" };
    const saved = { plans: [], checklists: [], templatesVersion: 4, opportunities: [{ id: "op-jandira", title: "Prefeitura de Jandira" }, { id: "op-cetesb", title: "Cetesb" }, { id: "op-paula-souza", title: "Centro Paula Souza" }, mine] };
    const ids = normalizeCareerHub(saved).opportunities.map((o) => o.id);
    expect(ids).toEqual(["op-cetesb", "minha"]);
  });
});

describe("v5: comunicação durante o evento", () => {
  const strip = (hub) => ({ ...hub, templatesVersion: 4, checklists: hub.checklists.map((c) => ({ ...c, sections: c.sections.filter((s) => !/-v5s-/.test(s.id)).map((s) => ({ ...s, items: s.items.filter((i) => !/-v5-/.test(i.id)) })) })) });
  const texts = (c) => c.sections.flatMap((s) => s.items.map((i) => i.text)).join("\n");
  it("o checklist geral tem uma seção de comunicação durante o evento, com CRM no dia, programação e sorteio", () => {
    const geral = defaultCareerHub().checklists.find((c) => c.id === "geral");
    const titles = geral.sections.map((s) => s.title);
    const i = titles.indexOf("6.4 Comunicação durante o evento");
    expect(i).toBe(titles.indexOf("6.3 Comunicação interna") + 1);
    const t = geral.sections[i].items.map((x) => x.text).join("\n");
    expect(t).toMatch(/sorteio/i);
    expect(t).toMatch(/CRM/);
    expect(t).toMatch(/mais de um dia/i);
    expect(t).toMatch(/lounge/i);
  });
  it("a Omie também ganha os itens de comunicação durante o evento", () => {
    const omie = defaultCareerHub().checklists.find((c) => c.id === "almier");
    expect(texts(omie)).toMatch(/sorteio/i);
  });
  it("dados salvos na v4 recebem os itens novos sem perder marcações", () => {
    const full = defaultCareerHub();
    const saved = strip(full);
    const geral = saved.checklists.find((c) => c.id === "geral");
    const first = geral.sections[0].items[0];
    first.done = true;
    const out = normalizeCareerHub(JSON.parse(JSON.stringify(saved)));
    const ids = (h) => h.checklists.map((c) => c.sections.map((s) => s.id + ":" + s.items.map((x) => x.id).join(",")).join("|"));
    expect(ids(out)).toEqual(ids(full));
    expect(out.checklists.find((c) => c.id === "geral").sections[0].items[0].done).toBe(true);
  });
});

describe("v6: comunicação visual (tudo o que o participante vê)", () => {
  it("o geral tem a seção 6.5 logo depois da 6.4, com backdrop, PPT e telas", () => {
    const geral = defaultCareerHub().checklists.find((c) => c.id === "geral");
    const titles = geral.sections.map((s) => s.title);
    const i = titles.indexOf("6.5 Comunicação visual: tudo o que o participante vê");
    expect(i).toBe(titles.indexOf("6.4 Comunicação durante o evento") + 1);
    const t = geral.sections[i].items.map((x) => x.text).join("\n");
    for (const w of [/backdrop/i, /PPT/, /crachá/i, /lower thirds|tarjas/i, /fundo virtual/i]) expect(t).toMatch(w);
  });
  it("backdrop só em presencial e fundo virtual só em online", () => {
    const geral = defaultCareerHub().checklists.find((c) => c.id === "geral");
    const sec = (f) => filterChecklistByFormat(geral, f).sections.find((s) => s.title.startsWith("6.5")).items.map((x) => x.text).join("\n");
    expect(sec("online")).not.toMatch(/backdrop/i);
    expect(sec("online")).toMatch(/fundo virtual/i);
    expect(sec("presencial")).toMatch(/backdrop/i);
    expect(sec("presencial")).not.toMatch(/fundo virtual/i);
  });
  it("a Omie ganha template de PPT e backdrop", () => {
    const omie = defaultCareerHub().checklists.find((c) => c.id === "almier");
    const t = omie.sections.flatMap((s) => s.items.map((i) => i.text)).join("\n");
    expect(t).toMatch(/template de PPT/i);
    expect(t).toMatch(/backdrop/i);
  });
});

describe("v7: peças e estruturas do local", () => {
  const geral = () => defaultCareerHub().checklists.find((c) => c.id === "geral");
  it("o geral tem a seção 6.6 logo depois da 6.5 com cada peça pedida", () => {
    const titles = geral().sections.map((s) => s.title);
    const i = titles.indexOf("6.6 Peças e estruturas do local");
    expect(i).toBe(titles.indexOf("6.5 Comunicação visual: tudo o que o participante vê") + 1);
    const t = geral().sections[i].items.map((x) => x.text).join("\n");
    for (const w of [/ficha de palco/i, /pórtico/i, /fachada/i, /totens e placas direcionais/i, /balcão de credenciamento/i, /cenografia de palco/i, /banners/i, /adesivos de piso e parede/i, /testeira/i, /pulseira/i, /certificado de participação/i]) expect(t).toMatch(w);
  });
  it("no filtro online só fica o certificado", () => {
    const s = filterChecklistByFormat(geral(), "online").sections.find((x) => x.title.startsWith("6.6"));
    expect(s.items.map((x) => x.text).join("\n")).toMatch(/certificado/i);
    expect(s.items.map((x) => x.text).join("\n")).not.toMatch(/pulseira|pórtico/i);
  });
  it("a Omie ganha ficha de palco e testeira", () => {
    const t = defaultCareerHub().checklists.find((c) => c.id === "almier").sections.flatMap((s) => s.items.map((i) => i.text)).join("\n");
    expect(t).toMatch(/ficha de palco/i);
    expect(t).toMatch(/testeira/i);
  });
});

describe("comunicação de eventos (caderno)", () => {
  it("vem preenchido com os tópicos do que já foi passado", () => {
    const g = defaultCareerHub().commsGuide;
    const titles = g.map((t) => t.title);
    expect(titles).toEqual(["Antes: divulgação e régua", "Durante o evento", "Comunicação visual (o que o participante vê)", "Peças e estruturas do local", "Depois do evento", "Minhas lições aprendidas"]);
    const all = g.flatMap((t) => t.notes).join("\n");
    for (const w of [/sorteio/i, /ficha de palco/i, /backdrop/i, /template de PPT/i, /lounge/i]) expect(all).toMatch(w);
    expect(new Set(g.map((t) => t.id)).size).toBe(g.length);
  });
  it("hub salvo sem o caderno ganha o caderno padrão; caderno salvo é mantido como está", () => {
    expect(normalizeCareerHub({ plans: [], opportunities: [], checklists: [] }).commsGuide.length).toBe(6);
    const mine = [{ id: "x", title: "Meu tópico", notes: ["anotação"] }];
    expect(normalizeCareerHub({ plans: [], opportunities: [], checklists: [], commsGuide: mine }).commsGuide).toEqual(mine);
    expect(normalizeCareerHub({ plans: [], opportunities: [], checklists: [], commsGuide: [] }).commsGuide).toEqual([]);
  });
  it("tópico com dados ruins vira formato válido", () => {
    const out = normalizeCareerHub({ commsGuide: [{ id: "a", title: "T", notes: "nada" }, null] }).commsGuide;
    expect(out).toEqual([{ id: "a", title: "T", notes: [] }]);
  });
});

describe("Segundo Cérebro (link no topo da Carreira)", () => {
  const URL = "https://claude.ai/artifact/SZ9A7Pip7bjgPMo5ff7k7w";
  it("vem com o link salvo", () => {
    expect(defaultCareerHub().brainLink).toBe(URL);
    expect(defaultCareerHub().commsLinks).toBeUndefined();
  });
  it("hub salvo sem o link ganha o link; link trocado fica como está", () => {
    expect(normalizeCareerHub({}).brainLink).toBe(URL);
    expect(normalizeCareerHub({ brainLink: "https://outro" }).brainLink).toBe("https://outro");
  });
  it("a lista de links antiga some se só tinha o link padrão, e fica guardada se tinha outros", () => {
    expect(normalizeCareerHub({ commsLinks: [{ id: "link-artifact", title: "Material", url: URL }] }).commsLinks).toBeUndefined();
    const mine = [{ id: "a", title: "X", url: "https://x" }];
    expect(normalizeCareerHub({ commsLinks: mine }).commsLinks).toEqual(mine);
  });
});

describe("réguas de comunicação no hub", () => {
  it("começa sem réguas e mantém as salvas", () => {
    expect(defaultCareerHub().commsPlans).toEqual([]);
    expect(normalizeCareerHub({}).commsPlans).toEqual([]);
    const out = normalizeCareerHub({ commsPlans: [{ id: "r1", name: "Feira" }] }).commsPlans;
    expect(out.map((p) => [p.id, p.name])).toEqual([["r1", "Feira"]]);
  });
});

describe("v8: verba, passagens e hospedagem, peças e brindes", () => {
  const byId = (hub, id) => hub.checklists.find((c) => c.id === id);
  const texts = (c) => c.sections.flatMap((s) => s.items.map((i) => i.text)).join("\n");
  it("o geral ganha verba total, passagens/hospedagem, pedido das peças e a seção de brindes", () => {
    const g = byId(defaultCareerHub(), "geral");
    const t = texts(g);
    expect(g.sections.find((s) => s.title === "2. Orçamento e compras").items[0].text).toMatch(/verba total/i);
    expect(t).toMatch(/passagens e hospedagem/i);
    expect(t).toMatch(/Solicitar a criação das peças de comunicação/);
    const titles = g.sections.map((s) => s.title);
    expect(titles.indexOf("6.7 Brindes (se tiver)")).toBe(titles.indexOf("6.6 Peças e estruturas do local") + 1);
    expect(g.sections.find((s) => s.title === "6.7 Brindes (se tiver)").items[0].text).toMatch(/Verificar se o evento vai ter brindes/);
  });
  it("a Omie ganha o eKyte e passagens/hospedagem", () => {
    const t = texts(byId(defaultCareerHub(), "almier"));
    expect(t).toMatch(/eKyte/);
    expect(t).toMatch(/passagens e hospedagem/i);
  });
  it("checklist salvo na v7 recebe os itens novos sem perder marcações", () => {
    const strip = (hub) => ({ ...hub, templatesVersion: 7, checklists: hub.checklists.map((c) => ({ ...c, sections: c.sections.filter((s) => !/-v8s-/.test(s.id)).map((s) => ({ ...s, items: s.items.filter((i) => !/-v8-/.test(i.id)).map((i, k) => ({ ...i, done: k === 0 })) })) })) });
    const old = strip(defaultCareerHub());
    const hub = normalizeCareerHub(old);
    const fresh = defaultCareerHub();
    ["geral", "almier"].forEach((id) => {
      expect(byId(hub, id).sections.map((s) => s.id)).toEqual(byId(fresh, id).sections.map((s) => s.id));
      expect(byId(hub, id).sections.flatMap((s) => s.items.map((i) => i.id))).toEqual(byId(fresh, id).sections.flatMap((s) => s.items.map((i) => i.id)));
    });
    const doneBefore = old.checklists.flatMap((c) => c.sections.flatMap((s) => s.items.filter((i) => i.done).map((i) => i.id)));
    const doneAfter = hub.checklists.flatMap((c) => c.sections.flatMap((s) => s.items.filter((i) => i.done).map((i) => i.id)));
    expect(doneAfter).toEqual(doneBefore);
  });
  it("no filtro online, passagens/hospedagem saem e o envio pelos Correios fica", () => {
    const on = texts(filterChecklistByFormat(byId(defaultCareerHub(), "geral"), "online"));
    expect(on).not.toMatch(/passagens e hospedagem/i);
    expect(on).toMatch(/Correios/);
  });
});
