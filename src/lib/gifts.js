// Presentes numa página pessoal (ex.: "Ele"): os que já dei e os que quero dar.
import { GIFT_SEED_IMAGES } from "./giftSeedImages.js";

export const GIFT_STATUSES = [["dei", "Já dei"], ["quero", "Quero dar"]];

export function emptyGift(status = "dei") {
  return { id: "", name: "", status, store: "", link: "", price: "", date: "", occasion: "", notes: "", image: "" };
}

export function normalizeGift(g) {
  const base = emptyGift();
  const out = { ...base, ...(g && typeof g === "object" ? g : {}) };
  if (!GIFT_STATUSES.some(([id]) => id === out.status)) out.status = "dei";
  return out;
}

// Já dei: mais recentes primeiro (sem data no fim). Quero dar: na ordem em que foram anotados.
export function giftsByStatus(gifts, status) {
  const list = (Array.isArray(gifts) ? gifts : []).map(normalizeGift).filter((g) => g.status === status);
  if (status !== "dei") return list;
  return list.map((g, i) => [g, i]).sort(([a, ia], [b, ib]) => (b.date || "").localeCompare(a.date || "") || ia - ib).map(([g]) => g);
}

export const SEED_GIFTS = [
  {
    ...emptyGift("dei"), id: "gift-blusa-olhos", name: "Camiseta Only You personalizada (preta), com os meus olhos atrás",
    store: "Urbtee", link: "https://urbtee.com.br/produtos/only-you-tee-personalizada/", price: "159,90",
    notes: "Comprei a preta. Atrás: \"Only You\", a foto dos meus olhos, código do Spotify, nome e data de namoro. Preço do site na época.",
    image: GIFT_SEED_IMAGES.blusa,
  },
  {
    ...emptyGift("dei"), id: "gift-colar-relicario", name: "Colar relicário em formato de livro, que abre com 2 fotos",
    store: "Dacas", link: "https://www.dacasshop.com.br/produtos/colar-relicario-livro-minimalista-personalizado-com2-fotos-banhado-a-prata/",
    notes: "Banhado a prata, personalizado: inicial na frente e duas fotos dentro.",
    image: GIFT_SEED_IMAGES.colar,
  },
  {
    ...emptyGift("dei"), id: "gift-livro-eu-te-amo", name: "Livro \"Eu te amo porque…: 25 grandes (e pequenos) motivos que tornam você incrível\"",
    store: "Amazon", date: "2026-05-24", notes: "Capa dura. Data = dia do pedido na Amazon.",
    image: GIFT_SEED_IMAGES.livro,
  },
  {
    ...emptyGift("dei"), id: "gift-cartao-nike", name: "Cartão-presente da Nike",
    store: "Nike", price: "300,00", notes: "Valor de cabeça (acho que foi R$ 300); confirmar.",
  },
];

const isElePage = (p) => /^ele\b/i.test(String(p?.name || "").trim());

// Coloca os presentes na página "Ele" (cria a página se não existir), sem repetir nem apagar nada.
export function addSeedGifts(pages, newId) {
  const list = Array.isArray(pages) ? pages : [];
  const idx = list.findIndex(isElePage);
  if (idx < 0) {
    const page = { id: newId, name: "Ele", notes: "", checklist: [], links: [], gifts: SEED_GIFTS.map((g) => ({ ...g })) };
    return { pages: [...list, page], changed: true, created: true };
  }
  const page = list[idx];
  const have = new Set((page.gifts || []).map((g) => g && g.id));
  const missing = SEED_GIFTS.filter((g) => !have.has(g.id));
  if (!missing.length) return { pages: list, changed: false, created: false };
  const next = list.slice();
  next[idx] = { ...page, gifts: [...(page.gifts || []), ...missing.map((g) => ({ ...g }))] };
  return { pages: next, changed: true, created: false };
}
