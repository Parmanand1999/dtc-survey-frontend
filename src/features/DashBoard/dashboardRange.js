// The date range shared by every dashboard tab. IST days, "YYYY-MM-DD", like the backend.
const DAY_MS = 24 * 60 * 60 * 1000;

export const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const addDays = (date, days) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

// Moves a date by whole months; a day the month does not have becomes its last day (31 Aug less 6 months = 28 Feb)
const addMonths = (date, months) => {
  const [y, m, d] = date.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0, 10);
};

// A range is at most 1 year, the same rule as the backend: it may end the day before the same date a year later (1 Jan to 31 Dec; from 29 Feb, 28 Feb)
export const lastDayWithinYear = (from) => {
  const [y, m, d] = from.split("-").map(Number);
  return addDays(new Date(Date.UTC(y + 1, m - 1, d)).toISOString().slice(0, 10), -1);
};
export const firstDayWithinYear = (to) => addDays(addMonths(to, -12), 1);

export const RANGE_PRESETS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "6m", label: "Last 6 months" },
  { value: "1y", label: "Last 1 year" },
];

// Days presets count back whole days; month presets end today and start the day after the same date 6 or 12 months back
export const rangeForPreset = (value) => {
  const to = todayIst();
  if (value === "6m") return { from: addDays(addMonths(to, -6), 1), to };
  if (value === "1y") return { from: firstDayWithinYear(to), to };
  return { from: addDays(to, -(Number(value) - 1)), to };
};

// Which preset a from/to pair is (nothing given = the 30-day default), or "custom"
export const presetOf = (from, to) => {
  if (!from && !to) return "30";
  const found = RANGE_PRESETS.find((p) => {
    const r = rangeForPreset(p.value);
    return r.from === from && r.to === to;
  });
  return found ? found.value : "custom";
};
