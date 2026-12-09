import { describe, expect, it } from "vitest";
import {
  arrangeLookItems, emptyWardrobe, facetOptions, monthGrid, normalizeWardrobe, pieceSubtitle, pieceTitle,
  referencedPhotoIds, removeLook, removePiece, searchPieces, setDayEntry, toggleInList,
} from "./wardrobe.js";

const piece = (o) => ({ id: o.id, name: "", category: "Blusas", store: "", brand: "", size: "", fabric: "", colors: [], occasions: [], care: [], photos: [], favorite: false, ...o });

describe("normalizeWardrobe", () => {
  it("sem dados começa vazio com as lojas sugeridas", () => {
    const w = normalizeWardrobe(undefined);
    expect(w.pieces).toEqual([]);
    expect(w.albums).toEqual([]);
    expect(w.looks).toEqual([]);
    expect(w.days).toEqual({});
    expect(w.stores).toContain("Zara");
  });
  it("mantém o que já existe e completa campos faltando", () => {
    const w = normalizeWardrobe({ pieces: [{ id: "a", name: "Blusa" }], stores: ["Minha loja"] });
    expect(w.pieces[0]).toMatchObject({ id: "a", name: "Blusa", colors: [], occasions: [], care: [], photos: [], favorite: false });
    expect(w.stores).toEqual(["Minha loja"]);
  });
});

describe("títulos", () => {
  it("usa o nome; sem nome, a categoria", () => {
    expect(pieceTitle(piece({ id: "a", name: "Blusa de linho" }))).toBe("Blusa de linho");
    expect(pieceTitle(piece({ id: "a", category: "Calças" }))).toBe("Calças");
  });
  it("subtítulo junta tecido e loja", () => {
    expect(pieceSubtitle(piece({ id: "a", fabric: "Algodão", store: "Zara" }))).toBe("Algodão · Zara");
    expect(pieceSubtitle(piece({ id: "a" }))).toBe("");
  });
});

describe("busca e filtros", () => {
  const pieces = [
    piece({ id: "1", name: "Blusa de linho", fabric: "Linho", store: "Zara", colors: ["Branco"], size: "M", occasions: ["Trabalho"] }),
    piece({ id: "2", name: "Calça reta", category: "Calças", fabric: "Jeans", store: "Renner", colors: ["Azul"], size: "38" }),
    piece({ id: "3", name: "Vestido", category: "Vestidos", brand: "Farm", colors: ["Vermelho", "Branco"], occasions: ["Festa"] }),
  ];
  it("busca sem acento e em vários campos", () => {
    expect(searchPieces(pieces, "linho").map((p) => p.id)).toEqual(["1"]);
    expect(searchPieces(pieces, "calca").map((p) => p.id)).toEqual(["2"]);
    expect(searchPieces(pieces, "farm").map((p) => p.id)).toEqual(["3"]);
    expect(searchPieces(pieces, "branco").map((p) => p.id)).toEqual(["1", "3"]);
  });
  it("dentro de um filtro vale qualquer opção; entre filtros, todas", () => {
    expect(searchPieces(pieces, "", { category: ["Blusas", "Calças"] }).map((p) => p.id)).toEqual(["1", "2"]);
    expect(searchPieces(pieces, "", { color: ["Branco"], occasion: ["Festa"] }).map((p) => p.id)).toEqual(["3"]);
  });
  it("só favoritas", () => {
    const list = [...pieces, piece({ id: "4", favorite: true })];
    expect(searchPieces(list, "", { favorite: true }).map((p) => p.id)).toEqual(["4"]);
  });
  it("opções de filtro só com o que existe no armário", () => {
    const f = facetOptions(pieces);
    expect(f.category).toEqual(["Blusas", "Calças", "Vestidos"]);
    expect(f.color).toEqual(["Branco", "Vermelho", "Azul"]);
    expect(f.size).toEqual(["M", "38"]);
    expect(f.store).toEqual(["Renner", "Zara"]);
  });
});

describe("excluir", () => {
  const base = {
    ...emptyWardrobe(),
    pieces: [piece({ id: "a", photos: ["ph1"] }), piece({ id: "b", photos: ["ph2"] })],
    albums: [{ id: "al", name: "Viagem", pieceIds: ["a", "b"] }],
    looks: [{ id: "lk", name: "Look", items: [{ pieceId: "a", x: 0.5, y: 0.5, w: 0.4, rot: 0, z: 1 }, { pieceId: "b", x: 0.5, y: 0.5, w: 0.4, rot: 0, z: 2 }] }],
    days: { "2026-12-09": { lookIds: ["lk"], photos: ["ph3"] } },
  };
  it("peça sai do armário, dos álbuns e dos looks e devolve as fotos para apagar", () => {
    const { data, photoIds } = removePiece(base, "a");
    expect(data.pieces.map((p) => p.id)).toEqual(["b"]);
    expect(data.albums[0].pieceIds).toEqual(["b"]);
    expect(data.looks[0].items.map((i) => i.pieceId)).toEqual(["b"]);
    expect(photoIds).toEqual(["ph1"]);
  });
  it("look sai também dos dias do calendário", () => {
    const data = removeLook(base, "lk");
    expect(data.looks).toEqual([]);
    expect(data.days["2026-12-09"]).toEqual({ lookIds: [], photos: ["ph3"] });
  });
  it("lista as fotos em uso", () => {
    expect(referencedPhotoIds(base).sort()).toEqual(["ph1", "ph2", "ph3"]);
  });
});

describe("calendário", () => {
  it("dezembro de 2026 começa no domingo 29/11 e tem 5 semanas", () => {
    const days = monthGrid(2026, 11);
    expect(days).toHaveLength(35);
    expect(days[0]).toEqual({ date: "2026-11-29", inMonth: false });
    expect(days[2]).toEqual({ date: "2026-12-01", inMonth: true });
    expect(days.at(-1)).toEqual({ date: "2027-01-02", inMonth: false });
  });
  it("dia sem looks nem fotos sai da lista", () => {
    const w = setDayEntry(emptyWardrobe(), "2026-12-09", { lookIds: ["x"], photos: [] });
    expect(w.days["2026-12-09"]).toEqual({ lookIds: ["x"], photos: [] });
    expect(setDayEntry(w, "2026-12-09", { lookIds: [], photos: [] }).days).toEqual({});
  });
});

describe("looks", () => {
  it("organizar coloca as peças em grade, sem sobrepor, dentro da tela", () => {
    const items = arrangeLookItems([{ pieceId: "a", rot: 30 }, { pieceId: "b" }, { pieceId: "c" }]);
    expect(items).toHaveLength(3);
    items.forEach((item) => {
      expect(item.x).toBeGreaterThan(0); expect(item.x).toBeLessThan(1);
      expect(item.y).toBeGreaterThan(0); expect(item.y).toBeLessThan(1);
      expect(item.rot).toBe(0);
    });
    expect(new Set(items.map((i) => `${i.x}|${i.y}`)).size).toBe(3);
  });
  it("marcar e desmarcar numa lista", () => {
    expect(toggleInList(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleInList(["a", "b"], "a")).toEqual(["b"]);
  });
});
