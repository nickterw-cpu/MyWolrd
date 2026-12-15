// Agenda completa da semana, levada para Planejamento > Rotinas.
// Dias: 0 = segunda ... 6 = domingo.
const ALL = [0, 1, 2, 3, 4, 5, 6];
const SEM_SEXTA = [0, 1, 2, 3, 5, 6];
const SEG_A_QUI = [0, 1, 2, 3];

const s = (id, days, start, end, text, category) => ({
  id: `agenda-${id}`, text, start, end,
  time: end ? `${start} – ${end}` : start,
  category, days, done: false,
});

export const AGENDA_ROUTINES = [
  {
    id: "agenda-manha", name: "Agenda · Manhã", category: "autocuidado",
    steps: [
      s("acordar-sex", [4], "06:30", "", "Acordar", "pessoal"),
      s("cafe-sex", [4], "06:30", "07:30", "Café da manhã + skincare da manhã + se arrumar", "pessoal"),
      s("sair-sex", [4], "07:30", "", "Sair de casa", "trabalho"),
      s("contorno", SEM_SEXTA, "07:00", "07:15", "Contorno em V + Drenagem Corporal (juntos, 15 min)", "autocuidado"),
      s("cafe", SEM_SEXTA, "07:15", "08:00", "Café da manhã + se arrumar (sem skincare ainda)", "pessoal"),
      s("banho", [0, 2], "09:00", "09:15", "Banho depois do treino (sem lavar o cabelo)", "autocuidado"),
      s("banho-hidratacao", [1], "09:00", "09:40", "Banho depois do treino + cabelo: Hidratação (máscara 15 min + enxaguar)", "autocuidado"),
      s("banho-nutricao", [3], "09:00", "09:40", "Banho depois do treino + cabelo: Nutrição (máscara 15 min + enxaguar)", "autocuidado"),
      s("skin-manha", [0, 2], "09:15", "09:25", "Skincare da manhã (depois do banho)", "autocuidado"),
      s("skin-manha-longo", [1, 3], "09:40", "09:50", "Skincare da manhã (depois do banho)", "autocuidado"),
      s("cabelo-rodizio", [5], "09:00", "10:00", "Cabelo — rodízio de sábado (semana 1: lavagem acidificante · 2: máscara pigmentante · 3: recarga de queratina · 4: reposição de massa)", "autocuidado"),
      s("banho-sab", [5], "10:00", "10:25", "Banho + Skincare da manhã", "autocuidado"),
    ],
  },
  {
    id: "agenda-treino", name: "Treino da semana (agenda)", category: "treino",
    steps: [
      s("treino-seg", [0], "08:00", "09:00", "Treino — Pernas/Glúteo completo (40–45 min)", "treino"),
      s("treino-ter", [1], "08:00", "09:00", "Treino — Costas + Abdômen + Cardio (15 min)", "treino"),
      s("treino-qua", [2], "08:00", "09:00", "Treino — Glúteo isolado (35–40 min)", "treino"),
      s("treino-qui", [3], "08:00", "09:00", "Treino — Alongamento coluna (20–25 min)", "treino"),
      s("treino-sex", [4], "18:00", "18:30", "Treino — Alongamento perna (30 min)", "treino"),
      s("treino-sab", [5], "08:00", "09:00", "Treino — Alongamento perna e coluna (25–30 min)", "treino"),
    ],
  },
  {
    id: "agenda-dia", name: "Agenda · Dia", category: "trabalho",
    steps: [
      s("trabalho", [0, 2], "09:25", "18:00", "Trabalho", "trabalho"),
      s("trabalho-longo", [1, 3], "09:50", "18:00", "Trabalho", "trabalho"),
      s("trabalho-presencial", [4], "07:30", "18:00", "Trabalho presencial", "trabalho"),
      s("chegar-sex", [4], "18:00", "", "Chegar em casa", "pessoal"),
      s("sabado-livre", [5], "10:25", "18:00", "Livre", "pessoal"),
      s("domingo-livre", [6], "08:00", "18:00", "Livre, descanso total", "pessoal"),
      s("almoco", SEG_A_QUI, "12:00", "14:00", "Almoço e descanso (tempo livre)", "pessoal"),
      s("jantar", SEM_SEXTA, "18:00", "19:00", "Jantar (1h)", "pessoal"),
      s("jantar-sex", [4], "18:30", "19:30", "Jantar (1h)", "pessoal"),
    ],
  },
  {
    id: "agenda-noite", name: "Agenda · Noite", category: "autocuidado",
    steps: [
      s("podcast-ia", [0], "19:00", "19:30", "Podcasts IA + Radar", "estudos"),
      s("podcast-curriculo", [1], "19:00", "19:30", "Podcast Currículo", "estudos"),
      s("podcast-sex", [4], "19:30", "20:00", "Podcast Currículo + Contorno em V (15 min junto)", "estudos"),
      s("cerebro", [0, 2], "19:30", "20:30", "Segundo cérebro (1h) + Slim Facial (15 min junto)", "estudos"),
      s("cerebro-novo", [1], "19:30", "20:30", "Segundo cérebro — coisa nova (1h) + Slim Facial (15 min junto)", "estudos"),
      s("cerebro-reforco", [3], "19:30", "20:30", "Segundo cérebro — reforço (1h) + Slim Facial (15 min junto)", "estudos"),
      s("cerebro-sex", [4], "20:00", "20:15", "Segundo cérebro curto + Slim Facial (15 min junto)", "estudos"),
      s("leitura", [5, 6], "19:30", "20:30", "Leitura complementar/opcional (no tempo livre) + Slim Facial (15 min junto)", "estudos"),
      s("banho-sex", [4], "20:15", "20:35", "Banho (o banho do dia na sexta)", "autocuidado"),
      s("led", SEM_SEXTA, "20:30", "20:45", "Máscara de LED (15 min)", "autocuidado"),
      s("lifting", SEM_SEXTA, "20:45", "20:55", "Lifting Facial (10 min)", "autocuidado"),
      s("eyelift", SEM_SEXTA, "20:55", "21:05", "Eye Lift (10 min)", "autocuidado"),
      s("skin-noite", SEM_SEXTA, "21:05", "21:15", "Skincare da noite (no mínimo 30 min antes de dormir)", "autocuidado"),
      s("led-sex", [4], "20:35", "20:50", "Máscara de LED (15 min)", "autocuidado"),
      s("lifting-sex", [4], "20:50", "21:00", "Lifting Facial (10 min)", "autocuidado"),
      s("eyelift-sex", [4], "21:00", "21:10", "Eye Lift (10 min)", "autocuidado"),
      s("skin-noite-sex", [4], "21:10", "21:20", "Skincare da noite (última coisa, no mínimo 30 min antes de dormir)", "autocuidado"),
      s("org-quarto", [0], "21:15", "21:35", "Organização — Quarto (20 min)", "casa"),
      s("org-celular", [1], "21:15", "21:35", "Organização — Celular (20 min)", "casa"),
      s("org-app", [2], "21:15", "21:35", "Organização — App (20 min)", "casa"),
      s("org-armario", [3], "21:15", "21:35", "Organização — Armário digital (20 min)", "casa"),
      s("org-manutencao", [5], "21:15", "21:35", "Organização — Manutenção (20 min)", "casa"),
      s("org-semana", [6], "21:15", "21:35", "Organização — Preparar a semana (20 min)", "casa"),
      s("livre", SEM_SEXTA, "21:35", "23:00", "Livre", "pessoal"),
      s("livre-sex", [4], "21:20", "23:00", "Livre", "pessoal"),
      s("dormir", ALL, "23:00", "", "Dormir", "pessoal"),
    ],
  },
];

const AGENDA_IDS = new Set(AGENDA_ROUTINES.map((r) => r.id));

// Junta a agenda às rotinas que já existem, sem apagar nem repetir nada.
export function addAgendaRoutines(routines) {
  const list = Array.isArray(routines) ? routines : [];
  const have = new Set(list.map((r) => r && r.id));
  const missing = AGENDA_ROUTINES.filter((r) => !have.has(r.id));
  return { routines: missing.length ? [...list, ...missing] : list, changed: missing.length > 0 };
}

// Atualiza a agenda: troca as rotinas da agenda pela versão nova (no mesmo lugar),
// acrescenta as que faltam e deixa as outras rotinas como estão.
export function updateAgendaRoutines(routines) {
  const list = Array.isArray(routines) ? routines : [];
  const byId = new Map(AGENDA_ROUTINES.map((r) => [r.id, r]));
  const replaced = list.map((r) => (r && AGENDA_IDS.has(r.id) ? byId.get(r.id) : r));
  const { routines: out } = addAgendaRoutines(replaced);
  return { routines: out, changed: true };
}
