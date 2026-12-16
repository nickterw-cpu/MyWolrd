import { describe, it, expect } from "vitest";
import { EXTRA_ESSENTIALS, SHOPPING_LIST_ITEMS, addShoppingList } from "./wishlistImport.js";

describe("lista de compras na Wishlist", () => {
  it("tem os 33 itens: 13 na Minha Wishlist e 20 nos Meus essenciais", () => {
    expect(SHOPPING_LIST_ITEMS).toHaveLength(33);
    expect(SHOPPING_LIST_ITEMS.filter((i) => i.section === "wishlist")).toHaveLength(13);
    expect(SHOPPING_LIST_ITEMS.filter((i) => i.section === "essenciais" && i.essential)).toHaveLength(20);
    expect(new Set(SHOPPING_LIST_ITEMS.map((i) => i.id)).size).toBe(33);
  });
  it("todos entram como desejo, mesmo os de Skincare e Haircare", () => {
    expect(SHOPPING_LIST_ITEMS.every((i) => i.kind === "desejo" && i.status === "desejado")).toBe(true);
  });
  it("acrescenta sem apagar e pula nomes que já existem (sem acento e maiúscula)", () => {
    const mine = [{ id: "x", name: "PROTETOR SOLAR" }, { id: "y", name: "Meu item" }];
    const out = addShoppingList(mine);
    expect(out.added).toBe(32);
    expect(out.shopping.slice(-2)).toEqual(mine);
    expect(out.shopping.filter((i) => /protetor/i.test(i.name))).toHaveLength(1);
    expect(addShoppingList(out.shopping).added).toBe(0);
  });
  it("acrescenta só o protetor solar labial nos essenciais", () => {
    const { shopping, added } = addShoppingList([{ id: "z", name: "Outra coisa" }], EXTRA_ESSENTIALS);
    expect(added).toBe(1);
    expect(shopping[0]).toMatchObject({ name: "Protetor solar labial", section: "essenciais", category: "Skincare" });
    expect(addShoppingList(shopping, EXTRA_ESSENTIALS).added).toBe(0);
  });
});
