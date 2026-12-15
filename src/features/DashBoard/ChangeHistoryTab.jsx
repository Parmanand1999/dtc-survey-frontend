import { Link } from "react-router-dom";
import { formatIst } from "@/utils/formatDate";

const n = (value) => value.toLocaleString("en-IN");

const CHANGE_CARDS = [
  ["newRequirements", "New requirements"],
  ["updates", "Updated by commuter"],
  ["corrections", "Corrected"],
  ["withdrawals", "Withdrawn"],
];

const VERSION_ROWS = [
  ["current", "Current", "the latest valid version of a requirement"],
  ["superseded", "Superseded", "replaced by an update"],
  ["corrected", "Corrected", "replaced by a correction"],
  ["withdrawn", "Withdrawn", "taken back by the commuter"],
];

const TYPE_TEXT = { update: "Update", correction: "Correction", withdrawal: "Withdrawal" };

// Change history tab (RFP 6, 10): what commuters changed, and proof that no version is lost.
const ChangeHistoryTab = ({ data }) => {
  const { changes, versions, reconciliation, recent } = data;

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">Changes in this period</h2>
          <span className="text-xs text-muted-foreground">A correction or update saves a new version; the old one is kept.</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          {CHANGE_CARDS.map(([key, label]) => (
            <div key={key} className="rounded-xl border border-input p-4">
              <div className="text-sm font-medium text-muted-foreground">{label}</div>
              <div className="mt-1 text-2xl font-bold">{n(changes[key])}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-4">
        <section className="flex min-w-0 flex-1 basis-80 flex-col gap-2 rounded-xl border border-input bg-card p-5">
          <h2 className="text-base font-semibold">Versions kept (all time)</h2>
          <p className="text-xs text-muted-foreground">Every version ever saved. Nothing is overwritten or deleted.</p>
          {VERSION_ROWS.map(([key, label, note]) => (
            <div key={key} className="flex items-baseline justify-between gap-3 border-t border-border pt-2 text-sm">
              <span>
                {label} <span className="text-xs text-muted-foreground">· {note}</span>
              </span>
              <strong>{n(versions[key])}</strong>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2 text-sm">
            <span className="font-semibold">Total versions saved</span>
            <strong>{n(versions.total)}</strong>
          </div>
          <div className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
            <span>Older versions kept (superseded + corrected)</span>
            <span>{n(versions.kept)}</span>
          </div>
        </section>

        <section className="flex min-w-0 flex-1 basis-80 flex-col gap-2 rounded-xl border border-input bg-card p-5">
          <h2 className="text-base font-semibold">Do the numbers add up?</h2>
          <p className="text-xs text-muted-foreground">Each requirement has one newest version, and it must be current or withdrawn.</p>
          <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2 text-sm">
            <span>Requirements (reference codes)</span>
            <strong>{n(reconciliation.requirements)}</strong>
          </div>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>Newest version is current</span>
            <strong>{n(reconciliation.withCurrentVersion)}</strong>
          </div>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>Newest version is withdrawn</span>
            <strong>{n(reconciliation.withdrawn)}</strong>
          </div>
          <div
            role="status"
            className={`mt-1 rounded-lg px-3 py-2 text-sm font-medium ${reconciliation.balanced ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}`}
          >
            {reconciliation.balanced
              ? "Everything adds up: current versions plus the withdrawn ones are all the requirements."
              : `${n(reconciliation.inconsistent)} requirement(s) have a newest version that is neither current nor withdrawn. The data needs a look.`}
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-2 rounded-xl border border-input bg-card p-5">
        <h2 className="text-base font-semibold">Latest changes in this period</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No updates, corrections or withdrawals in this period.</p>
        ) : (
          recent.map((r) => (
            <div key={`${r.requirementId}-${r.version}-${r.type}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-t border-border pt-2 text-sm">
              <Link to={`/requirements/${r.requirementId}`} className="font-semibold text-primary hover:underline">
                {r.requirementId}
              </Link>
              <span className="rounded-lg bg-muted px-2 py-0.5 text-xs font-semibold">{TYPE_TEXT[r.type]}</span>
              <span className="text-xs text-muted-foreground">v{r.version} · {formatIst(r.at)}</span>
              {r.reason && <span className="text-xs">Reason given: {r.reason}</span>}
            </div>
          ))
        )}
      </section>
    </div>
  );
};

export default ChangeHistoryTab;
