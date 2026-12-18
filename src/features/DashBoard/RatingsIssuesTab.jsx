import { Link } from "react-router-dom";
import { CircleAlert, MessageSquareWarning, Star, Timer } from "lucide-react";
import { RatingLegend, StarRating, ratingTone } from "@/components/common/StarRating";
import { ISSUE_STATUS, categoryLabel, formatHours } from "@/features/Issues/issueLabels";
import BarList from "./BarList";

const RATING_NAMES = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew behaviour", safety: "Safety" };
const n = (value) => value.toLocaleString("en-IN");

// One service rating: the average, how many gave it, and how the 1 to 5 were spread.
const RatingCard = ({ rating }) => {
  const peak = Math.max(1, ...rating.distribution.map((d) => d.count));
  const tone = ratingTone(rating.average);
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-input p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{RATING_NAMES[rating.category]}</span>
        <span className="text-xs text-muted-foreground" title={`${n(rating.notRated)} skipped this rating`}>
          {n(rating.rated)} rated
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className={`rounded-lg px-2 py-0.5 text-2xl font-bold tabular-nums ${tone.bg} ${tone.text}`}>{rating.average ?? "—"}</span>
        <div className="flex flex-col gap-0.5">
          <StarRating value={rating.average} size={18} />
          <span className="text-xs text-muted-foreground">{rating.average === null ? "No ratings yet" : `of 5 · ${n(rating.notRated)} skipped`}</span>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {[...rating.distribution].reverse().map((d) => (
          <div key={d.rating} className="flex items-center gap-2 text-xs" title={`${d.rating} of 5: ${n(d.count)}`}>
            <span className="flex w-6 shrink-0 items-center justify-end gap-0.5 text-muted-foreground">
              {d.rating}
              <Star className="h-3 w-3 text-amber-400" fill="currentColor" strokeWidth={0} aria-hidden="true" />
            </span>
            <div className="h-2 flex-1 rounded-full bg-muted">
              <div className={`h-2 rounded-full ${ratingTone(d.rating).bar}`} style={{ width: `${Math.round((d.count / peak) * 100)}%` }} />
            </div>
            <span className="w-9 shrink-0 text-right tabular-nums text-muted-foreground">{n(d.count)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// A number tile in the issue colours, like the Overview tab
const IssueTile = ({ label, value, icon: Icon, hint }) => (
  <div className="flex flex-col gap-2 rounded-xl border border-input p-3.5 shadow-xs">
    <div className="flex items-start justify-between gap-2">
      <span className="text-xs font-semibold leading-snug text-muted-foreground">{label}</span>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-chart-2/15 text-chart-5">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
    </div>
    <span className="text-2xl font-bold tabular-nums">{value}</span>
    {hint && <span className="-mt-1 text-xs text-muted-foreground">{hint}</span>}
  </div>
);

// Ratings and issues tab (RFP 7): service ratings by category, then the issue reports with their categories, status and handling time.
const RatingsIssuesTab = ({ data }) => {
  const { ratings, issues } = data;
  const categoryRows = issues.byCategory.map((c) => ({
    key: c.value ?? "none",
    label: c.value === null ? "No category" : categoryLabel(c.value),
    count: c.count,
    share: c.share,
  }));
  const statusRows = Object.entries(issues.byStatus).map(([status, count]) => ({
    key: status,
    label: ISSUE_STATUS[status]?.label ?? status,
    count,
    share: issues.total ? Math.round((count / issues.total) * 1000) / 10 : 0,
  }));

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Service ratings (1–5)</h2>
            <p className="text-xs text-muted-foreground">From {n(data.totalRequirements)} current requirements. A skipped rating is not counted as zero.</p>
          </div>
          <RatingLegend />
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {ratings.map((r) => (
            <RatingCard key={r.category} rating={r} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-input bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">Issue reports</h2>
          <span className="text-xs text-muted-foreground">Counted on their own, never added to requirement counts.</span>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
          <IssueTile label="Issue reports" value={n(issues.total)} icon={MessageSquareWarning} />
          <IssueTile label="Open (new + under review)" value={n(issues.open)} icon={CircleAlert} />
          <IssueTile
            label="Median handling time"
            value={formatHours(issues.handling.medianHours)}
            icon={Timer}
            hint={
              issues.handling.handledCount === 0
                ? "No report is actioned or closed yet"
                : `From ${n(issues.handling.handledCount)} actioned or closed · average ${formatHours(issues.handling.averageHours)}`
            }
          />
        </div>

        <div className="flex flex-wrap gap-6">
          <BarList title="Issue categories" rows={categoryRows} emptyText="No issue reports in this period." />
          <BarList title="Status" rows={statusRows} color="bg-chart-2" emptyText="No issue reports in this period." />
        </div>

        <Link to="/issues" className="self-start text-sm font-semibold text-primary hover:underline">
          All issues →
        </Link>
      </section>
    </div>
  );
};

export default RatingsIssuesTab;
