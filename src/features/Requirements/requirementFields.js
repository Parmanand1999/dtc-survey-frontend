import { labelFor } from "./requirementLabels";

// Every answer on a requirement, in the order the officer reads it. The same list builds the answer table and the
// "what changed" lines, so a field has one name everywhere. `key` is the name the API uses in versions[].changes.
const FIELDS = [
  { key: "busUseStatus", label: "Bus use", kind: "busUseStatus" },
  { key: "journeyFrequency", label: "Journey frequency", kind: "journeyFrequency" },
  { key: "journeyPurpose", label: "Journey purpose", kind: "journeyPurpose" },
  { key: "travelDays", label: "Travel days", kind: "travelDays" },
  { key: "morningBand", label: "Morning travel time", kind: "band" },
  { key: "eveningBand", label: "Evening travel time", kind: "band" },
  { key: "origin", label: "Starting stop", place: true },
  { key: "destination", label: "Ending stop", place: true },
  { key: "currentMode", label: "Current way of travel", kind: "currentMode" },
  { key: "connectivity", label: "Connectivity", kind: "connectivity" },
  { key: "routeNumber", label: "Route number", plain: true },
  { key: "improvements", label: "Improvements wanted", list: "improvement" },
  { key: "paymentPreference", label: "Payment preference", kind: "paymentPreference" },
  { key: "ratings.punctuality", label: "Rating: punctuality", rating: true },
  { key: "ratings.cleanliness", label: "Rating: cleanliness", rating: true },
  { key: "ratings.crew", label: "Rating: crew behaviour", rating: true },
  { key: "ratings.safety", label: "Rating: safety", rating: true },
  { key: "ageGroup", label: "Age group", kind: "ageGroup" },
  { key: "gender", label: "Gender", kind: "gender" },
  { key: "occupation", label: "Occupation", kind: "occupation" },
  { key: "comment", label: "Comment", plain: true },
];

const valueOf = (answers, key) => (key.startsWith("ratings.") ? answers.ratings?.[key.slice(8)] : answers[key]);

const ratingText = (value) => (value ? `${value} of 5` : "Not rated");

const placeRow = (place) => ({
  // Standard value: the master data's English name for the stop ID (masterName, from the API). A typed place or an
  // ID not in the master data shows what was sent, marked "not in master data".
  standard: place?.text || place?.id
    ? place.matched
      ? place.masterName || place.text || place.id
      : `${place.text || place.id} (not in master data)`
    : "Not given",
  code: place?.id ?? null,
  original: place?.text ?? null, // the name exactly as the citizen saw or typed it
});

// The answer table. "Original response" is only filled where the survey sends the citizen's own words
// (stop names and the comment); for the other questions the system holds just the standard value.
export const answerRows = (answers) =>
  FIELDS.map((meta) => {
    const value = valueOf(answers, meta.key);
    const base = { key: meta.key, field: meta.label };
    if (meta.place) return { ...base, ...placeRow(value) };
    if (meta.rating) return { ...base, standard: ratingText(value), code: null };
    if (meta.list) return { ...base, standard: value?.length ? value.map((i) => labelFor(meta.list, i)).join(", ") : "—", code: value?.join(", ") || null };
    if (meta.plain) return { ...base, standard: value ?? "—", code: null, original: meta.key === "comment" ? value : undefined };
    return { ...base, standard: labelFor(meta.kind, value), code: value };
  });

// The answer list in groups, so the officer finds a question by topic. Ratings are not here: they are shown as stars.
const GROUPS = [
  { title: "Journey", keys: ["busUseStatus", "journeyFrequency", "journeyPurpose", "travelDays", "morningBand", "eveningBand", "origin", "destination", "currentMode", "connectivity", "routeNumber"] },
  { title: "Improvements and payment", keys: ["improvements", "paymentPreference"] },
  { title: "About the commuter", keys: ["ageGroup", "gender", "occupation"] },
  { title: "Comment", keys: ["comment"], wide: true },
];

export const answerGroups = (answers) => {
  const rows = new Map(answerRows(answers).map((row) => [row.key, row]));
  return GROUPS.map((g) => ({ title: g.title, rows: g.keys.map((key) => ({ ...rows.get(key), wide: Boolean(g.wide) })) }));
};

const META = Object.fromEntries(FIELDS.map((m) => [m.key, m]));

export const fieldLabel = (key) => META[key]?.label ?? key;

// One value from versions[].changes as words ("08_09" -> "8–9 AM"). Places and improvements arrive as text already.
export const changeValue = (key, value) => {
  const meta = META[key];
  if (value === null || value === undefined || value === "") return "—";
  if (!meta) return String(value);
  if (meta.rating) return ratingText(value);
  if (meta.list) return String(value).split(", ").map((i) => labelFor(meta.list, i)).join(", ");
  if (meta.place || meta.plain) return String(value);
  return labelFor(meta.kind, value);
};
