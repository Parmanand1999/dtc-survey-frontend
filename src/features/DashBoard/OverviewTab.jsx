import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleAlert, ClipboardCheck, Inbox, MessageSquareWarning, PencilLine, Route, Undo2 } from "lucide-react";
import { exactCount, formatCount, isShortened } from "@/utils/formatNumber";

// open: the list behind the number, for the same dates (the counts match). Valid submissions mixes requirements and
// complaints, so it has no single list.
// counts: the hover line that says what is in the number.
// tone: which family a number belongs to. "all" counts everything that came in; requirement and issue numbers are never mixed.
const KPI_CARDS = [
  { key: "validSubmissions", label: "Valid submissions", icon: Inbox, tone: "all" },
  { key: "newRequirements", label: "Completed surveys", counts: "New travel surveys (first version), including ones later updated or withdrawn. Complaints not included.", icon: ClipboardCheck, tone: "requirement", open: { page: "requirements", tab: "all", change: "new" } },
  { key: "currentRequirements", label: "Current active requirements", counts: "Latest version of each survey from these dates. Withdrawn and old versions not counted.", icon: Route, tone: "requirement", open: { page: "requirements" } },
  { key: "updatesAndCorrections", label: "Updates / corrections", counts: "New versions of surveys already sent.", icon: PencilLine, tone: "requirement", open: { page: "requirements", tab: "all", change: "edited" } },
  { key: "withdrawals", label: "Withdrawals", counts: "Surveys commuters withdrew in these dates, even if sent earlier.", icon: Undo2, tone: "requirement", open: { page: "requirements", tab: "withdrawn", change: "withdrawn" } },
  { key: "issueReports", label: "Issue reports", counts: "Bus and route complaints. Kept apart from travel surveys.", icon: MessageSquareWarning, tone: "issue", open: { page: "issues", tab: "all" } },
  { key: "openIssues", label: "Open issues", counts: "Complaints still New or Under review.", icon: CircleAlert, tone: "issue", open: { page: "issues", tab: "open" } },
];

const TONES = {
  all: { card: "border-primary bg-primary text-primary-foreground", icon: "bg-white/15 text-primary-foreground", label: "text-primary-foreground/85" },
  requirement: { card: "border-input bg-card", icon: "bg-primary/10 text-primary", label: "text-muted-foreground" },
  issue: { card: "border-input bg-card", icon: "bg-chart-2/15 text-chart-5", label: "text-muted-foreground" },
};

const n = formatCount;
const shortDay = (date) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const weekDay = (date) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" });

// The address of the list behind a card: Requirements or Issues, same dates
const listLink = ({ page, ...params }, range) =>
  page === "issues"
    ? `/issues?${new URLSearchParams({ ...params, range: "custom", from: range.from, to: range.to })}`
    : `/requirements?${new URLSearchParams({ ...params, from: range.from, to: range.to })}`;

