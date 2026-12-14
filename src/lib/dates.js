const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const DAYS = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];

export function iso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromIso(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayIso() {
  return iso(new Date());
}

export function addDays(s, n) {
  const d = fromIso(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

export function longLabel(s) {
  const d = fromIso(s);
  return `${DAYS[d.getDay()]} · ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function monthLabel(y, m) {
  const name = MONTHS[m];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${y}`;
}

export function shortMonth(m) {
  return MONTHS[m].slice(0, 3);
}

export function daysInMonth(y, m) {
  return new Date(y, m + 1, 0).getDate();
}

// Luni = 0 … Duminică = 6
export function weekdayMon(y, m, d) {
  return (new Date(y, m, d).getDay() + 6) % 7;
}

// Săptămânile lunii, de luni până duminică, tăiate la marginile lunii.
export function monthWeeks(y, m) {
  const n = daysInMonth(y, m);
  const weeks = [];
  let from = 1;
  while (from <= n) {
    const to = Math.min(n, from + (6 - weekdayMon(y, m, from)));
    weeks.push({ from, to, label: `${from}–${to} ${shortMonth(m)}` });
    from = to + 1;
  }
  return weeks;
}

export function fmt1(x) {
  return (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
}
