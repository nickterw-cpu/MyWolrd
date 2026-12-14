// Armário digital: listas de opções, formato dos dados e regras puras (busca, filtros, exclusões, looks, calendário).

export const WARDROBE_CATEGORIES = ["Blusas", "Camisetas", "Croppeds", "Calças", "Shorts", "Saias", "Vestidos", "Macacões", "Casacos", "Jaquetas", "Conjuntos", "Roupas esportivas", "Roupas íntimas", "Sapatos", "Bolsas", "Acessórios", "Outros"];
export const DEFAULT_STORES = ["Renner", "C&A", "Riachuelo", "Shein", "Youcom", "Handbook", "Shopee", "Zara"];
export const WARDROBE_SIZES = ["PP", "P", "M", "G", "GG", "34", "36", "38", "40", "42", "44", "Único"];
export const WARDROBE_FABRICS = ["Algodão", "Poliéster", "Viscose", "Linho", "Jeans", "Elastano", "Seda", "Lã", "Outros"];
export const WARDROBE_COLORS = [
  ["Branco", "#FFFFFF"], ["Cru", "#EFE6D2"], ["Bege", "#D8C3A0"], ["Cinza", "#9A9A9A"], ["Preto", "#1E1E1E"], ["Vermelho", "#C0282D"],
  ["Vinho", "#6E1423"], ["Rosa", "#E8A0B4"], ["Terracota", "#C0643F"], ["Marrom", "#6B4226"], ["Verde", "#4E7A4A"], ["Azul", "#2F4F9A"],
  ["Jeans", "#5A7BA6"], ["Roxo", "#6A3D8F"], ["Amarelo", "#E9C33F"], ["Dourado", "#C9A23A"], ["Prata", "#C0C4C8"],
];
export const WARDROBE_OCCASIONS = ["Dia a dia", "Trabalho", "Festa", "Casual", "Esporte", "Praia", "Inverno", "Eventos"];
export const WARDROBE_CARE = [
  ["maquina", "Lavagem na máquina"], ["30", "Máx. 30°C"], ["40", "Máx. 40°C"], ["mao", "Lavagem à mão"], ["semmolho", "Não deixar de molho"], ["naolavar", "Não lavar"],
  ["alvejante", "Pode usar alvejante"], ["semalvejante", "Não usar alvejante"], ["natural", "Secagem natural"], ["secadora", "Secagem em máquina"],
  ["semsecadora", "Não usar secadora"], ["passar", "Pode passar"], ["ferrobaixo", "Ferro em temp. baixa"], ["naopassar", "Não passar"],
  ["aseco", "Lavagem a seco"], ["naoaseco", "Não lavar a seco"],
];

const arr = (v) => (Array.isArray(v) ? v : []);

export function emptyWardrobe() {
  return { pieces: [], albums: [], looks: [], days: {}, stores: [...DEFAULT_STORES] };
}

export function normalizePiece(p) {
  return {
    name: "", category: "Outros", store: "", brand: "", link: "", size: "", fabric: "", price: "", purchaseDate: "", notes: "",
    ...p, colors: arr(p?.colors), occasions: arr(p?.occasions), care: arr(p?.care), photos: arr(p?.photos), favorite: !!p?.favorite,
  };
}

export function normalizeWardrobe(raw) {
  const base = emptyWardrobe();
  if (!raw || typeof raw !== "object") return base;
  return {
    pieces: arr(raw.pieces).map(normalizePiece),
    albums: arr(raw.albums).map((a) => ({ ...a, pieceIds: arr(a.pieceIds) })),
    looks: arr(raw.looks).map((l) => ({ ...l, items: arr(l.items) })),
    days: raw.days && typeof raw.days === "object" ? raw.days : {},
    stores: Array.isArray(raw.stores) ? raw.stores : base.stores,
    ...(raw.wheringOriginalsRemoved ? { wheringOriginalsRemoved: true } : {}),
    ...(raw.wheringNotesCleaned ? { wheringNotesCleaned: true } : {}),
  };
}

export const pieceTitle = (p) => (p?.name || "").trim() || p?.category || "Peça";
export const pieceSubtitle = (p) => [p?.fabric, p?.store].filter(Boolean).join(" · ");

const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// filters: { category, color, size, fabric, store, occasion } (listas: vale qualquer uma) + favorite
const FACET_FIELD = { category: "category", color: "colors", size: "size", fabric: "fabric", store: "store", occasion: "occasions" };

