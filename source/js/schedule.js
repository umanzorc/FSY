/* Días de la conferencia y tipos de actividad */
export const DAY_KEYS = ["d0","d1","d2","d3","d4","d5"];

export const KINDS = {
  lead:    "Tú diriges",
  support: "Apoyas",
  gen:     "General"
};

export const allActs = DAYS => DAYS.flatMap(d => d.acts.map(a => ({ ...a, day:d })));
export const find = (DAYS, id) => allActs(DAYS).find(a => a.id === id);
