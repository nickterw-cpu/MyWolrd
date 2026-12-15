import { describe, it, expect } from "vitest";
import { SEED_GIFTS, addSeedGifts, giftsByStatus, normalizeGift } from "./gifts.js";

describe("presentes", () => {
  it("os 4 primeiros estão como já dados, com loja; os 3 com foto", () => {
    expect(SEED_GIFTS).toHaveLength(4);
    expect(SEED_GIFTS.every((g) => g.status === "dei" && g.store)).toBe(true);
    expect(SEED_GIFTS.filter((g) => g.image.startsWith("data:image/jpeg;base64,"))).toHaveLength(3);
  });
  it("entra na página Ele já existente, sem apagar nada e sem repetir", () => {
    const pages = [{ id: "a", name: "Viagens" }, { id: "b", name: " ele ❤️", notes: "oi", gifts: [{ id: "meu", name: "Flores", status: "quero" }] }];
    const once = addSeedGifts(pages, "novo");
    expect(once.created).toBe(false);
    expect(once.pages[0]).toBe(pages[0]);
    expect(once.pages[1].notes).toBe("oi");
    expect(once.pages[1].gifts.map((g) => g.id)).toEqual(["meu", ...SEED_GIFTS.map((g) => g.id)]);
    expect(addSeedGifts(once.pages, "novo").changed).toBe(false);
  });
  it("cria a página Ele se ela não existir", () => {
    const out = addSeedGifts([{ id: "a", name: "Elementos" }], "novo");
    expect(out.created).toBe(true);
    expect(out.pages[1]).toMatchObject({ id: "novo", name: "Ele" });
  });
  it("separa já dei / quero dar e ordena os dados pela data, mais recente primeiro", () => {
    const gifts = [{ id: "1", status: "dei", date: "2025-01-01" }, { id: "2", status: "quero" }, { id: "3", status: "dei", date: "2026-05-24" }, { id: "4", status: "dei" }];
    expect(giftsByStatus(gifts, "dei").map((g) => g.id)).toEqual(["3", "1", "4"]);
    expect(giftsByStatus(gifts, "quero").map((g) => g.id)).toEqual(["2"]);
    expect(normalizeGift({ status: "x" }).status).toBe("dei");
  });
});