const KpiCard = ({ card, value, kpis, range }) => {
  const navigate = useNavigate();
  const tone = TONES[card.tone];
  const Icon = card.icon;
  const Box = card.open ? "button" : "div";
  const period = `${shortDay(range.from)} – ${shortDay(range.to)}`;
  // Valid submissions has no list of its own, so its hover text shows the three numbers it adds up
  const tip = card.open
    ? `${exactCount(value)} ${card.label.toLowerCase()}, ${period}\n${card.counts}\nClick to open the list.`
    : `${exactCount(value)} valid submissions, ${period}\n${exactCount(kpis.newRequirements)} completed surveys + ${exactCount(kpis.updatesAndCorrections)} updates / corrections + ${exactCount(kpis.issueReports)} issue reports`;
  return (
    <Box
      {...(card.open && { type: "button", onClick: () => navigate(listLink(card.open, range)) })}
      title={tip}
      className={`flex flex-col gap-2 rounded-xl border p-3.5 text-left shadow-xs ${card.open ? "cursor-pointer transition-shadow hover:shadow-md" : ""} ${tone.card}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`text-xs font-semibold leading-snug ${tone.label}`}>{card.label}</span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone.icon}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <span className={`mt-auto font-bold whitespace-nowrap tabular-nums ${isShortened(value) ? "text-xl" : "text-2xl"}`}>{n(value)}</span>
    </Box>
  );
};

// What the chart can show. "all" stacks the first three; the others show one kind on its own.
const SERIES = [
  { key: "surveys", label: "Surveys", bar: "bg-chart-1", dot: "bg-chart-1" },
  { key: "updates", label: "Updates", bar: "bg-chart-3", dot: "bg-chart-3" },
  { key: "issues", label: "Issues", bar: "bg-chart-2", dot: "bg-chart-2" },
  { key: "withdrawals", label: "Withdrawals", bar: "bg-destructive", dot: "bg-destructive" },
];
const STACKED = SERIES.slice(0, 3);
const DAY_CHOICES = [7, 15, 30];
const VIEWS = [{ key: "all", label: "All" }, ...SERIES.map(({ key, label }) => ({ key, label }))];

// The last 7, 15 or 30 days as bars (the API sends 30). "All" stacks surveys, updates and issues; the buttons switch to one kind. Hover shows a day's numbers.
const TrendChart = ({ data }) => {
  const [view, setView] = useState("all");
  const [days, setDays] = useState(15);
  const trend = data.slice(-days);
  const [hover, setHover] = useState(null);
  const parts = view === "all" ? STACKED : SERIES.filter((s) => s.key === view);
  const valueOf = (d) => parts.reduce((sum, p) => sum + d[p.key], 0);
  const peak = Math.max(1, ...trend.map(valueOf));
  const total = trend.reduce((sum, d) => sum + valueOf(d), 0);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-base font-semibold">Last {days} days</h2>
            <div role="group" aria-label="Number of days" className="flex gap-0.5 rounded-lg bg-muted p-0.5">
              {DAY_CHOICES.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={days === d}
                  onClick={() => setDays(d)}
                  className={`rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors ${days === d ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-1">
            {VIEWS.map((v) => (
              <button
                key={v.key}
                type="button"
                aria-pressed={view === v.key}
                onClick={() => setView(v.key)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  view === v.key ? "border-primary bg-primary text-primary-foreground" : "border-input text-muted-foreground hover:bg-muted"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground">Total in {days} days</div>
          <div className="text-lg font-bold tabular-nums">{n(total)}</div>
        </div>
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {parts.map((p) => (
          <span key={p.key} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${p.dot}`} /> {p.label}
          </span>
        ))}
      </p>

      <div className="relative h-44" onMouseLeave={() => setHover(null)}>
        {/* Grid lines at the peak, half of it and zero */}
        {[1, 0.5, 0].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 flex translate-y-1/2 items-center gap-2" style={{ bottom: `${f * 85}%` }}>
            <span className="w-7 text-right text-[10px] tabular-nums text-muted-foreground">{Math.round(peak * f)}</span>
            <div className={`h-px flex-1 ${f === 0 ? "bg-border" : "border-t border-dashed border-border"}`} />
          </div>
        ))}
        <div className="absolute inset-y-0 right-0 left-9 flex items-end gap-1.5">
          {trend.map((d, i) => {
            const on = hover?.date === d.date;
            const value = valueOf(d);
            const barHeight = value === 0 ? 0 : Math.max(3, (value / peak) * 85);
            // The first and last bars keep the tooltip inside the card
            const side = i < 2 ? "left-0" : i >= trend.length - 2 ? "right-0" : "left-1/2 -translate-x-1/2";
            return (
              <button
                key={d.date}
                type="button"
                aria-label={`${shortDay(d.date)}: ${parts.map((p) => `${d[p.key]} ${p.label.toLowerCase()}`).join(", ")}`}
                onMouseEnter={() => setHover(d)}
                onFocus={() => setHover(d)}
                onBlur={() => setHover(null)}
                className="group relative flex h-full flex-1 cursor-default items-end justify-center"
              >
                {/* Stacked: each kind is a slice of the bar, in proportion to its count */}
                <div
                  className={`flex w-full max-w-9 flex-col-reverse overflow-hidden rounded-t-md transition-opacity ${hover && !on ? "opacity-60" : ""}`}
                  style={{ height: value === 0 ? "2px" : `${barHeight}%` }}
                >
                  {value === 0 ? <div className="h-full bg-border" /> : parts.map((p) => d[p.key] > 0 && <div key={p.key} className={p.bar} style={{ height: `${(d[p.key] / value) * 100}%` }} />)}
                </div>
                {on && (
                  <div role="tooltip" className={`pointer-events-none absolute z-10 w-max min-w-36 rounded-lg border border-input bg-card px-3 py-2 text-left text-xs shadow-md ${side}`} style={{ bottom: `calc(${barHeight}% + 10px)` }}>
                    <div className="mb-1 font-semibold">
                      {weekDay(d.date)}, {shortDay(d.date)}
                      {d.date === today && <span className="ml-1.5 font-normal text-muted-foreground">Today</span>}
                    </div>
                    {parts.map((p) => (
                      <div key={p.key} className="flex items-center justify-between gap-4 py-0.5">
                        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <span className={`h-2 w-2 rounded-full ${p.dot}`} /> {p.label}
                        </span>
                        <strong className="tabular-nums">{exactCount(d[p.key])}</strong>
                      </div>
                    ))}
                    {parts.length > 1 && (
                      <div className="mt-1 flex items-center justify-between gap-4 border-t border-input pt-1">
                        <span className="text-muted-foreground">Total</span>
                        <strong className="tabular-nums">{exactCount(value)}</strong>
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="ml-9 flex gap-1.5 text-[10.5px] text-muted-foreground">
        {trend.map((d, i) => (
          <span key={d.date} className="relative h-4 flex-1">
            {/* Not every day on a long chart, so the dates never run into each other; the last day always has one */}
            {(trend.length - 1 - i) % (trend.length > 16 ? 3 : trend.length > 8 ? 2 : 1) === 0 && (
              <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{shortDay(d.date)}</span>
            )}
          </span>
        ))}
      </div>
    </section>
  );
};

// Overview tab: the main numbers and the daily chart.
const OverviewTab = ({ data }) => {
  const { kpis, trend, range } = data;

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Overview" className="flex flex-col gap-2">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3">
          {KPI_CARDS.map((card) => (
            <KpiCard key={card.key} card={card} value={kpis[card.key]} kpis={kpis} range={range} />
          ))}
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-primary" /> Requirements
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-chart-2" /> Issue reports
          </span>
        </p>
      </section>

      <TrendChart data={trend} />
    </div>
  );
};

export default OverviewTab;
