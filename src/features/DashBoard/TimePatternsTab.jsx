import { labelFor } from "@/features/Requirements/requirementLabels";
import BarList from "./BarList";

// Rows from the API -> rows for BarList. A missing answer (value null) is shown as "Not given".
const toRows = (rows, kind) =>
  rows.map((r) => ({
    key: r.value ?? "none",
    label: r.value === null ? "Not given" : labelFor(kind, r.value),
    count: r.count,
    share: r.share,
  }));

// Time patterns tab: when and how often commuters travel, and why. Morning and evening are kept apart (RFP 4).
const TimePatternsTab = ({ data }) => {
  const { total } = data;

  return (
    <section className="flex flex-col gap-5 rounded-xl border border-input bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">Time and travel patterns</h2>
        <span className="text-xs text-muted-foreground">
          Out of {total.toLocaleString("en-IN")} current requirements. Shares can add up to less than 100% where answers are skipped.
        </span>
      </div>

      <div className="flex flex-wrap gap-6">
        <BarList title="Morning travel time" rows={toRows(data.morningBands, "band")} />
        <BarList title="Evening travel time" rows={toRows(data.eveningBands, "band")} color="bg-chart-4" />
      </div>

      <div className="flex flex-wrap gap-6 border-t border-border pt-4">
        <BarList title="Days of travel" rows={toRows(data.travelDays, "travelDays")} />
        <BarList title="Journey frequency" rows={toRows(data.frequency, "journeyFrequency")} />
        <BarList title="Journey purpose" rows={toRows(data.purpose, "journeyPurpose")} />
      </div>

      <p className="text-xs text-muted-foreground">Shown as captured. Options follow the DTC-approved questionnaire.</p>
    </section>
  );
};

export default TimePatternsTab;
