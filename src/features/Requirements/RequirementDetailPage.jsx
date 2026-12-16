import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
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
import { answerRows } from "./requirementFields";
import VersionHistory from "./VersionHistory";
import ReviewDecisions from "@/features/Review/ReviewDecisions";

const Section = ({ title, children }) => (
  <section className="rounded-xl border border-slate-200/80 bg-card p-4 shadow-xs">
    <h3 className="mb-3 text-sm font-semibold">{title}</h3>
    {children}
  </section>
);

const Detail = ({ label, children, wide = false }) => (
  <div className={`flex flex-col gap-0.5 ${wide ? "col-span-2" : ""}`}>
    <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
    <dd className="text-sm">{children}</dd>
  </div>
);

// One requirement (RFP 6.2, 6.3): the answers, the versions, and the record details.
const RequirementDetailPage = () => {
  const { requirementId } = useParams();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { can } = useAuth();
  const [state, setState] = useState({ id: null, requirement: null, error: "" });

  // The version to read is in the address (?version=2), so refresh and Back keep it. No version means the newest.
  const asked = Number.parseInt(searchParams.get("version") ?? "", 10) || undefined;

  useEffect(() => {
    let ignore = false;
    getRequirementApi(requirementId, asked)
      .then((res) => {
        if (!ignore) setState({ id: requirementId, requirement: res.data.data.requirement, error: "" });
      })
      .catch((error) => {
        if (ignore) return;
        const text =
          getErrorCode(error) === "REQUIREMENT_NOT_FOUND"
            ? asked
              ? `Version ${asked} of this requirement does not exist.`
              : "This requirement does not exist."
            : getErrorMessage(error, "Could not load this requirement.");
        setState({ id: requirementId, requirement: null, error: text });
      });
    return () => {
      ignore = true;
    };
  }, [requirementId, asked]);

  const openVersion = (version, latest) => {
    const next = new URLSearchParams(searchParams);
    if (version === latest) next.delete("version");
    else next.set("version", String(version));
    setSearchParams(next, { state: location.state });
  };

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

  const shown = requirement.versions.find((v) => v.version === requirement.version);
  const newest = requirement.versions[0];
  const changedKeys = new Set(shown?.changes.map((c) => c.field));

  return (
    <div className="flex flex-col gap-4">
      {back}

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-mono text-base font-semibold">{requirement.requirementId}</h2>
        <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${STATUS_CHIP[requirement.status] ?? ""}`}>
          {labelFor("status", requirement.status)}
        </span>
        <span className="text-xs text-muted-foreground">
          Version {requirement.version} of {requirement.latestVersion} · Survey ID {requirement.surveyId} · {labelFor("language", requirement.language)}
        </span>
      </div>

      {newest.withdrawal && (
        <div role="note" className="rounded-lg bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
          Withdrawn by the commuter on {formatIst(newest.withdrawal.at)}
          {newest.withdrawal.reason ? `. Reason: ${newest.withdrawal.reason}` : ""}. History is kept, but this requirement is not counted in current
          demand. It cannot be updated again; the commuter would submit a new one.
        </div>
      )}

      {!requirement.isLatest && (
        <div role="note" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground">
          <span>
            You are reading version {requirement.version}, an older version. It is kept as history, is read-only and is not counted in current demand.
          </span>
          <button type="button" onClick={() => openVersion(requirement.latestVersion, requirement.latestVersion)} className="cursor-pointer font-semibold text-primary hover:underline">
            Go to the newest version (v{requirement.latestVersion})
          </button>
        </div>
      )}

      {requirement.review.needed && (
        <div role="note" className="rounded-lg bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
          Needs review:{" "}
          {requirement.review.reasons.map((reason) => labelFor("reviewReason", reason)).join("; ") ||
            "a stop or route is not in the master data."}
        </div>
      )}

      <ReviewDecisions decisions={requirement.review.decisions} />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Section title={`Answers in v${requirement.version} (${labelFor("status", requirement.status).toLowerCase()})`}>
            {changedKeys.size > 0 && <p className="mb-2 text-xs text-muted-foreground">Highlighted rows were changed in this version.</p>}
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
                  {answerRows(requirement.answers).map((row) => {
                    const changed = changedKeys.has(row.key);
                    return (
                      <tr key={row.key} className={`border-b border-slate-100 align-top ${changed ? "bg-amber-50" : ""}`}>
                        <td className="py-2 pr-4 font-medium text-muted-foreground">
                          {row.field}
                          {changed && <span className="ml-2 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">Changed</span>}
                        </td>
                        <td className="py-2 pr-4">
                          {row.standard}
                          {row.code && <span className="ml-2 font-mono text-xs text-muted-foreground">{row.code}</span>}
                        </td>
                        <td className="max-w-80 whitespace-normal py-2">{row.original ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Version history">
            <p className="mb-2 text-xs text-muted-foreground">Select a version to see its answers. Older versions are read-only.</p>
            <VersionHistory versions={requirement.versions} selected={requirement.version} onSelect={(v) => openVersion(v, requirement.latestVersion)} />
          </Section>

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
                <Detail wide label={`Raw payload of v${requirement.version} (original from RannCX)`}>
                  <RawPayloadViewer key={`${requirement.requirementId}-${requirement.version}`} requirementId={requirement.requirementId} version={requirement.version} />
                </Detail>
              )}
            </dl>
          </Section>
        </div>
      </div>
    </div>
  );
};

export default RequirementDetailPage;
