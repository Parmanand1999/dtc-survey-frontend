import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PERMISSIONS } from "@/constants/permissions";
import useAuth from "@/hooks/useAuth";
import { getRequirementApi, revealRequirementPhoneApi } from "@/Services/requirementService";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import RevealPhone from "@/components/common/RevealPhone";
import { STATUS_CHIP, labelFor } from "./requirementLabels";
import AnswerGroups from "./AnswerGroups";
import VersionHistory from "./VersionHistory";
import ReviewDecisions from "@/features/Review/ReviewDecisions";
import { RecordNotices, RequirementSummary } from "./RequirementSummary";
import RatingCards from "./RatingCards";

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

// Grey blocks in the shape of the page while it loads, so the page does not jump when the data arrives.
const Block = ({ className }) => <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />;
const DetailSkeleton = () => (
  <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading the requirement">
    <Block className="h-7 w-72" />
    <Block className="h-32" />
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <Block className="h-96 lg:col-span-2" />
      <div className="flex flex-col gap-4">
        <Block className="h-56" />
        <Block className="h-40" />
      </div>
    </div>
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
        <DetailSkeleton />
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

      <RecordNotices requirement={requirement} newest={newest} onOpenNewest={() => openVersion(requirement.latestVersion, requirement.latestVersion)} />

      <ReviewDecisions decisions={requirement.review.decisions} />

      <RequirementSummary answers={requirement.answers} />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Section title={`Answers in v${requirement.version} (${labelFor("status", requirement.status).toLowerCase()})`}>
            <div className="mb-4">
              <RatingCards ratings={requirement.answers.ratings} changedKeys={changedKeys} />
            </div>
            {changedKeys.size > 0 && <p className="mb-2 text-xs text-muted-foreground">Highlighted answers were changed in this version.</p>}
            <AnswerGroups answers={requirement.answers} changedKeys={changedKeys} />
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Version history">
            <p className="mb-3 text-xs text-muted-foreground">Select a version to see its answers. Older versions are read-only.</p>
            <VersionHistory versions={requirement.versions} selected={requirement.version} onSelect={(v) => openVersion(v, requirement.latestVersion)} />
          </Section>

          <Section title="Record details">
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5">
              <Detail wide label="Mobile">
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
              <Detail wide label="Consent">
                {requirement.consent.given ? "Given" : "Not given"}
                {requirement.consent.givenAt && ` · ${formatIst(requirement.consent.givenAt)}`}
                {requirement.consent.noticeVersion && ` · notice ${requirement.consent.noticeVersion}`}
              </Detail>
            </dl>
          </Section>
        </div>
      </div>
    </div>
  );
};

export default RequirementDetailPage;
