// Objetivos do Treino semanal pedidos em dez/2026: corpo e alongamento.
const goal = (id, name) => ({ id: `goal-1226-${id}`, name, deadline: "", status: "andamento", numeric: false, unit: "", start: "", current: "", target: "", measureTypeId: "" });

export const FITNESS_GOAL_SEED = [
  goal("bumbum", "Aumentar o bumbum"),
  goal("quadril", "Aumentar o quadril / diminuir os hip dips"),
  goal("flancos", "Perder os flancos"),
  goal("barriga", "Ter a barriga chapada"),
  goal("espacate", "Alongamento: conseguir fazer o espacate frontal"),
  goal("heel-stretch", "Alongamento: conseguir um heel stretch mais alto"),
  goal("scorpion", "Alongamento: conseguir fazer o scorpion"),
  goal("scale", "Alongamento: conseguir fazer o scale"),
  goal("ponte", "Alongamento: conseguir subir e descer da ponte"),
  goal("parada-de-mao", "Alongamento: conseguir fazer parada de mão"),
];

const norm = (text) => String(text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Acrescenta os objetivos que faltam (sem repetir id nem nome), mantendo os que já existem.
export function addFitnessGoals(goals) {
  const list = Array.isArray(goals) ? goals : [];
  const ids = new Set(list.map((g) => g && g.id));
  const names = new Set(list.map((g) => norm(g && g.name)));
  const missing = FITNESS_GOAL_SEED.filter((g) => !ids.has(g.id) && !names.has(norm(g.name)));
  return { goals: missing.length ? [...list, ...missing] : list, added: missing.length };
}
