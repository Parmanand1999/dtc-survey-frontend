import { labelFor } from "@/features/Requirements/requirementLabels";
import { categoryLabel } from "@/features/Issues/issueLabels";
import { formatIst } from "@/utils/formatDate";
import BarList from "./BarList";

const number = (n) => n.toLocaleString("en-IN");

// Master data age (RFP 5.8). This does not depend on the date range chosen above.
const MasterDataStatus = ({ masterData }) => {
  const { lastChangedAt, daysOld, staleAfterDays, stale } = masterData;
  if (!lastChangedAt) {
    return (
      <p className="rounded-lg border border-input px-3 py-2 text-sm text-muted-foreground">
        No master data has been loaded yet, so there is nothing to check for age.
      </p>
    );
  }
  return (
    <p
      role={stale ? "alert" : "status"}
      className={`rounded-lg border px-3 py-2 text-sm ${stale ? "border-amber-400 bg-amber-50 font-medium" : "border-input text-muted-foreground"}`}
    >
      {stale
        ? `Master data may be out of date: no stop or route was added or changed for ${number(daysOld)} days (limit ${number(staleAfterDays)} days). `
        : `Master data is up to date: last changed ${number(daysOld)} ${daysOld === 1 ? "day" : "days"} ago (limit ${number(staleAfterDays)} days). `}
      Last change: {formatIst(lastChangedAt)}.
    </p>
  );
};

const FIELD_LABELS = {
  journeyFrequency: "Frequency",
  journeyPurpose: "Purpose",
  morningBand: "Morning time",
  eveningBand: "Evening time",
  origin: "Origin",
  destination: "Destination",
  currentMode: "Mode",
  connectivity: "Direct bus?",
  routeNumber: "Route",
  paymentPreference: "Payment",
  ratings: "Any rating",
};

const Card = ({ label, value, hint, warn }) => (
  <div className={`rounded-lg border p-3 ${warn ? "border-amber-400 bg-amber-50" : "border-input"}`}>
    <p className="text-xs font-semibold text-muted-foreground">{label}</p>
    <p className="mt-1 text-xl font-bold">{value}</p>
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

// Data quality tab: how far the numbers can be trusted. Skipped answers are shown as "not given", never guessed.
const DataQualityTab = ({ data }) => (
  <section className="flex flex-col gap-6 rounded-xl border border-input bg-card p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-base font-semibold">Data quality</h2>
      <span className="text-xs text-muted-foreground">From {number(data.total)} current requirements and {number(data.issues.total)} issue reports.</span>
    </div>

    <MasterDataStatus masterData={data.masterData} />

    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
      <Card label="Waiting in the review queue" value={number(data.review.waiting)} hint="Stop or route not in the master list" warn={data.review.waiting > 0} />
      <Card label="Routes not in the master list" value={number(data.review.routesNotInMaster)} hint="Not mapped yet" />
      <Card label="Issue reports without a category" value={number(data.issues.withoutCategory)} />
      <Card label="Issue reports without a route" value={number(data.issues.withoutRoute)} />
    </div>

    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted-foreground">Why records went to review</h3>
      {data.review.reasons.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing was sent to review in this date range.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b border-input text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">Reason</th>
                <th className="py-2 pr-3 text-right font-semibold">Waiting</th>
                <th className="py-2 pr-3 text-right font-semibold">Mapped</th>
                <th className="py-2 text-right font-semibold">Cannot map</th>
              </tr>
            </thead>
            <tbody>
              {data.review.reasons.map((r) => (
                <tr key={r.reason} className="border-b border-input/60">
                  <td className="py-2 pr-3 font-medium">{labelFor("reviewReason", r.reason)}</td>
                  <td className="py-2 pr-3 text-right font-semibold">{number(r.open)}</td>
                  <td className="py-2 pr-3 text-right">{number(r.mapped)}</td>
                  <td className="py-2 text-right">{number(r.cannotMap)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    <BarList
      title="Questions skipped (share of all current requirements that did not answer)"
      rows={data.completeness.map((c) => ({ key: c.field, label: FIELD_LABELS[c.field] ?? categoryLabel(c.field), count: c.notGiven, share: c.notGivenShare }))}
      color="bg-chart-4"
    />
  </section>
);

export default DataQualityTab;
