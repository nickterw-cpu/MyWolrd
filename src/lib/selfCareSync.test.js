import { describe, expect, it } from "vitest";
import { cleanSelfCareTitle, isSelfCareEvent, syncSelfCareSessions, titlesMatch } from "./selfCareSync.js";

let n = 0;
const newId = () => `new${++n}`;
const ev = (over) => ({ id: "cal1:abc@google.com_0_2026-12-01T14:00", calId: "cal1", calName: "Pessoal", t: "Botox [Self care]", s: "2026-12-01T14:00", e: "2026-12-01T15:00", loc: "Clínica Bela", ...over });

describe("selfCareSync", () => {
  it("reconhece a agenda Self care ou a marcação no título", () => {
    expect(isSelfCareEvent(ev({}))).toBe(true);
    expect(isSelfCareEvent(ev({ t: "Botox", calName: "Self Care" }))).toBe(true);
    expect(isSelfCareEvent(ev({ t: "Limpeza #selfcare" }))).toBe(true);
    expect(isSelfCareEvent(ev({ t: "Dentista" }))).toBe(false);
  });

  it("limpa o título e compara nomes parecidos", () => {
    expect(cleanSelfCareTitle("Self care: Botox")).toBe("Botox");
    expect(cleanSelfCareTitle("Botox [Self care]")).toBe("Botox");
    expect(titlesMatch("Jato de plasma", "Jato de plasma - 2ª sessão [Self care]")).toBe(true);
    expect(titlesMatch("Jato de plasma", "Self care: jato de plasma (3/3)")).toBe(true);
    expect(titlesMatch("Botox", "Botox testa")).toBe(false);
    expect(titlesMatch("Pé", "Pedicure")).toBe(false);
  });

  it("vincula ao card existente e não duplica ao rodar de novo", () => {
    const beauty = [{ id: "b1", name: "Botox", history: [] }];
    const once = syncSelfCareSessions(beauty, [ev({})], { newId });
    expect(once).toHaveLength(1);
    expect(once[0].gcalSessions).toHaveLength(1);
    expect(once[0].gcalSessions[0]).toMatchObject({ start: "2026-12-01T14:00", loc: "Clínica Bela" });
    const twice = syncSelfCareSessions(once, [ev({})], { newId });
    expect(twice).toBe(once);
  });

  it("acompanha mudança de horário e exclusão no Google", () => {
    const beauty = syncSelfCareSessions([{ id: "b1", name: "Botox", history: [] }], [ev({})], { newId });
    const moved = syncSelfCareSessions(beauty, [ev({ id: "cal1:abc@google.com_0_2026-12-03T10:00", s: "2026-12-03T10:00" })], { newId });
    expect(moved[0].gcalSessions).toHaveLength(1);
    expect(moved[0].gcalSessions[0].start).toBe("2026-12-03T10:00");
    const removed = syncSelfCareSessions(moved, [], { newId });
    expect(removed[0].gcalSessions).toEqual([]);
    expect(removed[0].name).toBe("Botox");
  });

  it("cria card novo quando não acha correspondência e remove se o evento sumir", () => {
    const created = syncSelfCareSessions([{ id: "b1", name: "Botox", history: [] }], [ev({ id: "cal1:xyz_0_2026-12-05T09:00", t: "Self care - Massagem", s: "2026-12-05T09:00" })], { newId });
    expect(created).toHaveLength(2);
    expect(created[0]).toMatchObject({ name: "Massagem", clinic: "Clínica Bela", gcalAuto: true });
    const gone = syncSelfCareSessions(created, [], { newId });
    expect(gone.map((c) => c.name)).toEqual(["Botox"]);
  });

  it("junta sessões repetidas num único card e conta as sessões", () => {
    const evs = [1, 2, 3].map((i) => ev({ id: `cal1:jp${i}_0_2026-12-0${i}T10:00`, t: `Jato de plasma ${i}ª sessão [Self care]`, s: `2026-12-0${i}T10:00` }));
    const out = syncSelfCareSessions([], evs, { newId, today: "2026-11-25" });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ name: "Jato de plasma", plannedSessions: 3, plannedSessionsAuto: true });
    expect(out[0].gcalSessions).toHaveLength(3);
    const manual = syncSelfCareSessions([{ ...out[0], plannedSessions: 5, plannedSessionsAuto: false }], evs, { newId, today: "2026-11-25" });
    expect(manual[0].plannedSessions).toBe(5);
  });

  it("mantém sessões antigas que saíram da janela da agenda", () => {
    const card = { id: "b1", name: "Botox", history: [], gcalSessions: [{ key: "cal1|old", title: "Botox", start: "2026-09-01T10:00" }] };
    const out = syncSelfCareSessions([card], [], { newId, today: "2026-11-25" });
    expect(out[0].gcalSessions).toHaveLength(1);
  });

  it("ignora eventos sem a marcação", () => {
    const beauty = [{ id: "b1", name: "Botox", history: [] }];
    expect(syncSelfCareSessions(beauty, [ev({ t: "Botox" })], { newId })).toBe(beauty);
  });
});

