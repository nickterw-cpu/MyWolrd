import { describe, it, expect } from "vitest";
import { SEED_GIFTS, giftToItem, giftsByStatus, isGiftItem, itemToGift, moveGiftsToWishlist, normalizeGift, priceToNumber } from "./gifts.js";

describe("presentes", () => {
  it("os 4 primeiros estão como já dados, com loja; os 3 com foto", () => {
    expect(SEED_GIFTS).toHaveLength(4);
    expect(SEED_GIFTS.every((g) => g.status === "dei" && g.store)).toBe(true);
    expect(SEED_GIFTS.filter((g) => g.image.startsWith("data:image/jpeg;base64,"))).toHaveLength(3);
  });
  it("vai para a seção Ele da Wishlist e tira a página criada por engano", () => {
    const pages = [{ id: "a", name: "Viagens", notes: "x" }, { id: "auto", name: "Ele", notes: "", checklist: [], links: [], gifts: SEED_GIFTS }];
    const shopping = [{ id: "s1", name: "Algo" }];
    const sections = [{ id: "wishlist", name: "Minha Wishlist" }, { id: "sec-ele", name: "Ele" }];
    const out = moveGiftsToWishlist({ pages, shopping, settings: { a: 1 }, sections, newSectionId: "novo" });
    expect(out.pages.map((p) => p.id)).toEqual(["a"]);
    expect(out.shopping[0]).toBe(shopping[0]);
    const gifts = out.shopping.filter(isGiftItem);
    expect(gifts).toHaveLength(4);
    expect(gifts.every((g) => g.section === "sec-ele" && g.giftStatus === "dei")).toBe(true);
    expect(gifts.find((g) => g.id === "gift-blusa-olhos").price).toBeCloseTo(159.9);
    expect(out.changedSettings).toBe(false);
    const again = moveGiftsToWishlist({ pages: out.pages, shopping: out.shopping, settings: { a: 1 }, sections, newSectionId: "novo" });
    expect(again.changedShopping).toBe(false);
  });
  it("cria a seção Ele se não existir e mantém página Ele com conteúdo próprio", () => {
    const pages = [{ id: "p", name: "Ele", notes: "minhas notas", gifts: [{ id: "meu", name: "Flores", status: "quero" }] }];
    const out = moveGiftsToWishlist({ pages, shopping: [], settings: {}, sections: [{ id: "wishlist", name: "Minha Wishlist" }], newSectionId: "novo" });
    expect(out.settings.wishlistSections.at(-1)).toEqual({ id: "novo", name: "Ele" });
    expect(out.pages[0].notes).toBe("minhas notas");
    expect(out.pages[0].gifts).toBeUndefined();
    expect(out.shopping.map((g) => g.id)).toContain("meu");
  });
  it("presente vira item e volta igual", () => {
    const g = { ...SEED_GIFTS[0] };
    expect(itemToGift(giftToItem(g, "x"))).toEqual({ ...g, price: "159,90" });
    expect(priceToNumber("1.234,50")).toBe(1234.5);
  });
  it("separa já dei / quero dar e ordena os dados pela data, mais recente primeiro", () => {
    const gifts = [{ id: "1", status: "dei", date: "2025-01-01" }, { id: "2", status: "quero" }, { id: "3", status: "dei", date: "2026-05-24" }, { id: "4", status: "dei" }];
    expect(giftsByStatus(gifts, "dei").map((g) => g.id)).toEqual(["3", "1", "4"]);
    expect(giftsByStatus(gifts, "quero").map((g) => g.id)).toEqual(["2"]);
    expect(normalizeGift({ status: "x" }).status).toBe("dei");
  });
});
