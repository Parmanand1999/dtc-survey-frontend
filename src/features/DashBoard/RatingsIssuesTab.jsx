import { Link } from "react-router-dom";
import { ISSUE_STATUS, categoryLabel, formatHours } from "@/features/Issues/issueLabels";
import BarList from "./BarList";

const RATING_NAMES = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew behaviour", safety: "Safety" };
const n = (value) => value.toLocaleString("en-IN");

// One service rating: the average, how many gave it, and how the 1 to 5 were spread.
const RatingCard = ({ rating }) => {
  const peak = Math.max(1, ...rating.distribution.map((d) => d.count));
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-input p-4">
      <div className="text-sm font-medium text-muted-foreground">{RATING_NAMES[rating.category]}</div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-bold">{rating.average ?? "—"}</span>
        <span className="text-sm text-muted-foreground">{rating.average === null ? "no ratings yet" : "of 5"}</span>
      </div>
      <div className="text-xs text-muted-foreground">
        {n(rating.rated)} rated · {n(rating.notRated)} skipped
      </div>
      <div className="mt-1 flex flex-col gap-1">
        {[...rating.distribution].reverse().map((d) => (
          <div key={d.rating} className="flex items-center gap-2 text-xs" title={`${d.rating} of 5: ${n(d.count)}`}>
            <span className="w-3 text-right text-muted-foreground">{d.rating}</span>
            <div className="h-2 flex-1 rounded bg-muted">
              <div className="h-2 rounded bg-primary" style={{ width: `${Math.round((d.count / peak) * 100)}%` }} />
            </div>
            <span className="w-10 text-right text-muted-foreground">{n(d.count)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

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
      <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">Service ratings (1–5)</h2>
          <span className="text-xs text-muted-foreground">From {n(data.totalRequirements)} current requirements. A skipped rating is not counted as zero.</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {ratings.map((r) => (
            <RatingCard key={r.category} rating={r} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-input bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">Issue reports</h2>
          <span className="text-xs text-muted-foreground">Counted on their own, never added to requirement counts.</span>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          <div className="rounded-xl border border-input p-4">
            <div className="text-sm font-medium text-muted-foreground">Issue reports</div>
            <div className="mt-1 text-2xl font-bold">{n(issues.total)}</div>
          </div>
          <div className="rounded-xl border border-input p-4">
            <div className="text-sm font-medium text-muted-foreground">Open (new + under review)</div>
            <div className="mt-1 text-2xl font-bold">{n(issues.open)}</div>
          </div>
          <div className="rounded-xl border border-input p-4">
            <div className="text-sm font-medium text-muted-foreground">Median handling time</div>
            <div className="mt-1 text-2xl font-bold">{formatHours(issues.handling.medianHours)}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {issues.handling.handledCount === 0
                ? "No report is actioned or closed yet"
                : `From ${n(issues.handling.handledCount)} actioned or closed · average ${formatHours(issues.handling.averageHours)}`}
            </div>
          </div>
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
