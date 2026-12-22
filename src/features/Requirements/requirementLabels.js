// The survey sends short codes ("08_09", "dtc_bus"). Officers should read words.
// The lists below are the codes proposed to RannCX (DTC still has to approve them).
// A code that is not in the lists still shows, made readable ("more_frequency" -> "More frequency"),
// so a new answer option from RannCX never breaks the screen.

const LABELS = {
  rating: { 1: "1 star", 2: "2 stars", 3: "3 stars", 4: "4 stars", 5: "5 stars" },
  busUseStatus: { regular: "Regular bus user", occasional: "Occasional bus user", never: "Does not use the bus" },
  journeyFrequency: {
    daily: "Daily",
    three_four_days: "3–4 days a week",
    one_two_days: "1–2 days a week",
    rarely: "Rarely",
    // Older records may still carry these codes
    weekly: "A few times a week",
    monthly: "A few times a month",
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
  travelDays: { weekdays: "Weekdays (Mon–Fri)", weekends: "Weekends (Sat–Sun)", all_days: "All days (Mon–Sun)" },
  // "Is there a direct DTC bus?" The three answers sent to RannCX as the proposed codes (DTC to approve)
  // no_direct and change_needed are older codes; both meant the same as change_bus
  connectivity: {
    direct: "Direct bus available",
    change_bus: "Need to change bus",
    no_bus: "No bus available",
    no_direct: "Need to change bus",
    change_needed: "Need to change bus",
  },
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
  improvement: {
    new_route: "New route",
    more_frequency: "More frequent buses",
    better_timing: "Better timing",
    direct_bus: "Direct bus",
    cleaner_buses: "Cleaner buses",
    safety: "Safer buses",
    other: "Other",
  },
  paymentPreference: {
    ncmc_card: "NCMC card",
    upi: "UPI",
    cash: "Cash",
    pass: "Travel pass",
    pink_saheli: "Pink Saheli smart card",
  },
  ageGroup: { "18_24": "18–24", "25_34": "25–34", "35_44": "35–44", "45_59": "45–59", "60_plus": "60+", prefer_not_say: "Prefer not to say" },
  gender: { female: "Female", male: "Male", other: "Transgender / other", prefer_not_say: "Prefer not to say" },
  occupation: {
    salaried: "Salaried",
    student: "Student",
    self_employed: "Self-employed",
    daily_wage: "Daily wage",
    homemaker: "Homemaker",
    retired: "Retired",
    other: "Other",
    prefer_not_say: "Prefer not to say",
  },
  language: { en: "English", hi: "Hindi" },
  status: { current: "Current", superseded: "Superseded", corrected: "Replaced by correction", withdrawn: "Withdrawn" },
  reviewReason: {
    origin_unmatched: "Starting stop not in the master data",
    destination_unmatched: "Ending stop not in the master data",
    route_unmatched: "Route number not in the master data",
    place_unmatched: "Stop not in the master data",
  },
};

// Which question of the backend's list each label group belongs to
const LABEL_FIELDS = {
  bus_use_status: "busUseStatus",
  journey_frequency: "journeyFrequency",
  journey_purpose: "journeyPurpose",
  travel_days: "travelDays",
  connectivity: "connectivity",
  current_mode: "currentMode",
  improvements: "improvement",
  payment_preference: "paymentPreference",
  age_group: "ageGroup",
  gender: "gender",
  occupation: "occupation",
};

// Takes the labels of the backend's list, so an answer added there reads properly here too.
export const registerAnswerLabels = (questions) => {
  for (const { field, options } of questions) {
    const group = LABELS[LABEL_FIELDS[field]];
    if (group) for (const { code, label } of options) group[code] = label;
  }
};

export const humanise = (code) => {
  const text = String(code).replace(/(\d)_(\d)/g, "$1–$2").replaceAll("_", " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// "08_09" -> "8–9 AM", "17_18" -> "5–6 PM", "before_07" -> "Before 7 AM", "after_20" -> "After 8 PM"
const timeBand = (code) => {
  const hour = (h) => {
    const n = Number(h) % 24;
    return { n: n % 12 || 12, suffix: n < 12 ? "AM" : "PM" };
  };
  const open = /^(before|after)_(\d{1,2})$/.exec(code);
  if (open) {
    const at = hour(open[2]);
    return `${open[1] === "before" ? "Before" : "After"} ${at.n} ${at.suffix}`;
  }
  const match = /^(\d{1,2})_(\d{1,2})$/.exec(code);
  if (!match) return null;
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

// Bus for the journey as a coloured chip: direct (green), change buses (amber), no bus (red)
export const BUS_CHIP = {
  direct: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  change_bus: "bg-amber-50 text-amber-800 ring-amber-200",
  no_direct: "bg-amber-50 text-amber-800 ring-amber-200",
  change_needed: "bg-amber-50 text-amber-800 ring-amber-200",
  no_bus: "bg-red-50 text-red-700 ring-red-200",
};

export const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
];
