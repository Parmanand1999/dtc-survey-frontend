import { format, parseISO } from "date-fns";
export const formatDate = (isoString, formatString = "dd-MM-yyyy") => {
  try {
    return format(parseISO(isoString ?? isoString), formatString);
  } catch (error) {
    console.error("Error formatting date:", error);
    return ""; // Fallback for invalid dates
  }
};

// Indian time, whatever zone the browser is in: "24 Nov 2026, 2:10 am".
// The incident log and audit log show times this way because the API keeps them in UTC.
const istFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
export const formatIst = (isoString) => {
  try {
    return istFormat.format(new Date(isoString));
  } catch {
    return ""; // Fallback for invalid dates
  }
};
