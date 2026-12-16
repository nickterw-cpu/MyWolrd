// Treino feito em dois lugares: o "Treinei hoje" (fitness.done[data]) e o "feito" das etapas de treino
// das rotinas (step.log[data]). Estas funções mantêm os dois iguais.
const weekdayOf = (date) => (new Date(`${date}T00:00:00`).getDay() + 6) % 7;

// Datas em que alguma etapa de treino foi marcada como feita.
export function trainingDatesFromRoutines(routines, isTraining) {
  const dates = new Set();
  (Array.isArray(routines) ? routines : []).forEach((r) => (r?.steps || []).forEach((step) => {
    if (!isTraining(step)) return;
    Object.entries(step.log || {}).forEach(([date, value]) => { if (value) dates.add(date); });
  }));
  return dates;
}

// Marca (ou desmarca) as etapas de treino daquele dia da semana. Sem etapa de treino no dia, não muda nada.
export function setTrainingDone(routines, date, value, isTraining, stepDays) {
  const day = weekdayOf(date);
  let changed = false;
  const next = (Array.isArray(routines) ? routines : []).map((r) => {
    let touched = false;
    const steps = (r?.steps || []).map((step) => {
      if (!isTraining(step) || !stepDays(step).includes(day)) return step;
      const has = !!step.log?.[date];
      if (has === value) return step;
      touched = true;
      const log = { ...(step.log || {}) };
      if (value) log[date] = true; else delete log[date];
      return { ...step, log };
    });
    if (!touched) return r;
    changed = true;
    return { ...r, steps };
  });
  return changed ? next : routines;
}

// Diferença entre dois mapas/conjuntos de datas.
export function diffDates(before, after) {
  const a = before instanceof Set ? before : new Set(Object.keys(before || {}).filter((k) => before[k]));
  const b = after instanceof Set ? after : new Set(Object.keys(after || {}).filter((k) => after[k]));
  return { added: [...b].filter((d) => !a.has(d)), removed: [...a].filter((d) => !b.has(d)) };
}
