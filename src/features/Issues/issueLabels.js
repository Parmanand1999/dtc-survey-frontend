import { humanise } from "@/features/Requirements/requirementLabels";

// Status names and colours. These three are fixed by the backend.
export const ISSUE_STATUS = {
  open: { label: "Open", className: "bg-warning text-warning-foreground" },
  in_progress: { label: "In progress", className: "bg-info text-info-foreground" },
  resolved: { label: "Resolved", className: "bg-success text-success-foreground" },
};

export const ISSUE_STATUS_OPTIONS = Object.entries(ISSUE_STATUS).map(([value, { label }]) => ({ value, label }));

// RannCX sends the category as a short code. The list of allowed codes is not final, so a code that is not
// below still shows, made readable ("late_bus" -> "Late bus"), and nothing breaks.
const CATEGORY = {
  late_bus: "Bus was late",
  bus_not_stopping: "Bus did not stop",
  rude_behaviour: "Crew behaviour",
  overcrowding: "Overcrowding",
  cleanliness: "Dirty bus",
  unsafe_driving: "Unsafe driving",
  overcharging: "Overcharging",
};

export const categoryLabel = (code) => (code ? (CATEGORY[code] ?? humanise(code)) : "—");

export const REVIEW_REASON = {
  route_unmatched: "Route number not in the master data",
  place_unmatched: "Stop not in the master data",
};

// "2 days 3 hours", "5 hours 10 minutes", "12 minutes". Used for the handling time (RFP 7.7).
export const handlingTime = (from, to) => {
  const minutes = Math.max(0, Math.round((new Date(to) - new Date(from)) / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const unit = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  if (days) return hours ? `${unit(days, "day")} ${unit(hours, "hour")}` : unit(days, "day");
  if (hours) return mins ? `${unit(hours, "hour")} ${unit(mins, "minute")}` : unit(hours, "hour");
  return unit(mins, "minute");
};