export function searchPieces(pieces, query = "", filters = {}) {
  const q = norm(query).trim();
  return pieces.filter((p) => {
    if (filters.favorite && !p.favorite) return false;
    for (const [facet, field] of Object.entries(FACET_FIELD)) {
      const wanted = filters[facet];
      if (!wanted || !wanted.length) continue;
      const values = Array.isArray(p[field]) ? p[field] : [p[field]];
      if (!values.some((v) => wanted.includes(v))) return false;
    }
    if (!q) return true;
    const text = norm([p.name, p.category, p.brand, p.store, p.fabric, p.size, p.notes, ...(p.colors || []), ...(p.occasions || [])].join(" "));
    return q.split(/\s+/).every((word) => text.includes(word));
  });
}

// Opções de cada filtro: só o que existe no armário, na ordem das listas (lojas em ordem alfabética).
export function facetOptions(pieces) {
  const present = (field) => new Set(pieces.flatMap((p) => (Array.isArray(p[field]) ? p[field] : [p[field]])).filter(Boolean));
  const ordered = (field, order) => {
    const set = present(field);
    const known = order.filter((v) => set.has(v));
    const extra = [...set].filter((v) => !order.includes(v)).sort((a, b) => a.localeCompare(b));
    return [...known, ...extra];
  };
  return {
    category: ordered("category", WARDROBE_CATEGORIES),
    color: ordered("colors", WARDROBE_COLORS.map(([name]) => name)),
    size: ordered("size", WARDROBE_SIZES),
    fabric: ordered("fabric", WARDROBE_FABRICS),
    store: [...present("store")].sort((a, b) => a.localeCompare(b)),
    occasion: ordered("occasions", WARDROBE_OCCASIONS),
  };
}

export function removePiece(data, id) {
  const target = data.pieces.find((p) => p.id === id);
  return {
    data: {
      ...data,
      pieces: data.pieces.filter((p) => p.id !== id),
      albums: data.albums.map((a) => (a.pieceIds.includes(id) ? { ...a, pieceIds: a.pieceIds.filter((x) => x !== id) } : a)),
      looks: data.looks.map((l) => (l.items.some((i) => i.pieceId === id) ? { ...l, items: l.items.filter((i) => i.pieceId !== id) } : l)),
    },
    photoIds: target ? [...target.photos] : [],
  };
}

// Álbuns (coleções) em que a peça está, fora o álbum `exceptId`.
export function albumsWithPiece(albums, pieceId, exceptId) {
  return arr(albums).filter((a) => a.id !== exceptId && arr(a.pieceIds).includes(pieceId));
}

// Deixa a peça exatamente nos álbuns de `albumIds`: entra no fim dos que faltam e sai dos outros.
// Uma peça pode estar em vários álbuns ao mesmo tempo.
export function setPieceAlbums(albums, pieceId, albumIds) {
  const want = new Set(arr(albumIds));
  return arr(albums).map((a) => {
    const has = arr(a.pieceIds).includes(pieceId);
    if (want.has(a.id) === has) return a;
    return { ...a, pieceIds: has ? a.pieceIds.filter((x) => x !== pieceId) : [...arr(a.pieceIds), pieceId] };
  });
}

export function removeLook(data, id) {
  const days = {};
  Object.entries(data.days).forEach(([date, entry]) => { days[date] = { ...entry, lookIds: arr(entry.lookIds).filter((x) => x !== id) }; });
  return { ...data, looks: data.looks.filter((l) => l.id !== id), days };
}

export function referencedPhotoIds(data) {
  return [
    ...data.pieces.flatMap((p) => p.photos),
    ...Object.values(data.days).flatMap((d) => arr(d.photos)),
  ];
}

export function setDayEntry(data, date, entry) {
  const days = { ...data.days };
  const clean = { lookIds: arr(entry.lookIds), photos: arr(entry.photos) };
  if (!clean.lookIds.length && !clean.photos.length) delete days[date];
  else days[date] = clean;
  return { ...data, days };
}

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