describe("vínculo de sessões da agenda a cards de nome parecido", () => {
  it("liga a sessão ao card quando o nome do card aparece inteiro no título do evento", () => {
    const beauty = [{ id: "b1", name: "Lash Lifting", history: [] }];
    const out = syncSelfCareSessions(beauty, [ev({ t: "Self care - Lash lifting e tintura", s: "2026-12-10T10:00" })], { newId });
    expect(out).toHaveLength(1);
    expect(out[0].gcalSessions).toHaveLength(1);
  });
  it("não liga por pedaço de palavra", () => {
    const beauty = [{ id: "b1", name: "Pé", history: [] }];
    const out = syncSelfCareSessions(beauty, [ev({ t: "Pedicure [Self care]" })], { newId });
    expect(out).toHaveLength(2);
  });
  it("com mais de um card possível, prefere o nome exato e, sem ele, o mais completo", () => {
    const beauty = [{ id: "b1", name: "Botox", history: [] }, { id: "b2", name: "Botox testa", history: [] }];
    const exact = syncSelfCareSessions(beauty, [ev({ t: "Botox [Self care]" })], { newId });
    expect(exact.find((c) => c.id === "b1").gcalSessions).toHaveLength(1);
    const longer = syncSelfCareSessions(beauty, [ev({ t: "Botox testa e glabela [Self care]" })], { newId });
    expect(longer.find((c) => c.id === "b2").gcalSessions).toHaveLength(1);
    expect(longer.find((c) => c.id === "b1").gcalSessions || []).toHaveLength(0);
  });
  it("move a sessão de um card criado sozinho pela agenda para o card seu de mesmo procedimento e informa", () => {
    const auto = { id: "a1", name: "Lash lifting e tintura", gcalAuto: true, history: [], gcalSessions: [{ key: "cal1|abc@google.com", title: "Lash lifting e tintura [Self care]", start: "2026-12-10T10:00" }] };
    const mine = { id: "b1", name: "Lash Lifting", history: [], rating: 4 };
    const relinked = [];
    const out = syncSelfCareSessions([auto, mine], [ev({ t: "Lash lifting e tintura [Self care]", s: "2026-12-10T10:00" })], { newId, relinked, today: "2026-12-03" });
    expect(out.map((c) => c.id)).toEqual(["b1"]);
    expect(out[0].gcalSessions).toHaveLength(1);
    expect(out[0].rating).toBe(4);
    expect(relinked).toEqual([{ name: "Lash Lifting", from: "Lash lifting e tintura", date: "2026-12-10" }]);
  });
  it("não mexe em card da agenda que você já editou", () => {
    const auto = { id: "a1", name: "Lash lifting e tintura", gcalAuto: true, userEdited: true, history: [], gcalSessions: [{ key: "cal1|abc@google.com", title: "Lash lifting e tintura", start: "2026-12-10T10:00" }] };
    const mine = { id: "b1", name: "Lash Lifting", history: [] };
    const out = syncSelfCareSessions([auto, mine], [ev({ t: "Lash lifting e tintura [Self care]", s: "2026-12-10T10:00" })], { newId, today: "2026-12-03" });
    expect(out.find((c) => c.id === "a1").gcalSessions).toHaveLength(1);
  });
});
