// The date range shared by every dashboard tab. IST days, "YYYY-MM-DD", like the backend.
const DAY_MS = 24 * 60 * 60 * 1000;

export const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const addDays = (date, days) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

export const RANGE_PRESETS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

export const rangeForPreset = (days) => {
  const to = todayIst();
  return { from: addDays(to, -(Number(days) - 1)), to };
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
