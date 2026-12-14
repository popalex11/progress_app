// Obiceiurile de pornire ale lui Alex și setările implicite.
// Tot ce e aici se poate schimba din ecranul Obiceiuri.

export const ZONES = ['Corp', 'Minte', 'Relații', 'Casă', 'Bani', 'Creativitate'];

export const KINDS = {
  check: 'Da / Nu',
  minutes: 'Minute',
  rating5: 'Notă 1–5',
  count: 'Număr',
};

export const FREQS = {
  daily: 'Zilnic',
  weekly: 'De N ori pe săptămână',
  free: 'Fără program',
};

export function defaultSettings(today) {
  const h = (o) => ({ status: 'active', start: null, note: false, chips: [], ...o }); // obiceiuri vechi: fără dată de început
  return {
    version: 1,
    habits: [
      h({ id: 'sala', name: 'Sală', zone: 'Corp', kind: 'check', freq: 'weekly', perWeek: 4, hint: '4–7 pe săptămână',
        chips: ['Forță', 'Funcțional', 'Cardio în sală', 'Mobilitate'] }),
      h({ id: 'cardio', name: 'Cardio', zone: 'Corp', kind: 'minutes', freq: 'free', hint: 'fără program' }),
      h({ id: 'stretch', name: 'Stretching', zone: 'Corp', kind: 'check', freq: 'weekly', perWeek: 3, hint: 'țintă 3 pe săptămână, apoi zilnic' }),
      h({ id: 'sauna', name: 'Saună', zone: 'Corp', kind: 'check', freq: 'free', hint: 'când se întâmplă' }),
      h({ id: 'food', name: 'Mâncat sănătos', zone: 'Corp', kind: 'rating5', freq: 'daily', hint: 'notă 1–5' }),
      h({ id: 'resp', name: 'Exerciții de respirație', zone: 'Minte', kind: 'check', freq: 'free', hint: 'când simți nevoia' }),
      h({ id: 'jurnal', name: 'Journaling', zone: 'Minte', kind: 'check', freq: 'daily', hint: 'în caiet' }),
      h({ id: 'compl', name: 'Compliment sau un străin', zone: 'Relații', kind: 'check', freq: 'daily', hint: 'o discuție, un gest', note: true }),
    ],
    // Obiceiurile care vin pe rând, în ordinea asta.
    queue: [
      { id: 'citit', name: 'Citit', zone: 'Minte', kind: 'minutes', freq: 'daily', hint: 'minute', chips: [], note: false },
      { id: 'meditatie', name: 'Meditație', zone: 'Minte', kind: 'minutes', freq: 'daily', hint: 'minute', chips: [], note: false },
    ],
    questions: [
      { id: 'mood', label: 'Dispoziție', good: 'high' },
      { id: 'energy', label: 'Energie', good: 'high' },
      { id: 'stress', label: 'Stres', good: 'low' },
    ],
    work: {
      visible: true,
      fields: [
        { id: 'calls', label: 'Telefoane date' },
        { id: 'takes', label: 'Preluări' },
        { id: 'views', label: 'Vizionări' },
      ],
      weeklyTargets: {},
    },
    reminders: { hours: [16, 20] },
    // Obiceiul nou la care lucrezi acum; următorul vine după ce acesta e stabil.
    building: 'jurnal',
  };
}

export function emptyDay() {
  return { v: {}, notes: {}, workout: null, sleepH: null, rested: null, q: {}, work: {}, workText: '', _t: 0 };
}
