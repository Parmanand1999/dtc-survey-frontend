import { humanise } from "@/features/Requirements/requirementLabels";

// Status names and colours. These four are fixed by the backend (and the approved prototype).
// "Open" in the counts and the Open tab means New + Under review.
export const ISSUE_STATUS = {
  new: { label: "New", className: "bg-warning text-warning-foreground" },
  under_review: { label: "Under review", className: "bg-info text-info-foreground" },
  actioned: { label: "Actioned", className: "bg-success text-success-foreground" },
  closed: { label: "Closed", className: "bg-secondary text-secondary-foreground" },
};

export const ISSUE_STATUS_OPTIONS = Object.entries(ISSUE_STATUS).map(([value, { label }]) => ({ value, label }));

// RannCX sends the category as a short code. These are the codes proposed to RannCX (DTC still has to approve them),
// so a code that is not below still shows, made readable ("late_bus" -> "Late bus"), and nothing breaks.
const CATEGORY = {
  late_bus: "Bus was late",
  bus_not_stopping: "Bus did not stop",
  rude_behaviour: "Crew behaviour",
  overcrowding: "Overcrowding",
  cleanliness: "Dirty bus",
  unsafe_driving: "Unsafe driving",
  overcharging: "Overcharging",
  other: "Other",
};

export const registerCategoryLabels = (questions) => {
  const list = questions.find((q) => q.field === "issue_category");
  for (const { code, label } of list?.options ?? []) CATEGORY[code] = label;
};

export const categoryLabel = (code) => (code ? (CATEGORY[code] ?? humanise(code)) : "—");

export const REVIEW_REASON = {
  route_unmatched: "Route number not in the master data",
  place_unmatched: "Stop not in the master data",
};

// Hours from the API as a short text: "35 minutes", "5.5 hours", "2.4 days". Used for the handling time (RFP 7).
export const formatHours = (hours) => {
  if (hours === null || hours === undefined) return "—";
  const unit = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const round = (n) => Math.round(n * 10) / 10;
  if (hours < 1) return unit(Math.max(1, Math.round(hours * 60)), "minute");
  if (hours < 24) return unit(round(hours), "hour");
  return unit(round(hours / 24), "day");
};

// How long an issue has waited, as a colour: a day or two is normal, a week or more is not. Only a guide for the eye
// (the targets are for DTC to set, RFP 9). An issue that is already actioned or closed is shown calm.
export const waitTone = (issue) => {
  if (issue.handled) return "text-foreground";
  if (issue.handlingHours >= 24 * 7) return "font-semibold text-red-700";
  if (issue.handlingHours >= 24 * 2) return "font-semibold text-amber-700";
  return "text-foreground";
};
