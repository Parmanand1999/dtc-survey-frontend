import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { categoryLabel } from "@/features/Issues/issueLabels";
import { Empty, LINK, MiniBar, Panel, Row, RouteName, dates, exact as exactN, routeText } from "./glanceUi";
import { CircleAlert, ClipboardCheck, Inbox, MessageSquareWarning, PencilLine, Route, Undo2 } from "lucide-react";
import { exactCount, formatCount, isShortened } from "@/utils/formatNumber";

// open: the list behind the number, for the same dates (the counts match). Valid submissions mixes requirements and
// complaints, so it has no single list.
// counts: the hover line that says what is in the number.
// tone: which family a number belongs to. "all" counts everything that came in; requirement and issue numbers are never mixed.
const KPI_CARDS = [
  { key: "validSubmissions", label: "Valid submissions", icon: Inbox, tone: "all" },
  { key: "newRequirements", label: "Completed surveys", counts: "New bus surveys sent in full by commuters. Each survey counts once, even if changed or withdrawn later. Complaints are not counted.", icon: ClipboardCheck, tone: "requirement", open: { page: "requirements", tab: "all", change: "new" } },
  { key: "currentRequirements", label: "Current active requirements", counts: "Latest version of each survey from these dates. Withdrawn and old versions not counted.", icon: Route, tone: "requirement", open: { page: "requirements" } },
  { key: "updatesAndCorrections", label: "Updates / corrections", counts: "Changes to surveys already sent (an update or a correction). The survey itself is not counted again.", icon: PencilLine, tone: "requirement", open: { page: "requirements", tab: "all", change: "edited" } },
  { key: "withdrawals", label: "Withdrawals", counts: "Surveys commuters took back in these dates, even if sent earlier. No longer in current demand.", icon: Undo2, tone: "requirement", open: { page: "requirements", tab: "withdrawn", change: "withdrawn" } },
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
  // Valid submissions has no list of its own, so its hover text says what it is and the three numbers it adds up
  const tip = card.open
    ? `${exactCount(value)} ${card.label.toLowerCase()}, ${period}\n${card.counts}\nClick to open the list.`
    : `${exactCount(value)} valid submissions, ${period}\nForms sent in full on WhatsApp, each given a reference number. A form left halfway never reaches the portal.\n${exactCount(kpis.newRequirements)} completed surveys + ${exactCount(kpis.updatesAndCorrections)} updates / corrections + ${exactCount(kpis.issueReports)} issue reports. Withdrawals are counted on their own.`;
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

// ---------- The CEO's two questions: which routes need more buses, which get the most complaints ----------
// Feedback signals from commuters, never a verdict on a route (RFP 7). Every number opens the records behind it.

const TOP = 5;
const q = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
const askedLink = (route, range) => `/requirements?${q({ route, improvement: "more_frequency", from: range.from, to: range.to })}`;
const issuesLink = (range, params) => `/issues?${q({ ...params, range: "custom", from: range.from, to: range.to })}`;
const plural = (n, one, many) => `${formatCount(n)} ${n === 1 ? one : many}`;
// "Late bus 3 · Overcrowding 2"
const reasonsText = (reasons) => reasons.map((r) => `${categoryLabel(r.category)} ${formatCount(r.count)}`).join(" · ");
const busText = (r) => [r.asked && plural(r.asked, "commuter asked", "commuters asked"), r.overcrowding && plural(r.overcrowding, "overcrowding complaint", "overcrowding complaints")].filter(Boolean).join(" · ");

const RoutePanels = ({ routes, range }) => {
  const [sheet, setSheet] = useState(null); // "buses" or "complaints"
  const when = dates(range);
  const buses = routes.moreBuses.rows.slice(0, TOP);
  const complaints = routes.mostComplaints.rows.slice(0, TOP);
  const widest = (rows, key) => Math.max(1, ...rows.map((r) => r[key]));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        title="Routes where commuters ask for more buses"
        tip={`${when}: commuters who chose "more frequent buses" for a route, plus overcrowding complaints on it. A signal from commuters, not a decision.`}
        onAll={() => setSheet("buses")}
        allCount={routes.moreBuses.routes}
      >
        {buses.length === 0 && <Empty text="Nobody asked for more buses on a route in these dates." />}
        {buses.map((r) => (
          <Row
            key={r.route}
            title={<RouteName route={r} />}
            sub={busText(r)}
            right={<MiniBar count={r.total} widest={widest(buses, "total")} color="bg-chart-1" />}
            tip={`${when}: route ${routeText(r)}. ${exactN(r.asked)} commuters asked for more frequent buses, ${exactN(r.overcrowding)} overcrowding complaints. Click to see them.`}
            onClick={() => setSheet("buses")}
          />
        ))}
      </Panel>
      <Panel
        title="Routes with most complaints"
        tip={`${when}: complaints on each route, all reasons. ${exactN(routes.mostComplaints.noRoute)} of ${exactN(routes.mostComplaints.total)} complaints named no route.`}
        onAll={() => setSheet("complaints")}
        allCount={routes.mostComplaints.routes}
      >
        {complaints.length === 0 && <Empty text="No complaint named a route in these dates." />}
        {complaints.map((r) => (
          <Row
            key={r.route}
            title={<RouteName route={r} />}
            sub={reasonsText(r.reasons)}
            right={<MiniBar count={r.count} of={routes.mostComplaints.total} widest={widest(complaints, "count")} color="bg-destructive/70" />}
            tip={`${when}: route ${routeText(r)}, ${exactN(r.count)} of ${exactN(routes.mostComplaints.total)} complaints (${reasonsText(r.reasons)}). Click to see them.`}
            onClick={() => setSheet("complaints")}
          />
        ))}
      </Panel>
      <Sheet open={Boolean(sheet)} onOpenChange={(isOpen) => !isOpen && setSheet(null)}>
        <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
          {sheet && <RouteSheet kind={sheet} routes={routes} range={range} when={when} />}
        </SheetContent>
      </Sheet>
    </div>
  );
};

