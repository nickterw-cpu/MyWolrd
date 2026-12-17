import { describe, expect, it } from "vitest";
import {
  AUDIENCES, CHANNELS, touchpointDate, whenForDate, OBJECTIVES, TONES, KPIS, newCommsPlan, normalizeCommsPlans, planProgress, recommendChannels,
  suggestRegua, sortTouchpoints, momentOrder, phaseOf,
} from "./commsPlan.js";

describe("catálogos", () => {
  it("cada canal explica para que serve, para quem e os cuidados, e só aponta públicos que existem", () => {
    const audienceIds = new Set(AUDIENCES.map((a) => a.id));
    expect(CHANNELS.length).toBeGreaterThanOrEqual(12);
    for (const c of CHANNELS) {
      expect(c.name && c.what && c.when && c.pros && c.cautions).toBeTruthy();
      expect(c.bestFor.length).toBeGreaterThan(0);
      for (const a of c.bestFor) expect(audienceIds.has(a)).toBe(true);
    }
    expect(new Set(CHANNELS.map((c) => c.id)).size).toBe(CHANNELS.length);
  });
  it("inclui os canais que faltavam: redes, plataformas de inscrição, comunidades, mídia offline e indicação", () => {
    const ids = CHANNELS.map((c) => c.id);
    for (const id of ["tiktok", "youtube", "facebook", "x_threads", "plataforma_inscricao", "agendas", "comunidades", "podcast", "ooh", "radio_tv", "panfletagem", "embaixadores", "outros_eventos", "assinatura_email", "qr_materiais"]) expect(ids).toContain(id);
    expect(CHANNELS.find((c) => c.id === "plataforma_inscricao").name).toMatch(/Sympla/);
  });
  it("objetivos, tons e métricas têm explicação", () => {
    for (const list of [OBJECTIVES, TONES, KPIS]) for (const x of list) expect(x.id && x.label && x.hint).toBeTruthy();
  });
});

describe("recomendação de canais", () => {
  it("sem público não recomenda nada", () => {
    expect(recommendChannels([])).toEqual([]);
  });
  it("ordena pelos canais que atendem mais públicos escolhidos e diz para quem", () => {
    const rec = recommendChannels(["clientes", "vips"]);
    expect(rec[0].matches.length).toBeGreaterThanOrEqual(rec[rec.length - 1].matches.length);
    const wpp = rec.find((r) => r.channel.id === "whatsapp");
    expect(wpp.matches.map((a) => a.id).sort()).toEqual(["clientes", "vips"]);
    for (const r of rec) expect(r.matches.length).toBeGreaterThan(0);
  });
  it("imprensa puxa assessoria de imprensa em primeiro (o canal mais específico vence o empate)", () => {
    expect(recommendChannels(["imprensa"])[0].channel.id).toBe("imprensa");
    expect(recommendChannels(["internos"])[0].channel.id).toBe("interno");
  });
});

describe("momentos da régua", () => {
  it("ordena antes, durante e depois", () => {
    expect(["D+1", "Dia 1", "D-7", "D-30", "Dia 2", "D-1"].sort((a, b) => momentOrder(a) - momentOrder(b))).toEqual(["D-30", "D-7", "D-1", "Dia 1", "Dia 2", "D+1"]);
    expect([phaseOf("D-3"), phaseOf("Dia 1"), phaseOf("D+2")]).toEqual(["antes", "durante", "depois"]);
  });
  it("sortTouchpoints não muda a lista original", () => {
    const list = [{ when: "D+1" }, { when: "D-7" }];
    expect(sortTouchpoints(list).map((t) => t.when)).toEqual(["D-7", "D+1"]);
    expect(list[0].when).toBe("D+1");
  });
});

