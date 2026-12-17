import { labelFor } from "@/features/Requirements/requirementLabels";

const KPI_CARDS = [
  ["validSubmissions", "Valid submissions"],
  ["newRequirements", "Completed surveys"],
  ["currentRequirements", "Current active requirements"],
  ["updatesAndCorrections", "Updates / corrections"],
  ["withdrawals", "Withdrawals"],
  ["issueReports", "Issue reports"],
  ["openIssues", "Open issues"],
];

const shortDay = (date) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

// Plain sentences made from the numbers the API sends, nothing else (RFP 7: no invented facts).
const suggestionText = (s) => {
  if (s.kind === "od_demand") {
    const band = s.peakMorningBand ? `, most travel ${labelFor("band", s.peakMorningBand)}` : "";
    return {
      title: `More service, ${s.origin} → ${s.destination}`,
      body: `${s.count.toLocaleString("en-IN")} current requirements, ${s.noDirectShare}% have no direct bus (they change buses, or there is no bus)${band}.`,
    };
  }
  const late = s.lateReports ? ` and ${s.lateReports.toLocaleString("en-IN")} "bus was late" reports` : "";
  return {
    title: `Check punctuality on Route ${s.route}`,
    body: `Lowest punctuality rating (${s.averagePunctuality} of 5, from ${s.rated.toLocaleString("en-IN")} ratings)${late}.`,
  };
};

// Overview tab: the main numbers, the last 14 days and points for officers to look at.
const OverviewTab = ({ data }) => {
  const { kpis, trend, suggestions } = data;
  const peak = Math.max(1, ...trend.map((d) => d.count));

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Overview" className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        {KPI_CARDS.map(([key, label]) => (
          <div key={key} className="rounded-xl border border-input bg-card p-4">
            <div className="text-sm font-medium text-muted-foreground">{label}</div>
            <div className="mt-1.5 text-2xl font-bold">{kpis[key].toLocaleString("en-IN")}</div>
          </div>
        ))}
      </section>
      <p className="-mt-1 text-xs text-muted-foreground">
        Counted on the dates the answers were saved. Issue reports are kept apart from requirements and never added to demand counts.
      </p>

      <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5">
        <div className="flex flex-wrap justify-between gap-2">
          <h2 className="text-base font-semibold">Trend: valid submissions per day, last 14 days</h2>
          <span className="text-xs text-muted-foreground">New requirements, updates and issue reports</span>
        </div>
        <div className="flex h-40 items-end gap-2 border-b border-border">
          {trend.map((d) => (
            <div key={d.date} className="flex h-full flex-1 flex-col items-end justify-end gap-1" title={`${shortDay(d.date)}: ${d.count}`}>
              <span className="w-full text-center text-[10.5px] text-muted-foreground">{d.count}</span>
              <div className="w-full rounded-t bg-primary" style={{ height: `${d.count === 0 ? 2 : Math.max(4, Math.round((d.count / peak) * 110))}px` }} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{shortDay(trend[0].date)}</span>
          <span>{shortDay(trend[trend.length - 1].date)}</span>
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-input bg-card p-5">
        <h2 className="text-base font-semibold">Data-driven suggestions</h2>
        <p className="text-xs text-muted-foreground">
          Worked out from the numbers above, only where at least 5 answers are behind them. Points for officers to review, not decisions.
        </p>
        {suggestions.length === 0 ? (
          <p className="border-t border-border pt-2.5 text-sm text-muted-foreground">Not enough answers in this period to suggest anything yet.</p>
        ) : (
          suggestions.map((s, i) => {
            const { title, body } = suggestionText(s);
            return (
              <div key={s.kind} className="border-t border-border pt-2.5 text-sm">
                <strong>
                  {i + 1}. {title}
                </strong>
                <br />
                <span className="text-muted-foreground">{body}</span>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
};

export default OverviewTab;
