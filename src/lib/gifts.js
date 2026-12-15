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

const isEle = (x) => /^ele\b/i.test(String(x?.name || "").trim());
const SEED_IDS = new Set(SEED_GIFTS.map((g) => g.id));

// Valor: "159,90" no formulário, número no item da Wishlist.
export const priceToNumber = (v) => {
  if (typeof v === "number") return v;
  const t = String(v || "").replace(/[^\d,.-]/g, "");
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return Number.isFinite(n) ? n : 0;
};
export const numberToPrice = (n) => (Number(n) > 0 ? Number(n).toFixed(2).replace(".", ",") : "");

export const isGiftItem = (item) => item?.kind === "presente";

// Presente <-> item da Wishlist (kind "presente", na seção escolhida).
export function giftToItem(g, sectionId) {
  const x = normalizeGift(g);
  return {
    id: x.id, name: x.name, kind: "presente", giftStatus: x.status, section: sectionId, store: x.store, link: x.link,
    price: priceToNumber(x.price), date: x.date, occasion: x.occasion, notes: x.notes, image: x.image,
  };
}
export function itemToGift(item) {
  return normalizeGift({
    id: item.id, name: item.name || "", status: item.giftStatus, store: item.store || "", link: item.link || "",
    price: numberToPrice(item.price), date: item.date || "", occasion: item.occasion || "", notes: item.notes || "", image: item.image || "",
  });
}

// A página "Ele" criada por engano na versão anterior (só com os presentes de exemplo, sem mais nada).
const isAutoPage = (p) => isEle(p) && !String(p.notes || "").trim() && !(p.checklist || []).length && !(p.links || []).length
  && (p.gifts || []).every((g) => SEED_IDS.has(g?.id));

// Leva os presentes para a seção "Ele" da Wishlist (cria a seção se não existir) e tira a página criada por engano.
// Nada é repetido: presentes que já estão na Wishlist (mesmo id) não entram de novo.
export function moveGiftsToWishlist({ pages, shopping, settings, sections, newSectionId }) {
  const pageList = Array.isArray(pages) ? pages : [];
  const shop = Array.isArray(shopping) ? shopping : [];
  const fromPages = pageList.filter(isEle).flatMap((p) => p.gifts || []);
  const gifts = [...SEED_GIFTS, ...fromPages.filter((g) => g && !SEED_IDS.has(g.id))];
  const nextPages = pageList.filter((p) => !isAutoPage(p)).map((p) => (isEle(p) && p.gifts ? { ...p, gifts: undefined } : p));
  let nextSettings = settings || {};
  let section = (sections || []).find(isEle);
  if (!section) {
    section = { id: newSectionId, name: "Ele" };
    nextSettings = { ...nextSettings, wishlistSections: [...(sections || []), section] };
  }
  const have = new Set(shop.map((it) => it && it.id));
  const add = gifts.filter((g) => !have.has(g.id)).map((g) => giftToItem(g, section.id));
  const removedPage = nextPages.length !== pageList.length;
  return {
    pages: nextPages, shopping: add.length ? [...shop, ...add] : shop, settings: nextSettings, sectionId: section.id,
    changedPages: removedPage || pageList.some((p) => isEle(p) && p.gifts), changedShopping: add.length > 0, changedSettings: nextSettings !== settings,
  };
}
