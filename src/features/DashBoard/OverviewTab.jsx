import { useState } from "react";
import { CircleAlert, ClipboardCheck, Clock, Inbox, MessageSquareWarning, PencilLine, Route, TrendingUp, Undo2 } from "lucide-react";
import { labelFor } from "@/features/Requirements/requirementLabels";

// tone: which family a number belongs to. "all" counts everything that came in; requirement and issue numbers are never mixed.
const KPI_CARDS = [
  { key: "validSubmissions", label: "Valid submissions", icon: Inbox, tone: "all" },
  { key: "newRequirements", label: "Completed surveys", icon: ClipboardCheck, tone: "requirement" },
  { key: "currentRequirements", label: "Current active requirements", icon: Route, tone: "requirement" },
  { key: "updatesAndCorrections", label: "Updates / corrections", icon: PencilLine, tone: "requirement" },
  { key: "withdrawals", label: "Withdrawals", icon: Undo2, tone: "requirement" },
  { key: "issueReports", label: "Issue reports", icon: MessageSquareWarning, tone: "issue" },
  { key: "openIssues", label: "Open issues", icon: CircleAlert, tone: "issue" },
];

const TONES = {
  all: { card: "border-primary bg-primary text-primary-foreground", icon: "bg-white/15 text-primary-foreground", label: "text-primary-foreground/85" },
  requirement: { card: "border-input bg-card", icon: "bg-primary/10 text-primary", label: "text-muted-foreground" },
  issue: { card: "border-input bg-card", icon: "bg-chart-2/15 text-chart-5", label: "text-muted-foreground" },
};

const n = (value) => value.toLocaleString("en-IN");
const shortDay = (date) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const weekDay = (date) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" });

// Plain sentences made from the numbers the API sends, nothing else (RFP 7: no invented facts).
const suggestionText = (s) => {
  if (s.kind === "od_demand") {
    const band = s.peakMorningBand ? `, most travel ${labelFor("band", s.peakMorningBand)}` : "";
    return {
      icon: TrendingUp,
      title: `More service, ${s.origin} → ${s.destination}`,
      body: `${n(s.count)} current requirements, ${s.noDirectShare}% have no direct bus (they change buses, or there is no bus)${band}.`,
    };
  }
  const late = s.lateReports ? ` and ${n(s.lateReports)} "bus was late" reports` : "";
  return {
    icon: Clock,
    title: `Check punctuality on Route ${s.route}`,
    body: `Lowest punctuality rating (${s.averagePunctuality} of 5, from ${n(s.rated)} ratings)${late}.`,
  };
};

const KpiCard = ({ card, value }) => {
  const tone = TONES[card.tone];
  const Icon = card.icon;
  return (
    <div className={`flex flex-col gap-2 rounded-xl border p-3.5 shadow-xs ${tone.card}`}>
      <div className="flex items-start justify-between gap-2">
        <span className={`text-xs font-semibold leading-snug ${tone.label}`}>{card.label}</span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone.icon}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <span className="mt-auto text-2xl font-bold tabular-nums">{n(value)}</span>
    </div>
  );
};

// Last 14 days as bars. Hovering a bar shows the day and its count; the grid lines give the scale.
const TrendChart = ({ trend }) => {
  const [hover, setHover] = useState(null);
  const peak = Math.max(1, ...trend.map((d) => d.count));
  const total = trend.reduce((sum, d) => sum + d.count, 0);
  const shown = hover ?? trend[trend.length - 1];

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Valid submissions per day, last 14 days</h2>
          <p className="text-xs text-muted-foreground">New requirements, updates and issue reports</p>
        </div>
        <div className="flex gap-5 text-right">
          <div>
            <div className="text-xs text-muted-foreground">14-day total</div>
            <div className="text-lg font-bold tabular-nums">{n(total)}</div>
          </div>
          <div aria-live="polite">
            <div className="text-xs text-muted-foreground">{hover ? `${weekDay(shown.date)}, ${shortDay(shown.date)}` : "Latest day"}</div>
            <div className="text-lg font-bold tabular-nums text-primary">{n(shown.count)}</div>
          </div>
        </div>
      </div>

      <div className="relative h-44" onMouseLeave={() => setHover(null)}>
        {/* Grid lines at the peak, half of it and zero */}
        {[1, 0.5, 0].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 flex translate-y-1/2 items-center gap-2" style={{ bottom: `${f * 85}%` }}>
            <span className="w-7 text-right text-[10px] tabular-nums text-muted-foreground">{Math.round(peak * f)}</span>
            <div className={`h-px flex-1 ${f === 0 ? "bg-border" : "border-t border-dashed border-border"}`} />
          </div>
        ))}
        <div className="absolute inset-y-0 right-0 left-9 flex items-end gap-1.5">
          {trend.map((d) => {
            const on = hover?.date === d.date;
            return (
              <button
                key={d.date}
                type="button"
                aria-label={`${shortDay(d.date)}: ${d.count}`}
                onMouseEnter={() => setHover(d)}
                onFocus={() => setHover(d)}
                onBlur={() => setHover(null)}
                className="group flex h-full flex-1 cursor-default items-end justify-center"
              >
                <div
                  className={`w-full max-w-9 rounded-t-md transition-colors ${on ? "bg-primary" : "bg-primary/70 group-hover:bg-primary"}`}
                  style={{ height: d.count === 0 ? "2px" : `${Math.max(3, (d.count / peak) * 85)}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <div className="ml-9 flex gap-1.5 text-[10.5px] text-muted-foreground">
        {trend.map((d, i) => (
          <span key={d.date} className="flex-1 text-center">
            {/* Every other day, so the dates never run into each other */}
            {i % 2 === (trend.length - 1) % 2 ? shortDay(d.date) : ""}
          </span>
        ))}
      </div>
    </section>
  );
};

// Overview tab: the main numbers, the last 14 days and points for officers to look at.
const OverviewTab = ({ data }) => {
  const { kpis, trend, suggestions } = data;

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Overview" className="flex flex-col gap-2">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3">
          {KPI_CARDS.map((card) => (
            <KpiCard key={card.key} card={card} value={kpis[card.key]} />
          ))}
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-primary" /> Requirements
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-chart-2" /> Issue reports
          </span>
          <span>Counted on the dates the answers were saved. Issue reports are kept apart from requirements and never added to demand counts.</span>
        </p>
      </section>

      <TrendChart trend={trend} />

      <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5 shadow-xs">
        <div>
          <h2 className="text-base font-semibold">Data-driven suggestions</h2>
          <p className="text-xs text-muted-foreground">
            Worked out from the numbers above, only where at least 5 answers are behind them. Points for officers to review, not decisions.
          </p>
        </div>
        {suggestions.length === 0 ? (
          <p className="rounded-lg bg-muted/60 px-3 py-2.5 text-sm text-muted-foreground">Not enough answers in this period to suggest anything yet.</p>
        ) : (
          <ol className="grid gap-3 lg:grid-cols-2">
            {suggestions.map((s, i) => {
              const { icon: Icon, title, body } = suggestionText(s);
              return (
                <li key={s.kind} className="flex gap-3 rounded-lg border border-input bg-muted/30 p-3.5 text-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <strong className="block">
                      {i + 1}. {title}
                    </strong>
                    <span className="text-muted-foreground">{body}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
};

export default OverviewTab;
