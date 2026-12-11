// Endereços diretos para partes da Carreira, ex.: #/carreira/playbook/comunicacao
const CAREER_SECTIONS = ["planos", "oportunidades", "playbook"];
const PLAYBOOK_TABS = ["checklists", "comunicacao"];

export function careerDeepLink(route) {
  const parts = String(route || "").split("/").filter(Boolean);
  if (parts[0] !== "carreira" || !CAREER_SECTIONS.includes(parts[1])) return null;
  const playbookTab = parts[1] === "playbook" && PLAYBOOK_TABS.includes(parts[2]) ? parts[2] : null;
  return { section: parts[1], playbookTab };
}
