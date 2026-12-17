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

// Cada curso vai para a área específica dele em Estudos (nunca uma área genérica "Educação"):
// 1) uma área que já existe cujo nome aparece no curso; 2) o assunto reconhecido pelas palavras do curso
// (usa a área desse nome ou cria); 3) sem assunto reconhecido, o próprio curso vira a área (como nos outros estudos).
const SUBJECTS = [
  ["Idiomas", ["ingles", "espanhol", "frances", "italiano", "alemao", "japones", "coreano", "chines", "mandarim", "libras", "idioma", "lingua", "english", "duolingo"]],
  ["Jornalismo", ["jornalis", "reportag", "noticia", "apuracao", "telejornal", "radiojornal", "pauta"]],
  ["Design", ["design", "figma", "canva", " ux", " ui ", "photoshop", "illustrator", "tipografia", "identidade visual", "motion", "edicao de video", "after effects", "premiere", "fotografia"]],
  ["Dados", ["dados", "data", "excel", "power bi", "powerbi", "sql", "analytics", "planilha", "estatistic", "dashboard", "looker", "tableau"]],
  ["Tecnologia", ["programa", "python", "javascript", "html", "css", "inteligencia artificial", " ia ", "chatgpt", "no-code", "nocode", "automac", "tecnologia", "notion", "prompt"]],
  ["Marketing", ["marketing", "crm", "growth", "trafego", "ads", "midia paga", "seo", "branding", "social media", "redes sociais", "inbound", "funil", "vendas", "copy", "lancamento", "influenc", "endomarketing"]],
  ["Comunicação", ["comunicac", "oratoria", "assessoria", "relacoes publicas", "storytelling", "escrita", "redacao", "falar em publico", "media training", "imprensa"]],
  ["Finanças", ["financ", "investiment", "economia", "bolsa de valores", "contabil", "dinheiro"]],
  ["Leitura", ["leitura", "livro", "clube do livro"]],
  ["Música", ["musica", "violao", "piano", "canto", "guitarra", "ukulele", "teclado"]],
  ["Saúde e bem-estar", ["nutric", "yoga", "meditac", "psicolog", "saude", "skincare", "maquiagem"]],
];

export function areaForCourse(course, areas, newId) {
  const list = Array.isArray(areas) ? areas : [];
  const text = ` ${norm([course?.title, course?.description].join(" ")).replace(/[^a-z0-9]+/g, " ")} `;
  const usable = list.filter((a) => a && norm(a.name) && !norm(a.name).startsWith("educa"));
  const byName = usable.filter((a) => text.includes(` ${norm(a.name).replace(/[^a-z0-9]+/g, " ").trim()} `))
    .sort((a, b) => norm(b.name).length - norm(a.name).length)[0];
  if (byName) return { area: byName, areas: list };
  const subject = SUBJECTS.find(([, words]) => words.some((w) => text.includes(w.startsWith(" ") ? w : w)))?.[0];
  const name = subject || String(course?.title || "Sem nome").trim();
  const existing = usable.find((a) => norm(a.name) === norm(name));
  if (existing) return { area: existing, areas: list };
  const area = { id: newId(), name, description: "", image: "" };
  return { area, areas: [...list, area] };
}

// Devolve { hobbies, study, areas, moved, changed }.
export function moveEducationHobbies(hobbies, study, areas, categoryList, newId) {
  const list = Array.isArray(hobbies) ? hobbies : [];
  const toMove = list.filter((h) => h && isEducationCategory(h.category, categoryList));
  if (!toMove.length) return { hobbies, study, areas, moved: [], changed: false };
  let nextAreas = Array.isArray(areas) ? areas : [];
  const courses = toMove.map((h) => {
    const probe = hobbyToCourse(h, "", newId);
    const found = areaForCourse(probe, nextAreas, newId);
    nextAreas = found.areas;
    return { ...probe, areaId: found.area.id };
  });
  return {
    hobbies: list.filter((h) => !toMove.includes(h)),
    study: [...(Array.isArray(study) ? study : []), ...courses],
    areas: nextAreas,
    moved: toMove.map((h) => h.name || "Sem nome"),
    changed: true,
  };
}

// Conserto da primeira versão: os cursos vindos de Hobbies que ficaram na área "Educação" vão cada um para a sua.
// A área "Educação" sai se ficar vazia.
export function segmentHobbyCourses(study, areas, newId) {
  const courses = Array.isArray(study) ? study : [];
  let nextAreas = Array.isArray(areas) ? areas : [];
  const eduIds = new Set(nextAreas.filter((a) => norm(a.name).startsWith("educa")).map((a) => a.id));
  if (!eduIds.size) return { study, areas, changed: false };
  let changed = false;
  const nextStudy = courses.map((c) => {
    if (!c || !c.fromHobby || !eduIds.has(c.areaId)) return c;
    const found = areaForCourse(c, nextAreas, newId);
    nextAreas = found.areas;
    changed = true;
    return { ...c, areaId: found.area.id };
  });
  if (!changed) return { study, areas, changed: false };
  nextAreas = nextAreas.filter((a) => !eduIds.has(a.id) || nextStudy.some((c) => c && c.areaId === a.id));
  return { study: nextStudy, areas: nextAreas, changed: true };
}
