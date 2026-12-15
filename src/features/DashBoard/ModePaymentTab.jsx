import { labelFor } from "@/features/Requirements/requirementLabels";
import BarList from "./BarList";

const toRows = (rows, kind) =>
  rows.map((r) => ({
    key: r.value ?? "none",
    label: r.value === null ? "Not given" : labelFor(kind, r.value),
    count: r.count,
    share: r.share,
  }));

// Mode and payment tab: how commuters travel today, and how they would like to pay.
const ModePaymentTab = ({ data }) => (
  <section className="flex flex-col gap-5 rounded-xl border border-input bg-card p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-base font-semibold">Mode and payment preference</h2>
      <span className="text-xs text-muted-foreground">
        Out of {data.total.toLocaleString("en-IN")} current requirements. Shares can add up to less than 100% where answers are skipped.
      </span>
    </div>

    <div className="flex flex-wrap gap-6">
      <BarList title="Current mode (what commuters use today)" rows={toRows(data.currentMode, "currentMode")} color="bg-chart-2" />
      <BarList title="Preferred payment (a stated preference, not what DTC offers today)" rows={toRows(data.paymentPreference, "paymentPreference")} color="bg-chart-4" />
    </div>
  </section>
);

export default ModePaymentTab;
