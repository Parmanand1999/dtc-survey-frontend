// The survey sends short codes ("08_09", "dtc_bus"). Officers should read words.
// A code that is not in the lists below still shows, made readable ("more_frequency" -> "More frequency"),
// so a new answer option from RannCX never breaks the screen.

const LABELS = {
  busUseStatus: { regular: "Regular bus user", occasional: "Occasional bus user", never: "Does not use the bus" },
  journeyFrequency: {
    daily: "Daily",
    weekly: "A few times a week",
    monthly: "A few times a month",
    rarely: "Rarely",
  },
  journeyPurpose: {
    work: "Work",
    education: "Education",
    business: "Business",
    shopping: "Shopping",
    medical: "Medical",
    leisure: "Leisure",
    other: "Other",
  },
  travelDays: { weekdays: "Weekdays", weekends: "Weekends", all_days: "All days" },
  currentMode: {
    dtc_bus: "DTC bus",
    cluster_bus: "Cluster bus",
    metro: "Metro",
    auto: "Auto-rickshaw",
    cab: "Cab",
    two_wheeler: "Two-wheeler",
    car: "Car",
    walk: "Walking",
    other: "Other",
  },
  paymentPreference: { ncmc_card: "NCMC card", upi: "UPI", cash: "Cash", pink_saheli: "Pink Saheli smart card" },
  language: { en: "English", hi: "Hindi" },
  status: { current: "Current", superseded: "Superseded", corrected: "Corrected", withdrawn: "Withdrawn" },
  reviewReason: {
    origin_unmatched: "Starting stop not in the master data",
    destination_unmatched: "Ending stop not in the master data",
    route_unmatched: "Route number not in the master data",
    place_unmatched: "Stop not in the master data",
  },
};

export const humanise = (code) => {
  const text = String(code).replace(/(\d)_(\d)/g, "$1–$2").replaceAll("_", " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// "08_09" -> "8–9 AM" (morning) / "5–6 PM" style for any two-hour code like "17_18"
const timeBand = (code) => {
  const match = /^(\d{1,2})_(\d{1,2})$/.exec(code);
  if (!match) return null;
  const hour = (h) => {
    const n = Number(h) % 24;
    return { n: n % 12 || 12, suffix: n < 12 ? "AM" : "PM" };
  };
  const from = hour(match[1]);
  const to = hour(match[2]);
  return from.suffix === to.suffix
    ? `${from.n}–${to.n} ${to.suffix}`
    : `${from.n} ${from.suffix}–${to.n} ${to.suffix}`;
};

// kind: a key of LABELS, or "band" for morning/evening bands. Nothing given (null) shows a dash.
export const labelFor = (kind, code) => {
  if (code === null || code === undefined || code === "") return "—";
  if (kind === "band") return timeBand(code) ?? humanise(code);
  return LABELS[kind]?.[code] ?? humanise(code);
};

export const STATUS_CHIP = {
  current: "bg-success text-success-foreground",
  superseded: "bg-secondary text-secondary-foreground",
  corrected: "bg-info text-info-foreground",
  withdrawn: "bg-warning text-warning-foreground",
};

export const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
];
