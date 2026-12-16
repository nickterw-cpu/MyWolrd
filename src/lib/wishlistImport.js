// Lista de compras (dez/2026), levada uma vez para a Wishlist.
// Quarto e Roupas vão para "Minha Wishlist"; Essenciais vão para "Meus essenciais".
const w = (id, name, category, section, group) => ({
  id: `lista-1226-${id}`, name, category, section, essential: section === "essenciais",
  kind: "desejo", status: "desejado", priority: "media", purchaseClass: "unico", purchaseFrequency: "pontual",
  store: "", price: 0, link: "", image: "", desiredDate: "", productDurationDays: 0, nextPurchaseDate: "",
  notes: group ? `Lista de compras · ${group}` : "Lista de compras",
});

export const SHOPPING_LIST_ITEMS = [
  w("estojo", "Estojo", "Quarto", "wishlist", "Quarto e organização"),
  w("caixas", "Caixas organizadoras", "Quarto", "wishlist", "Quarto e organização"),
  w("album-petalas", "Álbum ou pasta para guardar pétalas de flores secas", "Quarto", "wishlist", "Quarto e organização"),
  w("capa-teclado", "Capa de proteção para guardar o teclado", "Quarto", "wishlist", "Quarto e organização"),
  w("org-gaveta", "Organizador de gaveta", "Quarto", "wishlist", "Quarto e organização"),
  w("org-intimas", "Organizador de calcinhas e sutiãs", "Quarto", "wishlist", "Quarto e organização"),
  w("roupao", "Roupão curto de cetim", "Roupas", "wishlist", "Roupas, calçados e acessórios"),
  w("roupas-treino", "Roupas de treino", "Roupas", "wishlist", "Roupas, calçados e acessórios"),
  w("allstar", "All Star branco, de preferência com plataforma", "Roupas", "wishlist", "Roupas, calçados e acessórios"),
  w("bota-branca", "Bota branca de cano alto e salto", "Roupas", "wishlist", "Roupas, calçados e acessórios"),
  w("bota-preta", "Bota preta de cano alto e salto", "Roupas", "wishlist", "Roupas, calçados e acessórios"),
  w("pulseiras-prata", "3 pulseiras prateadas diferentes", "Acessórios", "wishlist", "Roupas, calçados e acessórios"),
  w("pulseiras-ouro", "2 pulseiras douradas diferentes", "Acessórios", "wishlist", "Roupas, calçados e acessórios"),
  w("body-splash", "Body splash", "Higiene", "essenciais", "Corpo e pele"),
  w("desodorante", "Desodorante", "Higiene", "essenciais", "Corpo e pele"),
  w("hidratante-corporal", "Hidratante corporal", "Skincare", "essenciais", "Corpo e pele"),
  w("protetor", "Protetor solar", "Skincare", "essenciais", "Corpo e pele"),
  w("hidratante-facial", "Hidratante facial", "Skincare", "essenciais", "Corpo e pele"),
  w("serum-cilios", "Sérum para crescimento dos cílios", "Skincare", "essenciais", "Corpo e pele"),
  w("gloss-labial", "Gloss labial", "Maquiagem", "essenciais", "Corpo e pele"),
  w("adesivos-espinhas", "Adesivos para espinhas", "Skincare", "essenciais", "Corpo e pele"),
  w("esfoliante", "Esfoliante corporal", "Skincare", "essenciais", "Corpo e pele"),
  w("gloss-capilar", "Gloss capilar", "Haircare", "essenciais", "Cabelo"),
  w("oleo-pontas", "Óleo reparador de pontas", "Haircare", "essenciais", "Cabelo"),
  w("mascara-pigmentante", "Máscara pigmentante", "Haircare", "essenciais", "Cabelo"),
  w("mascara-hidratacao", "Máscara de hidratação", "Haircare", "essenciais", "Cabelo"),
  w("mascara-massa", "Máscara de reposição de massa", "Haircare", "essenciais", "Cabelo"),
  w("mascara-engrossadora", "Máscara engrossadora", "Haircare", "essenciais", "Cabelo"),
  w("mascara-nutricao", "Máscara de nutrição", "Haircare", "essenciais", "Cabelo"),
  w("recarga-queratina", "Recarga de queratina", "Haircare", "essenciais", "Cabelo"),
  w("acidificante", "Acidificante", "Haircare", "essenciais", "Cabelo"),
  w("cremes-cabelo", "Cremes para cabelo (mousse, creme modelador etc.)", "Haircare", "essenciais", "Cabelo"),
  w("spray-dabelle", "Spray revitalizante DaBelle (gel de babosa, óleo de oliva e glicerina)", "Haircare", "essenciais", "Cabelo"),
];

const key = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Acrescenta no topo os itens que ainda não existem (mesmo id ou mesmo nome); nada é apagado nem alterado.
export function addShoppingList(shopping, items = SHOPPING_LIST_ITEMS) {
  const list = Array.isArray(shopping) ? shopping : [];
  const ids = new Set(list.map((s) => s && s.id));
  const names = new Set(list.map((s) => key(s && s.name)));
  const missing = items.filter((it) => !ids.has(it.id) && !names.has(key(it.name)));
  return { shopping: missing.length ? [...missing.map((it) => ({ ...it })), ...list] : list, added: missing.length };
}

// Pedido avulso (dez/2026): só este item entra, sem trazer de volta itens da lista que já foram apagados.
export const EXTRA_ESSENTIALS = [
  w("protetor-labial", "Protetor solar labial", "Skincare", "essenciais", "Corpo e pele"),
];
