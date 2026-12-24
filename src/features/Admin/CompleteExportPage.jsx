import { useState } from "react";
import { toast } from "react-toastify";
import { Download } from "lucide-react";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { DateField } from "@/components/common/ListFilters";
import { downloadCompleteExportApi } from "@/Services/exportService";
import { getErrorMessage } from "@/utils/apiError";

const FILES = [
  ["Travel requirements", "every version saved in the dates, also old and withdrawn ones"],
  ["Issues", "every complaint received in the dates"],
  ["Issue status history", "who changed a status, why and when"],
  ["Review decisions", "answers that could not be matched"],
  ["Original answers", "what commuters answered, in Hindi or English"],
  ["Audit log", "who did what and when"],
  ["Incidents and tickets", "the incident log and support tickets"],
  ["Deletion records", "what old data was deleted, and who approved"],
  ["Privacy notices", "every approved version, English and Hindi (always all)"],
  ["Officers and roles", "who can sign in and what each role can do (always all)"],
  ["Settings", "how long records are kept"],
];

// One file holds at most a year, so it stays a size a browser can save, however many years the portal keeps.
// Older data: choose its dates (one year at a time).
const RANGES = [
  { value: "30d", label: "Last 30 days" },
  { value: "1y", label: "Last 1 year" },
  { value: "custom", label: "Custom range (at most 1 year)" },
];
const istDay = (daysBack = 0) => new Date(Date.now() + 5.5 * 3600000 - daysBack * 86400000).toISOString().slice(0, 10);
// The last day a range from this day may end on: 1 Jan to 31 Dec (the same rule as the server)
const lastDayWithinYear = (from) => {
  const [y, m, d] = from.split("-").map(Number);
  return new Date(Date.UTC(y + 1, m - 1, d) - 86400000).toISOString().slice(0, 10);
};
// The first day of the year that ends on this day (24 Dec 2026: 25 Dec 2025)
const yearBefore = (day) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y - 1, m - 1, d) + 86400000).toISOString().slice(0, 10);
};
const showDay = (day) => new Date(`${day}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

// With a file download, an error comes back as a Blob: read the message out of it
async function messageFrom(error) {
  const data = error.response?.data;
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text())?.error?.message ?? null;
    } catch {
      return null;
    }
  }
  return getErrorMessage(error, null);
}

// "Admin > Complete data export" (RFP 6g, 8h): everything in an open format, for DTC at any time and at the end of the contract.
const CompleteExportPage = () => {
  const [exporting, setExporting] = useState(false);
  const [doneFile, setDoneFile] = useState("");
  const [range, setRange] = useState("30d");
  const [custom, setCustom] = useState({ from: "", to: "" });

  const today = istDay(0);
  const days = range === "30d" ? { from: istDay(29), to: today } : range === "1y" ? { from: yearBefore(today), to: today } : custom;
  const problem =
    !days.from || !days.to
      ? "Choose the first and the last day."
      : days.from > days.to
        ? "The last day cannot be before the first."
        : days.to > lastDayWithinYear(days.from)
          ? `At most 1 year: from ${showDay(days.from)} the last day is ${showDay(lastDayWithinYear(days.from))}.`
          : "";

  const onExport = async () => {
    setExporting(true);
    setDoneFile("");
    try {
      const res = await downloadCompleteExportApi(days);
      const name = `dtc-export-${days.from}_to_${days.to}.zip`;
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/zip" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);
      setDoneFile(name);
    } catch (error) {
      if (error.response) toast.error((await messageFrom(error)) ?? "Could not make the complete export.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">
          Complete data export <span className="text-sm font-semibold text-muted-foreground">one ZIP of CSV files</span>
        </h2>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Dates
          <select
            className="h-9 min-w-56 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
            value={range}
            disabled={exporting}
            onChange={(e) => setRange(e.target.value)}
          >
            {RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        {range === "custom" && (
          <>
            <DateField label="From" value={custom.from} max={custom.to || today} onChange={(from) => setCustom((c) => ({ ...c, from }))} />
            <DateField label="To" value={custom.to} min={custom.from || undefined} max={today} onChange={(to) => setCustom((c) => ({ ...c, to }))} />
          </>
        )}
        <CustomButton onClick={onExport} loading={exporting} disabled={Boolean(problem)}>
          <Download className="h-4 w-4" /> Start complete export
        </CustomButton>
      </div>
      <p className={`-mt-1 text-xs ${problem && range === "custom" && (custom.from || custom.to) ? "text-destructive" : "text-muted-foreground"}`} aria-live="polite">
        {exporting
          ? "Preparing the file. A year of records can take a few minutes: keep this page open."
          : problem || `${showDay(days.from)} – ${showDay(days.to)}. One file holds at most 1 year; for older data choose its dates.`}
      </p>

      {doneFile && (
        <div role="status" className="rounded-lg bg-success px-3 py-2 text-sm text-success-foreground">
          {doneFile} was downloaded. The export is recorded in the audit log.
        </div>
      )}

      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {FILES.map(([name, what]) => (
          <li key={name} className="rounded-xl border border-input bg-card px-3 py-2.5 shadow-xs">
            <span className="block text-sm font-semibold">{name}</span>
            <span className="block text-xs text-muted-foreground">{what}</span>
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted-foreground">
        Mobile numbers stay hidden. What commuters wrote in their own words is included. Times are in UTC. A README file lists the
        counts.
      </p>
    </div>
  );
};

export default CompleteExportPage;