// Semanas do mês (domingo a sábado), com os dias de fora do mês para completar. month: 0–11.
export function monthGrid(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const start = new Date(first); start.setUTCDate(1 - first.getUTCDay());
  const last = new Date(Date.UTC(year, month + 1, 0));
  const end = new Date(last); end.setUTCDate(last.getUTCDate() + (6 - last.getUTCDay()));
  const out = [];
  for (const d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) out.push({ date: ymd(d), inMonth: d.getUTCMonth() === month });
  return out;
}

// Organizar: grade centralizada; posições e largura em fração da tela do look.
export function arrangeLookItems(items) {
  const n = items.length;
  if (!n) return [];
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const cellW = 1 / cols, cellH = 1 / rows;
  return items.map((item, index) => {
    const r = Math.floor(index / cols), c = index % cols;
    const inRow = r === rows - 1 ? n - r * cols : cols;
    const offset = (cols - inRow) * cellW / 2;
    return { ...item, x: +(offset + cellW * (c + 0.5)).toFixed(4), y: +(cellH * (r + 0.5)).toFixed(4), w: +(Math.min(cellW, cellH) * 0.82).toFixed(4), rot: 0, z: index + 1 };
  });
}

export const toggleInList = (list, value) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

// Importação (ex.: peças trazidas do Whering). Cada peça traz sourceId para não duplicar se o arquivo for importado de novo.
export const WARDROBE_IMPORT_TYPE = "myworld-wardrobe-import";

export function parseWardrobeImport(text) {
  const raw = JSON.parse(text);
  if (!raw || raw.type !== WARDROBE_IMPORT_TYPE || !Array.isArray(raw.pieces)) throw new Error("Arquivo de importação não reconhecido.");
  return raw.pieces.filter((p) => p && typeof p === "object");
}

export function piecesToImport(data, pieces) {
  const seen = new Set(data.pieces.map((p) => p.sourceId).filter(Boolean));
  return pieces.filter((p) => {
    if (p.sourceId && seen.has(p.sourceId)) return false;
    if (p.sourceId) seen.add(p.sourceId);
    return true;
  });
}

export function mergeImportedPieces(data, pieces) {
  const fresh = piecesToImport(data, pieces).map(normalizePiece);
  const stores = [...data.stores];
  fresh.forEach((p) => { if (p.store && !stores.includes(p.store)) stores.push(p.store); });
  return { ...data, pieces: [...data.pieces, ...fresh], stores };
}

const isWhering = (p) => String(p?.sourceId || "").startsWith("whering:");

// Fotos de um item do arquivo de importação: do Whering vale só o recorte (a original veio com fundo preto).
export function importPhotoSources(item) {
  const srcs = arr(item?.photos).filter((src) => typeof src === "string" && src.startsWith("data:image/"));
  return isWhering(item) ? srcs.slice(0, 1) : srcs;
}

// Limpeza única das peças já importadas do Whering: tira a segunda foto (original com fundo preto).
export function dropWheringOriginals(data) {
  if (data.wheringOriginalsRemoved) return { data, photoIds: [] };
  const photoIds = [];
  const pieces = data.pieces.map((p) => {
    if (!isWhering(p) || p.photos.length < 2) return p;
    photoIds.push(...p.photos.slice(1));
    return { ...p, photos: p.photos.slice(0, 1) };
  });
  return { data: { ...data, pieces, wheringOriginalsRemoved: true }, photoIds };
}

// Linhas que a importação do Whering escreveu nos comentários e que não são para ficar.
const WHERING_NOTE_LINE = /^(Ocasiões \(Whering\):|Estilo:)/;
export const stripWheringNotes = (notes) => String(notes || "").split("\n").filter((line) => !WHERING_NOTE_LINE.test(line.trim()) || !/\.$/.test(line.trim())).join("\n").trim();

// Limpeza única dos comentários de todas as peças.
export function cleanWheringNotes(data) {
  if (data.wheringNotesCleaned) return data;
  return { ...data, wheringNotesCleaned: true, pieces: data.pieces.map((p) => (p.notes && stripWheringNotes(p.notes) !== p.notes ? { ...p, notes: stripWheringNotes(p.notes) } : p)) };
}

// Ordem do menu: põe ids logo depois da âncora (sem âncora, não mexe).
export function placeAfter(order, anchor, ids) {
  if (!order.includes(anchor)) return order;
  const rest = order.filter((id) => !ids.includes(id));
  const at = rest.indexOf(anchor) + 1;
  return [...rest.slice(0, at), ...ids, ...rest.slice(at)];
}
