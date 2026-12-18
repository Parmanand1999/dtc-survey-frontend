import { AlertTriangle, ArrowRight, Ban, Briefcase, CalendarDays, History, Repeat, Sunrise, Sunset } from "lucide-react";
import { formatIst } from "@/utils/formatDate";
import { BUS_CHIP, labelFor } from "./requirementLabels";

// One end of the journey: the master data's English name, the ID under it, and an orange note where the stop is not
// in the master data yet (RFP 5), so the officer sees at once that DTC still has to map it.
const Place = ({ title, place }) => {
  const given = Boolean(place?.text || place?.id);
  const name = place?.matched ? place.masterName || place.text || place.id : place?.text || place?.id;
  return (
    <div className="min-w-0 flex-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <p className={`text-base font-semibold leading-snug ${given ? "" : "text-muted-foreground"}`}>{given ? name : "Not given"}</p>
      {given && !place.matched && <p className="text-xs font-medium text-chart-5">Not in the master data yet</p>}
      {given && place.matched && place.id && <p className="font-mono text-[11px] text-muted-foreground">{place.id}</p>}
    </div>
  );
};

const Fact = ({ icon: Icon, label, children }) => (
  <div className="flex items-start gap-2">
    <Icon size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
    <div className="min-w-0">
      <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
      <p className="text-sm font-medium leading-snug">{children}</p>
    </div>
  </div>
);

const orDash = (kind, code) => (code ? labelFor(kind, code) : "—");

// The whole requirement in one look: where from, where to, when, how often and whether a bus exists (RFP 6.2).
// The answer list below carries every other question.
export const RequirementSummary = ({ answers }) => (
  <section aria-label="Summary" className="rounded-xl border border-slate-200/80 bg-card p-4 shadow-xs">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Place title="From" place={answers.origin} />
      <ArrowRight size={20} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <Place title="To" place={answers.destination} />
      <span
        className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${
          BUS_CHIP[answers.connectivity] ?? "bg-muted text-foreground ring-input"
        }`}
      >
        {answers.connectivity ? labelFor("connectivity", answers.connectivity) : "Bus: not given"}
      </span>
    </div>
    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-3 sm:grid-cols-3 xl:grid-cols-5">
      <Fact icon={Sunrise} label="Morning travel">
        {orDash("band", answers.morningBand)}
      </Fact>
      <Fact icon={Sunset} label="Evening travel">
        {orDash("band", answers.eveningBand)}
      </Fact>
      <Fact icon={Repeat} label="How often">
        {orDash("journeyFrequency", answers.journeyFrequency)}
      </Fact>
      <Fact icon={CalendarDays} label="Travel days">
        {orDash("travelDays", answers.travelDays)}
      </Fact>
      <Fact icon={Briefcase} label="Purpose">
        {orDash("journeyPurpose", answers.journeyPurpose)}
      </Fact>
    </dl>
  </section>
);

const NOTICE_TONE = {
  warning: "bg-warning text-warning-foreground",
  info: "bg-secondary text-secondary-foreground",
};

export const Notice = ({ icon: Icon, tone, children }) => (
  <div role="note" className={`flex items-start gap-2 rounded-lg px-3 py-1.5 text-sm font-medium ${NOTICE_TONE[tone]}`}>
    <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
    <div className="min-w-0 flex-1">{children}</div>
  </div>
);

// Withdrawn, older version, needs review: each is one short line with an icon, stacked tightly.
export const RecordNotices = ({ requirement, newest, onOpenNewest }) => {
  const { withdrawal } = newest;
  const review = requirement.review;
  if (!withdrawal && requirement.isLatest && !review.needed) return null;
  return (
    <div className="flex flex-col gap-1.5">
      {withdrawal && (
        <Notice icon={Ban} tone="warning">
          Withdrawn by the commuter on {formatIst(withdrawal.at)}
          {withdrawal.reason ? `. Reason: ${withdrawal.reason}` : ""}. Not counted in current demand and cannot be updated again; the commuter would
          submit a new one.
        </Notice>
      )}
      {!requirement.isLatest && (
        <Notice icon={History} tone="info">
          <span className="flex flex-wrap items-center justify-between gap-x-3">
            <span>You are reading v{requirement.version}, an older version: read-only, not counted in current demand.</span>
            <button type="button" onClick={onOpenNewest} className="cursor-pointer font-semibold text-primary hover:underline">
              Go to the newest version (v{requirement.latestVersion})
            </button>
          </span>
        </Notice>
      )}
      {review.needed && (
        <Notice icon={AlertTriangle} tone="warning">
          Needs review:{" "}
          {review.reasons.map((reason) => labelFor("reviewReason", reason)).join("; ") || "a stop or route is not in the master data."}
        </Notice>
      )}
    </div>
  );
};
