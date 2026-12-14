import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ArrowLeft } from "lucide-react";
import CustomLoader from "@/components/common/CustomLoader";
import RevealPhone from "@/components/common/RevealPhone";
import { PERMISSIONS } from "@/constants/permissions";
import useAuth from "@/hooks/useAuth";
import { getIssueApi, revealIssuePhoneApi, updateIssueStatusApi } from "@/Services/issueService";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { labelFor } from "@/features/Requirements/requirementLabels";
import ReviewDecisions from "@/features/Review/ReviewDecisions";
import {
  ISSUE_STATUS,
  ISSUE_STATUS_OPTIONS,
  REVIEW_REASON,
  categoryLabel,
  handlingTime,
} from "./issueLabels";

const ratingText = (value) => (value ? `${value} of 5` : "Not rated");

const placeText = (place) => {
  if (!place?.text) return "Not given";
  return place.matched ? place.text : `${place.text} (not in master data)`;
};

const answerRows = (issue) => [
  { field: "Category", value: categoryLabel(issue.category), code: issue.category },
  { field: "Route number", value: issue.routeNumber ?? "—" },
  { field: "Place", value: placeText(issue.place), code: issue.place.id },
  { field: "When it happened", value: issue.approxTime ? formatIst(issue.approxTime) : "Not given" },
  { field: "Bus number", value: issue.busNumber ?? "—" },
  { field: "Rating: punctuality", value: ratingText(issue.ratings.punctuality) },
  { field: "Rating: cleanliness", value: ratingText(issue.ratings.cleanliness) },
  { field: "Rating: crew behaviour", value: ratingText(issue.ratings.crew) },
  { field: "Rating: safety", value: ratingText(issue.ratings.safety) },
  { field: "Description", value: issue.description ?? "—" },
];

const Section = ({ title, children }) => (
  <section className="rounded-xl border border-slate-200/80 bg-card p-4 shadow-xs">
    <h3 className="mb-3 text-sm font-semibold">{title}</h3>
    {children}
  </section>
);

const Detail = ({ label, children }) => (
  <div className="flex flex-col gap-0.5">
    <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
    <dd className="text-sm">{children}</dd>
  </div>
);

// One issue (RFP 6.6, 7.7): the answers, the record details, and the status, which any officer can change.
const IssueDetailPage = () => {
  const { issueId } = useParams();
  const location = useLocation();
  const { can } = useAuth();
  const [state, setState] = useState({ id: null, issue: null, error: "" });
  const [saving, setSaving] = useState(false);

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

  const changeStatus = async (status) => {
    if (status === state.issue.status) return;
    setSaving(true);
    try {
      const res = await updateIssueStatusApi(issueId, status);
      setState((s) => ({ ...s, issue: res.data.data.issue }));
      toast.success(`Status changed to ${ISSUE_STATUS[status].label}.`);
    } catch (error) {
      // 409: someone else already set this status. Show the current one again.
      if (error.response) toast.error(getErrorMessage(error, "Could not change the status."));
      else toast.error("Could not reach the server.");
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
        <CustomLoader />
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

        <label className="ml-auto flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          Status
          <select
            className="h-9 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground disabled:cursor-wait disabled:opacity-60"
            value={issue.status}
            disabled={saving}
            onChange={(e) => changeStatus(e.target.value)}
          >
            {ISSUE_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {issue.status === "resolved" && issue.resolvedAt && (
        <p role="note" className="rounded-lg bg-success px-3 py-2 text-sm font-medium text-success-foreground">
          Resolved in {handlingTime(issue.createdAt, issue.resolvedAt)} ({formatIst(issue.resolvedAt)}).
        </p>
      )}

      {issue.needsReview && (
        <div role="note" className="rounded-lg bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
          Needs review:{" "}
          {issue.review.reasons.map((reason) => REVIEW_REASON[reason] ?? reason).join("; ") ||
            "a stop or route is not in the master data."}
        </div>
      )}

      <ReviewDecisions decisions={issue.review.decisions} />

      <Section title="What was reported">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <tbody>
              {answerRows(issue).map((row) => (
                <tr key={row.field} className="border-b border-slate-100 align-top">
                  <td className="w-56 py-2 pr-4 font-medium text-muted-foreground">{row.field}</td>
                  <td className="whitespace-normal py-2">
                    {row.value}
                    {row.code && <span className="ml-2 font-mono text-xs text-muted-foreground">{row.code}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Record details">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Detail label="Mobile">
            <RevealPhone
              key={issue.issueId}
              onReveal={async () => (await revealIssuePhoneApi(issue.issueId)).data.data.phone}
              maskedPhone={issue.phone}
              canReveal={can(PERMISSIONS.REQUIREMENTS_VIEW_PII)}
            />
          </Detail>
          <Detail label="Received">{formatIst(issue.createdAt)}</Detail>
          <Detail label="Source">{issue.sourceTag ?? "—"}</Detail>
          <Detail label="Form">{issue.formName ?? "—"}</Detail>
          <Detail label="Master data version">{issue.masterVersion ?? "—"}</Detail>
          <Detail label="Consent">
            {issue.consent.given ? "Given" : "Not given"}
            {issue.consent.givenAt && ` · ${formatIst(issue.consent.givenAt)}`}
            {issue.consent.noticeVersion && ` · notice ${issue.consent.noticeVersion}`}
          </Detail>
        </dl>
      </Section>
    </div>
  );
};

export default IssueDetailPage;
