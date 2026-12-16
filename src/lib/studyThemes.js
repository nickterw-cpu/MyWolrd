// Organiza os temas dos cursos (dez/2026): cada curso sem tema ganha um, pelo nome, descrição e área.
export const DEFAULT_COURSE_THEMES = ["Marketing", "Jornalismo", "Design", "Comunicação", "Dados", "Tecnologia"];

const norm = (text) => String(text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Ordem importa: o primeiro tema que bater vence.
const RULES = [
  ["Jornalismo", ["jornalis", "reportag", "noticia", "apuracao", "entrevista", "telejornal", "radiojornal", "pauta"]],
  ["Design", ["design", "figma", "canva", "ux", "ui ", "photoshop", "illustrator", "tipografia", "identidade visual", "motion", "edicao de video", "after effects", "premiere"]],
  ["Dados", ["dados", "data", "excel", "power bi", "powerbi", "sql", "analytics", "planilha", "estatistic", "dashboard", "looker", "tableau", " bi "]],
  ["Tecnologia", ["programa", "python", "javascript", "html", "css", "inteligencia artificial", " ia ", "chatgpt", "no-code", "nocode", "automac", "tecnologia", "segundo cerebro", "notion", "prompt"]],
  ["Marketing", ["marketing", "crm", "growth", "trafego", "ads", "midia paga", "seo", "branding", "marca", "conteudo", "social media", "redes sociais", "inbound", "e-mail", "email", "funil", "vendas", "copy", "lancamento", "influenc", "performance", "eventos", "endomarketing"]],
  ["Comunicação", ["comunicac", "oratoria", "assessoria", "relacoes publicas", "storytelling", "escrita", "redacao", "falar em publico", "apresenta", "media training", "imprensa"]],
];

export function guessCourseTheme(course, areaName = "") {
  const text = ` ${norm([course?.title, course?.description, areaName].join(" "))} `;
  const hit = RULES.find(([, words]) => words.some((w) => text.includes(w)));
  if (hit) return hit[0];
  const area = String(areaName || "").trim();
  return area || "";
}

// Dá tema aos cursos que ainda não têm e devolve a lista de temas (os novos entram no fim).
export function organizeCourseThemes(study, areas, themes) {
  const list = Array.isArray(study) ? study : [];
  const areaName = new Map((Array.isArray(areas) ? areas : []).map((a) => [a.id, a.name || ""]));
  const themeList = Array.isArray(themes) && themes.length ? [...themes] : [...DEFAULT_COURSE_THEMES];
  const known = new Map(themeList.map((t) => [norm(t), t]));
  let changed = 0;
  const next = list.map((c) => {
    if (!c || c.theme) return c;
    const guess = guessCourseTheme(c, areaName.get(c.areaId));
    if (!guess) return c;
    let theme = known.get(norm(guess));
    if (!theme) { theme = guess; known.set(norm(guess), guess); themeList.push(guess); }
    changed++;
    return { ...c, theme };
  });
  return { study: changed ? next : list, themes: themeList, changed };
}
