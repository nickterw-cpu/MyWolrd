// Agenda completa da semana, importada uma vez para Planejamento > Rotinas.
// Dias: 0 = segunda ... 6 = domingo.
const ALL = [0, 1, 2, 3, 4, 5, 6];

const s = (id, days, start, end, text, category) => ({
  id: `agenda-${id}`, text, start, end,
  time: end ? `${start} – ${end}` : start,
  category, days, done: false,
});

export const AGENDA_ROUTINES = [
  {
    id: "agenda-manha", name: "Agenda · Manhã", category: "autocuidado",
    steps: [
      s("contorno", ALL, "07:00", "07:15", "Contorno em V + Drenagem Corporal (juntos, 15 min)", "autocuidado"),
      s("cafe", ALL, "07:15", "08:00", "Café da manhã + se arrumar (sem skincare ainda)", "pessoal"),
      s("banho-hidratacao", [0], "09:00", "09:40", "Banho depois do treino + cabelo: Hidratação (máscara 15 min + enxaguar)", "autocuidado"),
      s("banho-nutricao", [2], "09:00", "09:40", "Banho depois do treino + cabelo: Nutrição (máscara 15 min + enxaguar)", "autocuidado"),
      s("banho", [1, 3, 4, 5], "09:00", "09:15", "Banho depois do treino", "autocuidado"),
      s("skin-manha-longo", [0, 2], "09:40", "09:50", "Skincare da manhã (depois do banho)", "autocuidado"),
      s("skin-manha", [1, 3, 4, 5], "09:15", "09:25", "Skincare da manhã (depois do banho)", "autocuidado"),
    ],
  },
  {
    id: "agenda-treino", name: "Treino da semana (agenda)", category: "treino",
    steps: [
      s("treino-seg", [0], "08:00", "09:00", "Treino — Pernas/Glúteo completo (40–45 min)", "treino"),
      s("treino-ter", [1], "08:00", "09:00", "Treino — Cardio leve + Abdômen (25–30 min)", "treino"),
      s("treino-qua", [2], "08:00", "09:00", "Treino — Glúteo isolado + Costas (35–40 min)", "treino"),
      s("treino-qui", [3], "08:00", "09:00", "Treino — Alongamento coluna (20–25 min)", "treino"),
      s("treino-sex", [4], "08:00", "09:00", "Treino — Alongamento perna (30–35 min)", "treino"),
      s("treino-sab", [5], "08:00", "09:00", "Treino — Alongamento perna e coluna (25–30 min)", "treino"),
      s("treino-dom", [6], "08:00", "09:00", "Treino — Descanso total", "treino"),
    ],
  },
  {
    id: "agenda-dia", name: "Agenda · Dia", category: "trabalho",
    steps: [
      s("trabalho-longo", [0, 2], "09:50", "18:00", "Trabalho", "trabalho"),
      s("trabalho", [1, 3, 4, 5], "09:25", "18:00", "Trabalho", "trabalho"),
      s("domingo-livre", [6], "09:00", "18:00", "Livre, sem trabalho", "pessoal"),
      s("almoco", ALL, "12:00", "14:00", "Almoço e descanso (tempo livre)", "pessoal"),
      s("jantar", ALL, "18:00", "19:00", "Jantar (1h)", "pessoal"),
    ],
  },
  {
    id: "agenda-noite", name: "Agenda · Noite", category: "autocuidado",
    steps: [
      s("podcast-ia", [0], "19:00", "19:30", "Podcasts IA + Radar", "estudos"),
      s("podcast-curriculo", [1, 4], "19:00", "19:30", "Podcast Currículo", "estudos"),
      s("leitura", [0, 2, 4, 5, 6], "19:30", "20:15", "Leitura (45 min) + Slim Facial (15 min junto)", "estudos"),
      s("cerebro-novo", [1], "19:30", "20:15", "Segundo cérebro — coisa nova (45 min) + Slim Facial (15 min junto)", "estudos"),
      s("cerebro-reforco", [3], "19:30", "20:15", "Segundo cérebro — reforço (45 min) + Slim Facial (15 min junto)", "estudos"),
      s("led", ALL, "20:15", "20:30", "Máscara de LED (15 min)", "autocuidado"),
      s("skin-noite", ALL, "20:30", "20:40", "Skincare da noite", "autocuidado"),
      s("lifting", ALL, "20:40", "20:50", "Lifting Facial (10 min)", "autocuidado"),
      s("eyelift", ALL, "20:50", "21:00", "Eye Lift (10 min)", "autocuidado"),
      s("org-quarto", [0], "21:00", "21:20", "Organização — Quarto", "casa"),
      s("org-celular", [1], "21:00", "21:20", "Organização — Celular", "casa"),
      s("org-app", [2], "21:00", "21:20", "Organização — App", "casa"),
      s("org-armario", [3], "21:00", "21:20", "Organização — Armário digital", "casa"),
      s("org-revisao", [4], "21:00", "21:20", "Organização — Revisão", "casa"),
      s("org-manutencao", [5], "21:00", "21:20", "Organização — Manutenção", "casa"),
      s("org-semana", [6], "21:00", "21:20", "Organização — Preparar a semana", "casa"),
      s("cabelo-leavein", [4], "21:20", "", "Cabelo — dormir com leave-in", "autocuidado"),
      s("cabelo-rodizio", [5], "21:20", "", "Cabelo — rodízio de sábado (semana 1: lavagem acidificante · 2: máscara pigmentante · 3: recarga de queratina · 4: reposição de massa)", "autocuidado"),
      s("livre", ALL, "21:20", "23:00", "Livre", "pessoal"),
      s("dormir", ALL, "23:00", "", "Dormir", "pessoal"),
    ],
  },
];

// Junta a agenda às rotinas que já existem, sem apagar nem repetir nada.
export function addAgendaRoutines(routines) {
  const list = Array.isArray(routines) ? routines : [];
  const have = new Set(list.map((r) => r && r.id));
  const missing = AGENDA_ROUTINES.filter((r) => !have.has(r.id));
  return { routines: missing.length ? [...list, ...missing] : list, changed: missing.length > 0 };
}