const RouteSheet = ({ kind, routes, range, when }) => {
  const buses = kind === "buses";
  const list = buses ? routes.moreBuses : routes.mostComplaints;
  const rows = list.rows;
  const widest = Math.max(1, ...rows.map((r) => (buses ? r.total : r.count)));
  return (
    <>
      <SheetHeader className="border-b border-input/60 pr-12">
        <SheetTitle className="text-base font-semibold">{buses ? "Routes where commuters ask for more buses" : "Routes with most complaints"}</SheetTitle>
        <SheetDescription>{when}</SheetDescription>
      </SheetHeader>
      <div className="flex-1 overflow-y-auto p-4">
        <p className="mb-2 text-xs text-muted-foreground">
          {buses
            ? `A signal from commuters, not a decision. ${plural(routes.moreBuses.askedNoRoute, "commuter", "commuters")} asked for more buses without naming a route.`
            : `${formatCount(list.total)} complaints · ${formatCount(list.noRoute)} named no route`}
          {rows.length < list.routes && ` · showing ${formatCount(rows.length)} of ${formatCount(list.routes)} routes`}
        </p>
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Nothing in these dates.</p>
        ) : (
          <ul className="divide-y divide-input/60 rounded-lg border border-input">
            {rows.map((r) => (
              <li key={r.route} className="flex flex-col gap-1 px-3 py-2">
                <span className="grid grid-cols-[minmax(0,1fr)_10rem] items-center gap-3">
                  <span className="min-w-0 text-sm">
                    <RouteName route={r} />
                  </span>
                  <MiniBar count={buses ? r.total : r.count} of={buses ? null : list.total} widest={widest} color={buses ? "bg-chart-1" : "bg-destructive/70"} />
                </span>
                <span className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs">
                  {buses ? (
                    <>
                      {r.asked > 0 && (
                        <Link to={askedLink(r.route, range)} className={LINK}>
                          {r.asked === 1 ? "See the commuter who asked" : `See the ${formatCount(r.asked)} commuters who asked`} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                      {r.overcrowding > 0 && (
                        <Link to={issuesLink(range, { route: r.route, category: "overcrowding" })} className={LINK}>
                          {r.overcrowding === 1 ? "See the overcrowding complaint" : `See the ${formatCount(r.overcrowding)} overcrowding complaints`} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </>
                  ) : (
                    <>
                      {r.reasons.map((x) =>
                        x.category ? (
                          <Link key={x.category} to={issuesLink(range, { route: r.route, category: x.category })} className="text-primary hover:underline">
                            {categoryLabel(x.category)} {formatCount(x.count)}
                          </Link>
                        ) : (
                          <span key="none" className="text-muted-foreground">
                            Reason not given {formatCount(x.count)}
                          </span>
                        ),
                      )}
                      <Link to={issuesLink(range, { route: r.route })} className={LINK}>
                        {r.count === 1 ? "See this complaint" : `See these ${formatCount(r.count)} complaints`} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
};

// ---------- The CEO's third question: where commuters want a new route ----------
// Only commuters who chose "New route" themselves (no bus at all is in Connectivity on Route and stop). One row per
// journey; each opens exactly its commuters on the Requirements page.

const journeyText = (j) => `${j.origin} → ${j.destination}`;
const newRouteLink = (range, j) => `/requirements?${q({ improvement: "new_route", origin: j?.originValue, destination: j?.destinationValue, from: range.from, to: range.to })}`;

const NewRoutePanel = ({ newRoute, range }) => {
  const [open, setOpen] = useState(false);
  const when = dates(range);
  const rows = newRoute.rows.slice(0, TOP);
  const widest = Math.max(1, ...rows.map((r) => r.count));
  return (
    <>
      <Panel
        title="Journeys asking for a new route"
        tip={`${when}: ${exactN(newRoute.commuters)} commuters chose "New route", on ${exactN(newRoute.journeys)} journeys. A signal from commuters, not a decision.`}
        onAll={() => setOpen(true)}
        allCount={newRoute.journeys}
      >
        {rows.length === 0 && <Empty text="Nobody asked for a new route in these dates." />}
        {rows.map((j) => (
          <Row
            key={`${j.originValue}|${j.destinationValue}`}
            title={journeyText(j)}
            right={<MiniBar count={j.count} of={newRoute.commuters} widest={widest} color="bg-chart-1" />}
            tip={`${when}: ${journeyText(j)}, ${exactN(j.count)} of ${exactN(newRoute.commuters)} commuters who asked for a new route. Click to see them.`}
            onClick={() => setOpen(true)}
          />
        ))}
      </Panel>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
          <SheetHeader className="border-b border-input/60 pr-12">
            <SheetTitle className="text-base font-semibold">Journeys asking for a new route</SheetTitle>
            <SheetDescription>{when}</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4">
            <p className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {plural(newRoute.commuters, "commuter", "commuters")} chose "New route". A signal, not a decision.
                {newRoute.endsMissing > 0 && ` ${plural(newRoute.endsMissing, "commuter", "commuters")} did not give both ends.`}
                {newRoute.rows.length < newRoute.journeys && ` Showing ${formatCount(newRoute.rows.length)} of ${formatCount(newRoute.journeys)} journeys.`}
              </span>
              {newRoute.commuters > 0 && (
                <Link to={newRouteLink(range)} className={LINK}>
                  See all {formatCount(newRoute.commuters)} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </p>
            {newRoute.rows.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Nothing in these dates.</p>
            ) : (
              <ul className="divide-y divide-input/60 rounded-lg border border-input">
                {newRoute.rows.map((j) => (
                  <li key={`${j.originValue}|${j.destinationValue}`} className="flex flex-col gap-1 px-3 py-2">
                    <span className="grid grid-cols-[minmax(0,1fr)_10rem] items-center gap-3">
                      <span className="min-w-0 text-sm">{journeyText(j)}</span>
                      <MiniBar count={j.count} of={newRoute.commuters} widest={Math.max(1, newRoute.rows[0].count)} color="bg-chart-1" />
                    </span>
                    <Link to={newRouteLink(range, j)} className={`self-end ${LINK}`}>
                      {j.count === 1 ? "See this commuter" : `See these ${formatCount(j.count)} commuters`} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

// Overview tab: the main numbers, the daily chart, and the route lists the CEO asked for.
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

      {data.routes && <RoutePanels routes={data.routes} range={range} />}
      {data.newRoute && <NewRoutePanel newRoute={data.newRoute} range={range} />}
    </div>
  );
};

export default OverviewTab;
