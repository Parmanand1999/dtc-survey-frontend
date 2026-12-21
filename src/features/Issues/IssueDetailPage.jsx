import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { AlertTriangle, ArrowLeft, Bus, Clock, MapPin, Route as RouteIcon, Timer } from "lucide-react";
import DetailSkeleton from "@/components/common/DetailSkeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import RevealPhone from "@/components/common/RevealPhone";
import OriginalAnswers from "@/components/common/OriginalAnswers";
import { PERMISSIONS } from "@/constants/permissions";
import useAuth from "@/hooks/useAuth";
import { getIssueApi, revealIssuePhoneApi, updateIssueStatusApi } from "@/Services/issueService";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { labelFor } from "@/features/Requirements/requirementLabels";
import ReviewDecisions from "@/features/Review/ReviewDecisions";
import { ISSUE_STATUS, ISSUE_STATUS_OPTIONS, REVIEW_REASON, categoryLabel, formatHours, waitTone } from "./issueLabels";
import RatingCards from "@/features/Requirements/RatingCards";
import { Notice } from "@/features/Requirements/RequirementSummary";

const NOTE_MAX = 500;

// The place as the master data names it. The citizen's own words follow when they differ (RFP 3.11); a typed place or an
// unknown ID is marked as not in the master data yet, so the officer sees what DTC still has to map (RFP 5).
const PlaceLine = ({ place }) => {
  const given = Boolean(place?.text || place?.id);
  if (!given) return <span className="text-muted-foreground">Not given</span>;
  const name = place.matched ? place.masterName || place.text || place.id : place.text || place.id;
  const wrote = place.matched && place.text && place.text !== name ? place.text : null;
  return (
    <>
      <span className="font-semibold">{name}</span>
      {place.id && <span className="ml-2 font-mono text-[11px] text-muted-foreground">{place.id}</span>}
      {!place.matched && <span className="block text-xs font-medium text-chart-5">Not in the master data yet</span>}
      {wrote && <span className="block text-xs text-muted-foreground">Commuter wrote: {wrote}</span>}
    </>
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

const Section = ({ title, children }) => (
  <section className="rounded-xl border border-slate-200/80 bg-card p-4 shadow-xs">
    <h3 className="mb-3 text-sm font-semibold">{title}</h3>
    {children}
  </section>
);

const Detail = ({ label, children, wide = false }) => (
  <div className={`flex flex-col gap-0.5 ${wide ? "col-span-2" : ""}`}>
    <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
    <dd className="min-w-0 break-words text-sm">{children}</dd>
  </div>
);

const NO_CHANGES = new Set(); // an issue has no versions, so nothing is highlighted as changed

// One issue (RFP 6.6, 7): the answers, the record details, the handling time, and the status, which any
// officer can change with a note. Every change stays in the status history. Nothing is sent to the citizen from here.
const IssueDetailPage = () => {
  const { issueId } = useParams();
  const location = useLocation();
  const { can } = useAuth();
  const [state, setState] = useState({ id: null, issue: null, error: "" });
  const [saving, setSaving] = useState(false);
  const [target, setTarget] = useState(""); // the status the officer picked, not saved yet
  const [note, setNote] = useState("");

  useEffect(() => {
    let ignore = false;
    getIssueApi(issueId)
      .then((res) => {
        if (!ignore) setState({ id: issueId, issue: res.data.data.issue, error: "" });
      })
      .catch((error) => {
        if (ignore) return;
        const text =
          getErrorCode(error) === "ISSUE_NOT_FOUND"
            ? "This issue does not exist."
            : getErrorMessage(error, "Could not load this issue.");
        setState({ id: issueId, issue: null, error: text });
      });
    return () => {
      ignore = true;
    };
  }, [issueId]);

  const saveStatus = async () => {
    const trimmed = note.trim();
    if (!target || target === state.issue.status || !trimmed) return;
    setSaving(true);
    try {
      const res = await updateIssueStatusApi(issueId, target, trimmed);
      setState((s) => ({ ...s, issue: res.data.data.issue }));
      toast.success(`Status changed to ${ISSUE_STATUS[target].label}.`);
      setTarget("");
      setNote("");
    } catch (error) {
      // 409: someone else already set this status. Show the current one again.
      if (error.response) toast.error(getErrorMessage(error, "Could not change the status."));
      else toast.error("Could not reach the server.");
      getIssueApi(issueId)
        .then((res) => setState((s) => ({ ...s, issue: res.data.data.issue })))
        .catch(() => {});
    } finally {
      setSaving(false);
    }
  };

  const backTo = location.state?.from ?? "/issues";
  const { issue } = state;

  const back = (
    <Link to={backTo} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft size={16} /> All issues
    </Link>
  );

  if (state.id !== issueId) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <DetailSkeleton label="Loading the issue" />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p role="alert" className="rounded-lg bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
          {state.error}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {back}

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-mono text-base font-semibold">{issue.issueId}</h2>
        <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${ISSUE_STATUS[issue.status]?.className ?? ""}`}>
          {ISSUE_STATUS[issue.status]?.label ?? issue.status}
        </span>
        <span className="text-xs text-muted-foreground">
          Survey ID {issue.surveyId} · {labelFor("language", issue.language)}
        </span>
        <OriginalAnswers key={issue.issueId} answers={issue.originalAnswers} language={issue.language} />
      </div>

      {issue.needsReview && (
        <Notice icon={AlertTriangle} tone="warning">
          Needs review:{" "}
          {issue.review.reasons.map((reason) => REVIEW_REASON[reason] ?? reason).join("; ") || "a stop or route is not in the master data."}
        </Notice>
      )}

      <ReviewDecisions decisions={issue.review.decisions} />

      <section aria-label="Summary" className="rounded-xl border border-slate-200/80 bg-card p-4 shadow-xs">
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Reported</p>
          <p className="text-lg leading-snug font-semibold">
            {categoryLabel(issue.category)}
            {issue.category && <span className="ml-2 font-mono text-[11px] font-normal text-muted-foreground">{issue.category}</span>}
          </p>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-3 sm:grid-cols-3 xl:grid-cols-5">
          <Fact icon={MapPin} label="Place">
            <PlaceLine place={issue.place} />
          </Fact>
          <Fact icon={RouteIcon} label="Route">
            {issue.route ? (
              <>
                {issue.route.number}
                <span className={`block text-xs ${issue.route.from ? "font-normal text-muted-foreground" : "font-medium text-chart-5"}`}>
                  {issue.route.from ? (issue.route.circular ? `${issue.route.from} (circular)` : `${issue.route.from} ⇄ ${issue.route.to}`) : "Not in the master data yet"}
                </span>
              </>
            ) : (
              "Not given"
            )}
          </Fact>
          <Fact icon={Bus} label="Bus number">
            {issue.busNumber ?? "Not given"}
          </Fact>
          <Fact icon={Clock} label="When it happened">
            {issue.approxTime ? formatIst(issue.approxTime) : "Not given"}
          </Fact>
          <Fact icon={Timer} label="Handling time">
            <span className={waitTone(issue)}>{formatHours(issue.handlingHours)}</span>
            <span className="block text-xs font-normal text-muted-foreground">
              {issue.handled ? (ISSUE_STATUS[issue.status]?.label ?? issue.status).toLowerCase() : "still open"}
            </span>
          </Fact>
        </dl>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Section title="What the commuter reported">
            <div className="flex flex-col gap-4">
              <RatingCards ratings={issue.ratings} changedKeys={NO_CHANGES} />
              <div>
                <h4 className="mb-1 border-b border-slate-100 pb-1 text-xs font-semibold tracking-wide text-primary uppercase">Description</h4>
                {issue.description ? (
                  <p className="rounded-lg bg-slate-50/70 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">{issue.description}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">The commuter did not write a description.</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">Kept exactly as sent, in the commuter&apos;s own words.</p>
              </div>
            </div>
          </Section>

          <Section title="Status history">
            <ol className="flex flex-col gap-2 border-l-2 border-slate-200 pl-3">
              {issue.statusHistory.map((h, index) => (
                <li key={`${h.at}-${index}`} className="relative text-sm">
                  <span
                    aria-hidden="true"
                    className={`absolute top-1.5 -left-[19px] h-2.5 w-2.5 rounded-full border-2 border-white ${index === 0 ? "bg-primary" : "bg-slate-300"}`}
                  />
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${ISSUE_STATUS[h.status]?.className ?? ""}`}>
                      {ISSUE_STATUS[h.status]?.label ?? h.status}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {h.byName ?? "—"} · {formatIst(h.at)}
                    </span>
                  </span>
                  {h.note && <p className="mt-0.5 text-sm">{h.note}</p>}
                </li>
              ))}
            </ol>
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Change status">
            <div className="flex flex-col gap-3">
              <div role="group" aria-label="New status" className="grid grid-cols-2 gap-2">
                {ISSUE_STATUS_OPTIONS.map((option) => {
                  const current = option.value === issue.status;
                  const picked = option.value === target;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={picked || (current && !target)}
                      disabled={saving || current}
                      onClick={() => setTarget(option.value)}
                      className={`h-9 cursor-pointer rounded-lg border px-3 text-sm font-semibold disabled:cursor-default ${
                        picked || (current && !target)
                          ? "border-primary bg-primary text-primary-foreground"
                          : current
                            ? "border-primary/40 bg-secondary text-foreground"
                            : "border-input bg-card text-foreground"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
                Note (required when changing status)
                <Textarea
                  rows={2}
                  maxLength={NOTE_MAX}
                  value={note}
                  disabled={saving}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="For example: shared with the depot manager"
                  className="bg-card font-normal text-foreground"
                />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" disabled={saving || !target || !note.trim()} onClick={saveStatus}>
                  {saving ? "Saving…" : target ? `Change status to ${ISSUE_STATUS[target].label}` : "Change status"}
                </Button>
                {!target && <span className="text-xs text-muted-foreground">Pick the new status first.</span>}
              </div>
              <p className="text-xs text-muted-foreground">
                No message goes to the commuter from here. Follow-ups need DTC&apos;s instruction and the commuter&apos;s consent.
              </p>
            </div>
          </Section>

          <Section title="Record details">
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5">
              <Detail wide label="Mobile">
                <RevealPhone
                  key={issue.issueId}
                  onReveal={async (reason) => (await revealIssuePhoneApi(issue.issueId, reason)).data.data.phone}
                  maskedPhone={issue.phone}
                  canReveal={can(PERMISSIONS.REQUIREMENTS_VIEW_PII)}
                />
              </Detail>
              <Detail label="Received">{formatIst(issue.createdAt)}</Detail>
              <Detail label="Master data version">{issue.masterVersion ?? "—"}</Detail>
              <Detail wide label="Consent">
                {issue.consent.given ? "Given" : "Not given"}
                {issue.consent.givenAt && ` · ${formatIst(issue.consent.givenAt)}`}
                {issue.consent.noticeVersion && ` · notice ${issue.consent.noticeVersion}`}
              </Detail>
            </dl>
          </Section>
        </div>
      </div>
    </div>
  );
};

export default IssueDetailPage;
