// Hobbies da categoria "Educação" viram cursos em Estudos (uma vez). O hobby sai de Hobbies.
const norm = (text) => String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function isEducationCategory(category, categoryList = []) {
  const item = (categoryList || []).find((c) => c && (c.id === category || c.name === category));
  return [category, item?.name].some((text) => norm(text).startsWith("educa"));
}

const STATUS = { praticando: "estudando", "quero experimentar": "para estudar", pausado: "pausado" };

export function hobbyToCourse(hobby, areaId, newId) {
  const extra = [
    hobby.goal ? `Objetivo: ${hobby.goal}` : "",
    hobby.frequency ? `Frequência: ${hobby.frequency}` : "",
    hobby.level ? `Nível: ${hobby.level}` : "",
    hobby.materials ? `Materiais: ${hobby.materials}` : "",
    hobby.notes || "",
  ].filter(Boolean).join("\n");
  const price = Number(hobby.cost) || 0;
  return {
    id: newId(), areaId, title: hobby.name || "Sem nome", description: hobby.description || "",
    status: STATUS[hobby.status] || "para estudar", progress: Number(hobby.progress) || 0,
    links: hobby.link ? [{ id: newId(), label: "", url: hobby.link }] : [], link: "",
    hours: hobby.timeSpent || "", deadline: "", image: hobby.image || "", notes: extra,
    paymentMode: price > 0 ? "pago" : "gratuito", price: price > 0 ? price : "",
    priority: hobby.priority || "", certificate: "", certificateName: "", fromHobby: hobby.id,
  };
}

// Devolve { hobbies, study, areas, moved, changed }. Os cursos entram numa área "Educação" (criada se não existir).
export function moveEducationHobbies(hobbies, study, areas, categoryList, newId) {
  const list = Array.isArray(hobbies) ? hobbies : [];
  const toMove = list.filter((h) => h && isEducationCategory(h.category, categoryList));
  if (!toMove.length) return { hobbies, study, areas, moved: [], changed: false };
  let nextAreas = Array.isArray(areas) ? areas : [];
  let area = nextAreas.find((a) => norm(a.name).startsWith("educa"));
  if (!area) { area = { id: newId(), name: "Educação", description: "", image: "" }; nextAreas = [...nextAreas, area]; }
  const courses = toMove.map((h) => hobbyToCourse(h, area.id, newId));
  return {
    hobbies: list.filter((h) => !toMove.includes(h)),
    study: [...(Array.isArray(study) ? study : []), ...courses],
    areas: nextAreas,
    moved: toMove.map((h) => h.name || "Sem nome"),
    changed: true,
  };
}
