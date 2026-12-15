import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import CustomLoader from "@/components/common/CustomLoader";
import { PERMISSIONS } from "@/constants/permissions";
import useAuth from "@/hooks/useAuth";
import { getRequirementApi, revealRequirementPhoneApi } from "@/Services/requirementService";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import RawPayloadViewer from "./RawPayloadViewer";
import RevealPhone from "@/components/common/RevealPhone";
import { STATUS_CHIP, labelFor } from "./requirementLabels";
import ReviewDecisions from "@/features/Review/ReviewDecisions";

const placeRows = (name, place) => ({
  field: name,
  standard: place?.text ? (place.matched ? place.text : `${place.text} (not in master data)`) : "Not given",
  code: place?.id ?? null,
  original: place?.text ?? null, // the name exactly as the citizen saw or typed it
});

const ratingText = (value) => (value ? `${value} of 5` : "Not rated");

// The answer table. "Original response" is only filled where the survey sends the citizen's own words
// (stop names and the comment); for the other questions the system holds just the standard value.
const answerRows = (a) => [
  { field: "Bus use", standard: labelFor("busUseStatus", a.busUseStatus), code: a.busUseStatus },
  { field: "Journey frequency", standard: labelFor("journeyFrequency", a.journeyFrequency), code: a.journeyFrequency },
  { field: "Journey purpose", standard: labelFor("journeyPurpose", a.journeyPurpose), code: a.journeyPurpose },
  { field: "Travel days", standard: labelFor("travelDays", a.travelDays), code: a.travelDays },
  { field: "Morning travel time", standard: labelFor("band", a.morningBand), code: a.morningBand },
  { field: "Evening travel time", standard: labelFor("band", a.eveningBand), code: a.eveningBand },
  placeRows("Starting stop", a.origin),
  placeRows("Ending stop", a.destination),
  { field: "Current way of travel", standard: labelFor("currentMode", a.currentMode), code: a.currentMode },
  { field: "Connectivity", standard: labelFor("connectivity", a.connectivity), code: a.connectivity },
  { field: "Route number", standard: a.routeNumber ?? "—", code: null },
  {
    field: "Improvements wanted",
    standard: a.improvements?.length ? a.improvements.map((i) => labelFor("improvement", i)).join(", ") : "—",
    code: a.improvements?.join(", ") || null,
  },
  { field: "Payment preference", standard: labelFor("paymentPreference", a.paymentPreference), code: a.paymentPreference },
  { field: "Rating: punctuality", standard: ratingText(a.ratings?.punctuality), code: null },
  { field: "Rating: cleanliness", standard: ratingText(a.ratings?.cleanliness), code: null },
  { field: "Rating: crew behaviour", standard: ratingText(a.ratings?.crew), code: null },
  { field: "Rating: safety", standard: ratingText(a.ratings?.safety), code: null },
  { field: "Age group", standard: labelFor("ageGroup", a.ageGroup), code: a.ageGroup },
  { field: "Gender", standard: labelFor("gender", a.gender), code: a.gender },
  { field: "Occupation", standard: labelFor("occupation", a.occupation), code: a.occupation },
  { field: "Comment", standard: a.comment ?? "—", code: null, original: a.comment },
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

// One requirement (RFP 6.2, 6.3): the answers, the versions, and the record details.
const RequirementDetailPage = () => {
  const { requirementId } = useParams();
  const location = useLocation();
  const { can } = useAuth();
  const [state, setState] = useState({ id: null, requirement: null, error: "" });

  useEffect(() => {
    let ignore = false;
    getRequirementApi(requirementId)
      .then((res) => {
        if (!ignore) setState({ id: requirementId, requirement: res.data.data.requirement, error: "" });
      })
      .catch((error) => {
        if (ignore) return;
        const text =
          getErrorCode(error) === "REQUIREMENT_NOT_FOUND"
            ? "This requirement does not exist."
            : getErrorMessage(error, "Could not load this requirement.");
        setState({ id: requirementId, requirement: null, error: text });
      });
    return () => {
      ignore = true;
    };
  }, [requirementId]);

  const backTo = location.state?.from ?? "/requirements";
  const { requirement } = state;

  const back = (
    <Link to={backTo} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft size={16} /> All requirements
    </Link>
  );

  if (state.id !== requirementId) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <CustomLoader />
      </div>
    );
  }

  if (!requirement) {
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
        <h2 className="font-mono text-base font-semibold">{requirement.requirementId}</h2>
        <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${STATUS_CHIP[requirement.status] ?? ""}`}>
          {labelFor("status", requirement.status)}
        </span>
        <span className="text-xs text-muted-foreground">
          Version {requirement.version} · Survey ID {requirement.surveyId} · {labelFor("language", requirement.language)}
        </span>
      </div>

      {requirement.review.needed && (
        <div role="note" className="rounded-lg bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
          Needs review:{" "}
          {requirement.review.reasons.map((reason) => labelFor("reviewReason", reason)).join("; ") ||
            "a stop or route is not in the master data."}
        </div>
      )}

      <ReviewDecisions decisions={requirement.review.decisions} />

      <Section title="Answers">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b-2 border-primary text-xs text-primary">
                <th className="py-2 pr-4 font-semibold">Field</th>
                <th className="py-2 pr-4 font-semibold">Standard value · code</th>
                <th className="py-2 font-semibold">Original response</th>
              </tr>
            </thead>
            <tbody>
              {answerRows(requirement.answers).map((row) => (
                <tr key={row.field} className="border-b border-slate-100 align-top">
                  <td className="py-2 pr-4 font-medium text-muted-foreground">{row.field}</td>
                  <td className="py-2 pr-4">
                    {row.standard}
                    {row.code && <span className="ml-2 font-mono text-xs text-muted-foreground">{row.code}</span>}
                  </td>
                  <td className="max-w-80 whitespace-normal py-2">{row.original ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Record details">
          <dl className="grid grid-cols-2 gap-3">
            <Detail label="Mobile">
              <RevealPhone
                key={requirement.requirementId}
                onReveal={async (reason) => (await revealRequirementPhoneApi(requirement.requirementId, reason)).data.data.phone}
                maskedPhone={requirement.phone}
                canReveal={can(PERMISSIONS.REQUIREMENTS_VIEW_PII)}
              />
            </Detail>
            <Detail label="Received">{formatIst(requirement.createdAt)}</Detail>
            <Detail label="Source">{requirement.sourceTag ?? "—"}</Detail>
            <Detail label="Form">{requirement.formName ?? "—"}</Detail>
            <Detail label="Master data version">{requirement.masterVersion ?? "—"}</Detail>
            <Detail label="Consent">
              {requirement.consent.given ? "Given" : "Not given"}
              {requirement.consent.givenAt && ` · ${formatIst(requirement.consent.givenAt)}`}
              {requirement.consent.noticeVersion && ` · notice ${requirement.consent.noticeVersion}`}
            </Detail>
            {can(PERMISSIONS.REQUIREMENTS_VIEW_PII) && (
              <Detail label="Raw payload (original from RannCX)">
                <RawPayloadViewer key={requirement.requirementId} requirementId={requirement.requirementId} version={requirement.version} />
              </Detail>
            )}
          </dl>
        </Section>

        <Section title="Version history">
          <ol className="flex flex-col gap-2">
            {requirement.versions.map((v) => (
              <li key={v.version} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">v{v.version}</span>
                <span className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${STATUS_CHIP[v.status] ?? ""}`}>
                  {labelFor("status", v.status)}
                </span>
                <span className="text-xs text-muted-foreground">{formatIst(v.createdAt)}</span>
                {v.changeReason && <span className="text-xs">{v.changeReason}</span>}
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </div>
  );
};

export default RequirementDetailPage;