describe("sugerir régua", () => {
  const ids = { newId: (() => { let i = 0; return () => `t${++i}`; })() };
  it("porte G tem save the date, contagem regressiva, é hoje e pós", () => {
    const r = suggestRegua({ porte: "G", days: 1, channels: ["email", "whatsapp", "instagram"] }, ids);
    const titles = r.map((t) => t.title).join("\n");
    for (const w of [/save the date/i, /convite oficial/i, /faltam/i, /é amanhã/i, /é hoje/i, /agradecimento/i]) expect(titles).toMatch(w);
    expect(r.map((t) => t.when)).toEqual(sortTouchpoints(r).map((t) => t.when));
    for (const t of r) { expect(["email", "whatsapp", "instagram"]).toContain(t.channel); expect(t.status).toBe("a fazer"); }
  });
  it("porte P é mais enxuta que G", () => {
    const p = suggestRegua({ porte: "P", days: 1, channels: ["email"] }, ids);
    const g = suggestRegua({ porte: "G", days: 1, channels: ["email"] }, ids);
    expect(p.length).toBeLessThan(g.length);
    expect(p.map((t) => t.title).join("\n")).not.toMatch(/save the date/i);
  });
  it("evento de 2 dias tem uma peça de programação para cada dia", () => {
    const r = suggestRegua({ porte: "M", days: 2, channels: ["whatsapp"] }, ids);
    expect(r.filter((t) => /programação do dia/i.test(t.title)).map((t) => t.when)).toEqual(["Dia 1", "Dia 2"]);
  });
  it("sem canais escolhidos usa o canal padrão de cada peça", () => {
    const r = suggestRegua({ porte: "M", days: 1, channels: [] }, ids);
    for (const t of r) expect(CHANNELS.some((c) => c.id === t.channel)).toBe(true);
  });
});

describe("progresso e dados salvos", () => {
  it("régua nova começa em 0 de 6 e cada passo preenchido conta", () => {
    const p = newCommsPlan({ id: "a", name: "Feira" });
    expect(planProgress(p).done).toBe(0);
    expect(planProgress(p).total).toBe(6);
    const full = { ...p, objective: "inscricoes", message: "Venha", audiences: ["clientes"], tones: ["proximo"], channels: ["email"], touchpoints: [{ id: "1", when: "D-1", title: "x", channel: "email", status: "a fazer" }], kpis: ["inscritos"] };
    expect(planProgress(full).done).toBe(6);
    expect(planProgress({ ...full, message: "  " }).steps.find((s) => s.id === "mensagem").done).toBe(false);
  });
  it("normaliza réguas salvas sem perder campos e descarta lixo", () => {
    const out = normalizeCommsPlans([{ id: "a", name: "X", audiences: "nada", extra: 1 }, null, 3]);
    expect(out.length).toBe(1);
    expect(out[0].audiences).toEqual([]);
    expect(out[0].extra).toBe(1);
    expect(out[0].porte).toBe("M");
    expect(normalizeCommsPlans(undefined)).toEqual([]);
  });
});

describe("régua em calendário", () => {
  it("transforma o quando em data a partir do evento", () => {
    expect(touchpointDate("D-7", "2027-03-10", 2)).toBe("2027-03-03");
    expect(touchpointDate("Dia 1", "2027-03-10", 2)).toBe("2027-03-10");
    expect(touchpointDate("Dia 2", "2027-03-10", 2)).toBe("2027-03-11");
    expect(touchpointDate("D+1", "2027-03-10", 2)).toBe("2027-03-12");
    expect(touchpointDate("D-30", "2027-03-10")).toBe("2027-02-08");
    expect(touchpointDate("D-7", "")).toBe("");
    expect(touchpointDate("semana que vem", "2027-03-10")).toBe("");
  });
  it("e a data volta para D-n, Dia n ou D+n", () => {
    expect(whenForDate("2027-03-03", "2027-03-10", 2)).toBe("D-7");
    expect(whenForDate("2027-03-11", "2027-03-10", 2)).toBe("Dia 2");
    expect(whenForDate("2027-03-12", "2027-03-10", 2)).toBe("D+1");
    ["D-15", "Dia 1", "Dia 2", "D+3"].forEach((w) => expect(whenForDate(touchpointDate(w, "2027-03-10", 2), "2027-03-10", 2)).toBe(w));
  });
});
