import { describe, expect, it } from "vitest";
import {
  arrangeLookItems, emptyWardrobe, facetOptions, monthGrid, normalizeWardrobe, pieceSubtitle, pieceTitle,
  referencedPhotoIds, removeLook, removePiece, searchPieces, setDayEntry, toggleInList,
  parseWardrobeImport, piecesToImport, mergeImportedPieces, normalizePiece, dropWheringOriginals, importPhotoSources, stripWheringNotes, cleanWheringNotes, placeAfter,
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

describe("importação de peças", () => {
  const file = (pieces) => JSON.stringify({ type: "myworld-wardrobe-import", pieces });

  it("lê o arquivo de importação e recusa arquivos de outro formato", () => {
    const pieces = parseWardrobeImport(file([{ sourceId: "whering:a", name: "Body", photos: ["data:image/webp;base64,AA"] }]));
    expect(pieces).toHaveLength(1);
    expect(pieces[0].sourceId).toBe("whering:a");
    expect(() => parseWardrobeImport("{}")).toThrow();
    expect(() => parseWardrobeImport("não é json")).toThrow();
  });

  it("só considera novas as peças que ainda não foram importadas", () => {
    const data = { ...emptyWardrobe(), pieces: [normalizePiece({ id: "1", sourceId: "whering:a" }), normalizePiece({ id: "2" })] };
    const fresh = piecesToImport(data, [{ sourceId: "whering:a" }, { sourceId: "whering:b" }, { sourceId: "whering:b" }]);
    expect(fresh.map((p) => p.sourceId)).toEqual(["whering:b"]);
  });

  it("junta as peças importadas sem apagar as existentes e acrescenta lojas novas", () => {
    const data = { ...emptyWardrobe(), pieces: [normalizePiece({ id: "1", name: "Minha" })] };
    const out = mergeImportedPieces(data, [
      { id: "n1", sourceId: "whering:a", store: "Renner", photos: ["p1"] },
      { id: "n2", sourceId: "whering:b", store: "Código Girls", brand: "Código Girls", photos: [] },
    ]);
    expect(out.pieces.map((p) => p.id)).toEqual(["1", "n1", "n2"]);
    expect(out.pieces[1].photos).toEqual(["p1"]);
    expect(out.stores.filter((s) => s === "Renner")).toHaveLength(1);
    expect(out.stores).toContain("Código Girls");
    expect(mergeImportedPieces(out, [{ id: "n3", sourceId: "whering:a" }]).pieces).toHaveLength(3);
  });
});

describe("fotos originais do Whering (fundo preto)", () => {
  const data = {
    ...emptyWardrobe(),
    pieces: [
      normalizePiece({ id: "1", sourceId: "whering:a", photos: ["recorte", "original"] }),
      normalizePiece({ id: "2", sourceId: "whering:b", photos: ["so-recorte"] }),
      normalizePiece({ id: "3", photos: ["minha1", "minha2"] }),
    ],
  };

  it("deixa só a foto recortada nas peças do Whering e devolve as fotos a apagar", () => {
    const { data: out, photoIds } = dropWheringOriginals(data);
    expect(out.pieces.map((p) => p.photos)).toEqual([["recorte"], ["so-recorte"], ["minha1", "minha2"]]);
    expect(photoIds).toEqual(["original"]);
  });

  it("roda uma vez só: depois, fotos que você acrescentar ficam", () => {
    const once = dropWheringOriginals(data).data;
    expect(normalizeWardrobe(once).wheringOriginalsRemoved).toBe(true);
    const later = { ...once, pieces: once.pieces.map((p) => (p.id === "1" ? { ...p, photos: ["recorte", "nova"] } : p)) };
    const again = dropWheringOriginals(normalizeWardrobe(later));
    expect(again.photoIds).toEqual([]);
    expect(again.data.pieces[0].photos).toEqual(["recorte", "nova"]);
  });

  it("peças importadas depois chegam só com a foto recortada", () => {
    expect(importPhotoSources({ sourceId: "whering:x", photos: ["data:image/webp;base64,A", "data:image/jpeg;base64,B"] })).toEqual(["data:image/webp;base64,A"]);
    expect(importPhotoSources({ sourceId: "outro:x", photos: ["data:image/png;base64,A", "data:image/jpeg;base64,B", "http://x"] })).toHaveLength(2);
  });
});

describe("limpeza dos comentários do Whering", () => {
  it("tira as linhas de ocasiões e estilo e mantém o resto", () => {
    expect(stripWheringNotes("Blusa X\nOcasiões (Whering): casual, encontro.\nEstilo: chique, sexy.")).toBe("Blusa X");
    expect(stripWheringNotes("Ocasiões (Whering): casual.\nEstilo: sexy.")).toBe("");
    expect(stripWheringNotes("Minha anotação\nTom: turquesa.")).toBe("Minha anotação\nTom: turquesa.");
  });

  it("limpa todas as peças uma vez só", () => {
    const data = { ...emptyWardrobe(), pieces: [normalizePiece({ id: "1", notes: "A\nEstilo: chique." }), normalizePiece({ id: "2", notes: "Estilo: meu jeito" })] };
    const once = cleanWheringNotes(data);
    expect(once.pieces.map((p) => p.notes)).toEqual(["A", "Estilo: meu jeito"]); // sem o ponto final não foi a importação que escreveu
    expect(normalizeWardrobe(once).wheringNotesCleaned).toBe(true);
    const later = { ...once, pieces: [normalizePiece({ id: "1", notes: "Estilo: escrevi depois" })] };
    expect(cleanWheringNotes(normalizeWardrobe(later)).pieces[0].notes).toBe("Estilo: escrevi depois");
  });
});

describe("ordem do menu", () => {
  it("coloca as páginas logo depois da âncora, mantendo o resto da ordem", () => {
    const order = ["dashboard", "beauty", "selfcare", "hobbies", "goals", "shopping", "career", "wardrobe"];
    expect(placeAfter(order, "selfcare", ["wardrobe", "shopping"])).toEqual(["dashboard", "beauty", "selfcare", "wardrobe", "shopping", "hobbies", "goals", "career"]);
    expect(placeAfter(["a", "b"], "x", ["b"])).toEqual(["a", "b"]); // sem âncora: não mexe
    expect(placeAfter(["selfcare", "a"], "selfcare", ["wardrobe"])).toEqual(["selfcare", "wardrobe", "a"]); // inclui quem faltava
  });
});

import { albumsWithPiece, setPieceAlbums, WARDROBE_CARE as CARE_LIST } from "./wardrobe.js";

describe("álbuns (coleções) da peça", () => {
  const albums = [{ id: "a", name: "Trabalho", pieceIds: ["p1"] }, { id: "b", name: "Sair", pieceIds: [] }, { id: "c", name: "Viagem", pieceIds: ["p1", "p2"] }];
  it("lista em quais álbuns a peça está, sem contar o álbum aberto", () => {
    expect(albumsWithPiece(albums, "p1").map((a) => a.name)).toEqual(["Trabalho", "Viagem"]);
    expect(albumsWithPiece(albums, "p1", "a").map((a) => a.name)).toEqual(["Viagem"]);
    expect(albumsWithPiece(albums, "p3")).toEqual([]);
  });
  it("coloca a peça em vários álbuns e tira dos desmarcados, sem mexer nos outros", () => {
    const out = setPieceAlbums(albums, "p1", ["b", "c"]);
    expect(out.map((a) => a.pieceIds)).toEqual([[], ["p1"], ["p1", "p2"]]);
    expect(out[2]).toBe(albums[2]);
  });
  it("peça nova entra no fim do álbum escolhido", () => {
    expect(setPieceAlbums(albums, "novo", ["c"])[2].pieceIds).toEqual(["p1", "p2", "novo"]);
  });
});

describe("cuidados", () => {
  it("tem a opção Não deixar de molho", () => {
    expect(CARE_LIST.map(([, l]) => l)).toContain("Não deixar de molho");
  });
});
