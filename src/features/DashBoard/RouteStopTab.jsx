import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bus, ChevronDown, Flag, MapPinned, MessageSquareWarning, Route, Search, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getDashboardRouteStopApi } from "@/Services/dashboardService";
import { getErrorMessage } from "@/utils/apiError";
import { categoryLabel } from "@/features/Issues/issueLabels";
import { labelFor } from "@/features/Requirements/requirementLabels";
import BarList from "./BarList";

// Route and stop tab (RFP 7): route and stop selections, connectivity issues, routes perceived by citizens as requiring
// review, reason categories, unlisted locations and mapping queue. One panel per point, top 5 rows, every row says WHERE.
// "View all" opens a side sheet with the full list (and the search); the details live in hover tips, not in sentences.

const TOP = 5; // rows on the page
const FULL = 50; // rows in "View all" (the API's most)

const number = (n) => n.toLocaleString("en-IN");
const plural = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`;
const query = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
const day = (date, withYear) =>
  new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "Asia/Kolkata" });
const dates = (range) => `${day(range.from)} – ${day(range.to, true)}`;
const sum = (rows) => rows.reduce((total, r) => total + r.count, 0);
const noDirectBus = (counts) => sum(counts.filter((c) => c.value === "change_bus" || c.value === "no_bus"));

// "Kashmere Gate ⇄ Mehrauli". Not everyone remembers a route number, so its two ends always go with it.
const ends = (r) => (r.from ? (r.circular ? `${r.from} (circular)` : `${r.from} ⇄ ${r.to}`) : "");
const routeText = (r) => (r.from ? `${r.route} · ${ends(r)}` : r.route);
const RouteName = ({ route }) => (
  <>
    <strong>{route.route}</strong>
    {route.from && <span className="text-muted-foreground"> · {ends(route)}</span>}
  </>
);

const RATING_NAMES = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew behaviour", safety: "Safety" };
const whyReview = (route) =>
  [...route.lowRatings.map((r) => `${RATING_NAMES[r.rating]} ${r.average}/5`), route.issueReports > 0 && plural(route.issueReports, "complaint", "complaints")]
    .filter(Boolean)
    .join(" · ");

// Where a typed place was given: "3 as From · 1 as To · 2 in complaints"
const givenAs = (p) =>
  [p.asOrigin && `${number(p.asOrigin)} as From`, p.asDestination && `${number(p.asDestination)} as To`, p.inIssues && `${number(p.inIssues)} in ${p.inIssues === 1 ? "a complaint" : "complaints"}`]
    .filter(Boolean)
    .join(" · ");

const LINK = "inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-primary hover:underline";
const ICONS = {
  green: "bg-chart-1/10 text-chart-1",
  orange: "bg-chart-2/15 text-chart-5",
  red: "bg-destructive/10 text-destructive",
  blue: "bg-chart-3/10 text-chart-3",
  slate: "bg-chart-5/10 text-chart-5",
};

// "Place to check": not in DTC's list yet, waiting in the Review queue
const CheckTag = ({ children = "Place to check" }) => (
  <span title="Not in DTC's list yet. It waits in the Review queue." className="shrink-0 rounded bg-chart-2/15 px-1.5 py-px text-[11px] whitespace-nowrap text-chart-5">
    {children}
  </span>
);

// A bar with "5 of 14" beside it
const MiniBar = ({ count, of, widest, color }) => (
  <span className="flex items-center gap-2">
    <span className="h-2 flex-1 rounded-full bg-muted">
      <span className={`block h-2 rounded-full ${color}`} style={{ width: `${Math.max(4, (count / Math.max(1, widest)) * 100)}%` }} />
    </span>
    <span className="w-[4.5rem] shrink-0 text-right text-xs whitespace-nowrap tabular-nums">
      <strong className="text-sm">{number(count)}</strong>
      {of != null && <span className="text-muted-foreground"> of {number(of)}</span>}
    </span>
  </span>
);

// ---------- The page: five small cards and six panels ----------

const KpiCard = ({ icon: Icon, tone, title, value, note, tip, onOpen }) => (
  <button type="button" onClick={onOpen} title={tip} className="flex cursor-pointer flex-col gap-0.5 rounded-xl border border-input bg-card px-3 py-2.5 text-left shadow-xs transition-shadow hover:shadow-md">
    <span className="flex items-start justify-between gap-2">
      <span className="text-xs font-semibold text-muted-foreground">{title}</span>
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${ICONS[tone]}`}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </span>
    <span className="text-xl leading-tight font-bold tabular-nums">{value}</span>
    <span className="truncate text-xs text-muted-foreground">{note}</span>
  </button>
);

const Panel = ({ title, tip, extra, onAll, allCount, children }) => (
  <section className="flex flex-col rounded-xl border border-input bg-card shadow-xs">
    <header className="flex items-center justify-between gap-3 border-b border-input/60 px-4 py-1.5">
      <span className="flex min-w-0 items-center gap-3">
        <h2 className="text-sm font-semibold whitespace-nowrap" title={tip}>
          {title}
        </h2>
        {extra}
      </span>
      <button type="button" onClick={onAll} className={`cursor-pointer ${LINK}`}>
        View all{allCount != null ? ` (${number(allCount)})` : ""} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </header>
    <ul className="flex flex-1 flex-col px-2 py-1">{children}</ul>
  </section>
);

const Empty = ({ text }) => <li className="py-6 text-center text-sm text-muted-foreground">{text}</li>;

// One row of a panel. Click it to open the full list.
const Row = ({ title, tag, sub, right, tip, onClick }) => (
  <li>
    <button type="button" onClick={onClick} title={tip} className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-3 rounded-md px-2 text-left hover:bg-muted/60 ${sub ? "py-1" : "py-1.5"}`}>
      <span className="min-w-0">
        <span className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="truncate">{title}</span>
          {tag}
        </span>
        {sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}
      </span>
      <span className="min-w-0">{right}</span>
    </button>
  </li>
);

const RouteStopTab = ({ data }) => {
  // The side sheet: which list it shows; n makes every opening start fresh (search cleared)
  const [sheet, setSheet] = useState(null);
  // Route and stop selections are one point of the RFP, so one panel shows routes or stops
  const [pick, setPick] = useState("routes");
  const open = (kind, route) => () => setSheet((s) => ({ kind, route, open: true, n: (s?.n ?? 0) + 1 }));
  const close = () => setSheet((s) => s && { ...s, open: false });

  const { range, routeSummary, connectivity, reasons, unlisted, reviewRoutes } = data;
  const when = dates(range);
  const answered = sum(connectivity.counts);
  const without = noDirectBus(connectivity.counts);
  const complaints = sum(reasons.issueCategories);
  const topReason = reasons.issueCategories.find((c) => c.category);

  const routes = data.routes.slice(0, TOP);
  const places = data.places.slice(0, TOP);
  const noBus = connectivity.places.slice(0, TOP);
  const review = reviewRoutes.slice(0, TOP);
  const reasonRows = reasons.issueCategories.slice(0, TOP);
  const waiting = [
    ...unlisted.places.map((p) => ({ key: `p|${p.name}`, name: p.name, waiting: p.waiting, tip: givenAs(p) })),
    ...unlisted.routes.map((r) => ({ key: `r|${r.route}`, name: `Route ${r.route}`, waiting: r.waiting, tip: "Route number commuters typed" })),
  ]
    .sort((a, b) => b.waiting - a.waiting)
    .slice(0, TOP);

  const widest = (rows, key = "count") => Math.max(1, ...rows.map((r) => r[key]));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <KpiCard
          icon={Route}
          tone="green"
          title="Routes chosen"
          value={number(routeSummary.distinctRoutes)}
          note={`${number(data.distinctPlaces)} stops and places`}
          tip={`${when}: ${number(routeSummary.withRoute)} of ${number(data.total)} commuters named a route`}
          onOpen={open("routes")}
        />
        <KpiCard
          icon={Bus}
          tone="orange"
          title="No direct bus"
          value={number(without)}
          note={`of ${number(answered)} commuters`}
          tip={`${when}: commuters who have to change buses, or have no bus at all`}
          onOpen={open("nobus")}
        />
        <KpiCard
          icon={Flag}
          tone="red"
          title="Routes to review"
          value={number(reviewRoutes.length)}
          note={`of ${number(routeSummary.distinctRoutes)} routes chosen`}
          tip={`${when}: routes with low ratings or many complaints (commuters' feedback, not a finding)`}
          onOpen={open("review")}
        />
        <KpiCard
          icon={MessageSquareWarning}
          tone="blue"
          title="Complaints"
          value={number(complaints)}
          note={topReason ? `Most: ${categoryLabel(topReason.category)}` : "None"}
          tip={`${when}: complaints commuters sent, by reason`}
          onOpen={open("reasons")}
        />
        <KpiCard
          icon={MapPinned}
          tone="slate"
          title="Not in DTC's list"
          value={number(unlisted.placeCount + unlisted.routeCount)}
          note={`${plural(unlisted.placeCount, "place", "places")} · ${plural(unlisted.routeCount, "route", "routes")}`}
          tip="Places and route numbers commuters typed that DTC's list does not have. They wait in the Review queue now."
          onOpen={open("unlisted")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={pick === "routes" ? "Routes chosen" : "Stops chosen"}
          tip={pick === "routes" ? `${when}: routes commuters named, out of ${number(routeSummary.withRoute)} who named one` : `${when}: stops and places commuters chose as From or To`}
          extra={<span role="group" aria-label="Show routes or stops" className="flex rounded-md bg-muted p-0.5 text-xs font-semibold">
                {[["routes", "Routes"], ["places", "Stops"]].map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={pick === key} onClick={() => setPick(key)} className={`cursor-pointer rounded px-2 py-0.5 ${pick === key ? "bg-card shadow-xs" : "text-muted-foreground hover:text-foreground"}`}>
                    {label}
                  </button>
                ))}
              </span>}
          onAll={open(pick)}
          allCount={pick === "routes" ? routeSummary.distinctRoutes : data.distinctPlaces}
        >
          {pick === "routes" ? (
            <>
            {routes.length === 0 && <Empty text="No route named in these dates." />}
            {routes.map((r) => (
              <Row
                key={r.route}
                title={<RouteName route={r} />}
                tag={!r.mapped && <CheckTag>Route to check</CheckTag>}
                right={<MiniBar count={r.count} of={routeSummary.withRoute} widest={widest(routes)} color="bg-chart-1" />}
                tip={`${when}: ${number(r.count)} of ${number(routeSummary.withRoute)} commuters chose route ${routeText(r)}. Click to see their stops.`}
                onClick={open("routes", r.route)}
              />
            ))}
            </>
          ) : (
            <>
            {places.length === 0 && <Empty text="No place given in these dates." />}
            {places.map((p, i) => (
              <Row
                key={`${p.value}-${i}`}
                title={p.name}
                tag={!p.mapped && <CheckTag />}
                right={<MiniBar count={p.total} widest={widest(places, "total")} color="bg-chart-3" />}
                tip={`${when}: ${p.name} chosen ${number(p.total)} times (${number(p.asOrigin)} as From, ${number(p.asDestination)} as To)`}
                onClick={open("places")}
              />
            ))}
            </>
          )}
        </Panel>

        <Panel title="No direct bus" tip={`${when}: where the ${number(without)} commuters without a direct bus start or end their journey`} onAll={open("nobus")}>
          {noBus.length === 0 && <Empty text="Everyone who answered has a direct bus." />}
          {noBus.map((p) => (
            <Row
              key={p.value}
              title={p.name}
              right={<MiniBar count={p.count} of={without} widest={widest(noBus)} color="bg-chart-2" />}
              tip={`${when}: ${p.name} · ${number(p.noBus)} no bus, ${number(p.changeBus)} change bus · ${number(p.fromHere)} start here, ${number(p.toHere)} end here`}
              onClick={open("nobus")}
            />
          ))}
        </Panel>

        <Panel title="Routes to review" tip={`${when}: a rating of ${data.reviewRule.rating}/5 or less from ${data.reviewRule.minimum}+ commuters, or ${data.reviewRule.minimum}+ complaints`} onAll={open("review")} allCount={reviewRoutes.length}>
          {review.length === 0 && <Empty text="No route needs a review in these dates." />}
          {review.map((r) => (
            <Row
              key={r.route}
              title={<RouteName route={r} />}
              sub={r.issuePlaces.length ? `At ${r.issuePlaces.slice(0, 2).map((p) => p.name).join(", ")}` : "Low ratings, no place given"}
              right={<span className="block truncate text-right text-xs font-medium text-destructive">{whyReview(r)}</span>}
              tip={`${when}: route ${routeText(r)} · ${whyReview(r)}${r.issuePlaces.length ? ` · complaints at ${r.issuePlaces.map((p) => `${p.name} (${number(p.count)})`).join(", ")}` : ""}`}
              onClick={open("review")}
            />
          ))}
        </Panel>

        <Panel title="Complaints by reason" tip={`${when}: ${plural(complaints, "complaint", "complaints")}, with the route and the place each reason comes up most`} onAll={open("reasons")}>
          {reasonRows.length === 0 && <Empty text="No complaint in these dates." />}
          {reasonRows.map((c) => (
            <Row
              key={c.category ?? "none"}
              title={c.category ? categoryLabel(c.category) : "Not given"}
              sub={reasonWhereShort(c)}
              right={<MiniBar count={c.count} of={complaints} widest={widest(reasonRows)} color="bg-destructive/70" />}
              tip={`${when}: ${number(c.count)} of ${number(complaints)} complaints · ${reasonWhere(c)}`}
              onClick={open("reasons")}
            />
          ))}
        </Panel>
      </div>

      {/* Unlisted locations and mapping queue: a thin strip, the names wait in the Review queue */}
      <section className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-input bg-card px-4 py-2 shadow-xs">
        <h2 className="text-sm font-semibold whitespace-nowrap" title="Typed by commuters, waiting in the Review queue now (not only these dates)">
          Not in DTC's list
        </h2>
        <ul className="flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-1 text-sm">
          {waiting.length === 0 && <li className="text-muted-foreground">Nothing waiting</li>}
          {waiting.map((w) => (
            <li key={w.key} title={`${w.name}: ${plural(w.waiting, "answer", "answers")} waiting${w.tip ? ` · ${w.tip}` : ""}`}>
              {w.name} <span className="text-xs text-muted-foreground">({number(w.waiting)})</span>
            </li>
          ))}
        </ul>
        <span className="flex flex-wrap items-center gap-2">
          <Link to="/review?category=stop" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
            Match places ({number(unlisted.waiting.places)}) <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link to="/review?category=route" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-input px-3 text-xs font-semibold hover:bg-muted">
            Match routes ({number(unlisted.waiting.routes)}) <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button type="button" onClick={open("unlisted")} className={`cursor-pointer ${LINK}`}>
            View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </span>
      </section>

      <AllSheet sheet={sheet} data={data} onClose={close} />
    </div>
  );
};

// "Route 534 · Kashmere Gate ⇄ Mehrauli (4) · at Dwarka Mor (3)"
const reasonWhere = (c) =>
  [c.topRoute && `Route ${routeText(c.topRoute)} (${number(c.topRoute.count)})`, c.topPlace && `at ${c.topPlace.name} (${number(c.topPlace.count)})`].filter(Boolean).join(" · ") ||
  "No route or place given";

// On the page the place comes first, so a cut line still says where: "At Dwarka Mor · Route 534 · Kashmere Gate ⇄ Mehrauli"
const reasonWhereShort = (c) =>
  [c.topPlace && `At ${c.topPlace.name}`, c.topRoute && `Route ${routeText(c.topRoute)}`].filter(Boolean).join(" · ") || "No route or place given";

// ---------- "View all": the full list in a side sheet ----------

const SHEETS = {
  routes: { title: "Routes chosen", search: "Route number or a place on it", fetch: true },
  places: { title: "Stops and places chosen", search: "Search a place", fetch: true },
  nobus: { title: "No direct bus", fetch: true },
  review: { title: "Routes to review" },
  reasons: { title: "Complaints by reason" },
  unlisted: { title: "Not in DTC's list", fetch: true },
};

const AllSheet = ({ sheet, data, onClose }) => (
  <Sheet open={Boolean(sheet?.open)} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-2xl">
      {sheet && <SheetBody key={sheet.n} sheet={sheet} data={data} />}
    </SheetContent>
  </Sheet>
);

// The full list for the same dates, read when the sheet opens and again when the search changes
const useFullList = (range, enabled, routeSearch, placeSearch) => {
  const [state, setState] = useState({ loading: enabled, data: null, error: "" });
  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    getDashboardRouteStopApi({ from: range.from, to: range.to, limit: FULL, routeSearch: routeSearch || undefined, placeSearch: placeSearch || undefined })
      .then((res) => live && setState({ loading: false, data: res.data.data, error: "" }))
      .catch((err) => live && setState((s) => ({ ...s, loading: false, error: err.response ? getErrorMessage(err, "Could not load the list.") : "Could not reach the server." })));
    return () => {
      live = false;
    };
  }, [range.from, range.to, enabled, routeSearch, placeSearch]);
  return state;
};

// Updates the list a moment after the officer stops typing
const SearchBox = ({ placeholder, onSearch }) => {
  const [text, setText] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => onSearch(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text, onSearch]);
  return (
    <label className="relative mt-2 block">
      <span className="sr-only">{placeholder}</span>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input type="text" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} maxLength={60} className="h-9 w-full rounded-lg border border-input bg-card pr-8 pl-8 text-sm" />
      {text && (
        <button type="button" onClick={() => setText("")} aria-label="Clear the search" className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      )}
    </label>
  );
};

const SheetBody = ({ sheet, data }) => {
  const [search, setSearch] = useState("");
  const { kind } = sheet;
  const conf = SHEETS[kind];
  const full = useFullList(data.range, Boolean(conf.fetch), kind === "routes" ? search : "", kind === "places" ? search : "");
  // Until the full list comes, the page's own rows are shown
  const d = full.data ?? data;
  const body = {
    routes: <RoutesAll d={d} openRoute={sheet.route} searching={Boolean(search)} />,
    places: <PlacesAll d={d} searching={Boolean(search)} />,
    nobus: <NoBusAll d={d} />,
    review: <ReviewAll d={d} />,
    reasons: <ReasonsAll d={d} />,
    unlisted: <UnlistedAll d={d} />,
  }[kind];
  return (
    <>
      <SheetHeader className="border-b border-input/60 pr-12">
        <SheetTitle className="text-base font-semibold">{conf.title}</SheetTitle>
        <SheetDescription>{kind === "unlisted" ? "Waiting in the Review queue now" : dates(data.range)}</SheetDescription>
        {conf.search && <SearchBox placeholder={conf.search} onSearch={setSearch} />}
      </SheetHeader>
      <div className={`flex-1 overflow-y-auto p-4 transition-opacity ${full.loading ? "opacity-60" : ""}`}>
        {full.error ? <p className="text-sm text-destructive">{full.error}</p> : body}
      </div>
    </>
  );
};

const NONE = "py-8 text-center text-sm text-muted-foreground";
const LIST = "divide-y divide-input/60 rounded-lg border border-input";

// "Showing 50 of 120" when the list is cut
const Showing = ({ shown, of }) => (shown < of ? <p className="mb-2 text-xs text-muted-foreground">Showing {number(shown)} of {number(of)}. Search to find the others.</p> : null);

const SheetRow = ({ title, sub, right, link }) => (
  <li className="grid grid-cols-[minmax(0,1fr)_10rem_auto] items-center gap-3 px-3 py-2">
    <span className="min-w-0">
      <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">{title}</span>
      {sub && <span className="block text-xs text-muted-foreground">{sub}</span>}
    </span>
    {right}
    {link ?? <span />}
  </li>
);

// One route; open it for the exact stops commuters chose on it
const RouteDetail = ({ route, named, widestCount, range, initiallyOpen }) => {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_10rem_1rem] items-center gap-3 px-3 py-2 text-left hover:bg-muted/50 ${open ? "bg-muted/40" : ""}`}>
        <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
          <span>
            <RouteName route={route} />
          </span>
          {!route.mapped && <CheckTag>Route to check</CheckTag>}
        </span>
        <MiniBar count={route.count} of={named} widest={widestCount} color="bg-chart-1" />
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="flex flex-col gap-1.5 bg-muted/20 px-4 pt-1 pb-3">
          <p className="text-xs font-semibold text-muted-foreground">Stops chosen (From → To)</p>
          {route.journeys.length === 0 ? (
            <p className="text-sm text-muted-foreground">No From and To given on this route.</p>
          ) : (
            <ul className="divide-y divide-input/60 rounded-lg border border-input bg-card text-sm">
              {route.journeys.map((j) => (
                <li key={`${j.originValue}|${j.destinationValue}`} className="flex items-center justify-between gap-3 px-3 py-1.5">
                  <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {j.origin} → {j.destination}
                    {!j.mapped && <CheckTag />}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums">
                    <strong className="text-sm">{number(j.count)}</strong> <span className="text-muted-foreground">of {number(route.count)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to={`/requirements?${query({ route: route.route, from: range.from, to: range.to })}`} className={`self-end ${LINK}`}>
            Answers on route {route.route} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </li>
  );
};

const RoutesAll = ({ d, openRoute, searching }) => {
  if (d.routes.length === 0) return <p className={NONE}>{searching ? "No route matches this search." : "No route named in these dates."}</p>;
  const widestCount = Math.max(1, ...d.routes.map((r) => r.count));
  return (
    <>
      <Showing shown={d.routes.length} of={d.routeSummary.matchingRoutes} />
      <ul className={LIST}>
        {d.routes.map((r) => (
          <RouteDetail key={r.route} route={r} named={d.routeSummary.withRoute} widestCount={widestCount} range={d.range} initiallyOpen={r.route === openRoute} />
        ))}
      </ul>
    </>
  );
};

const PlacesAll = ({ d, searching }) => {
  if (d.places.length === 0) return <p className={NONE}>{searching ? "No place matches this search." : "No place given in these dates."}</p>;
  const widestTotal = Math.max(1, ...d.places.map((p) => p.total));
  return (
    <>
      <Showing shown={d.places.length} of={d.matchingPlaces} />
      <ul className={LIST}>
        {d.places.map((p, i) => (
          <SheetRow
            key={`${p.value}-${i}`}
            title={
              <>
                <span className="font-medium">{p.name}</span>
                {!p.mapped && <CheckTag />}
              </>
            }
            sub={`${number(p.asOrigin)} as From · ${number(p.asDestination)} as To`}
            right={<MiniBar count={p.total} widest={widestTotal} color="bg-chart-3" />}
            link={
              <Link to={`/requirements?${query({ stop: p.value, from: d.range.from, to: d.range.to })}`} className={LINK}>
                Answers
              </Link>
            }
          />
        ))}
      </ul>
    </>
  );
};

const NoBusAll = ({ d }) => {
  const { counts, places, notGiven } = d.connectivity;
  const answered = sum(counts);
  const without = noDirectBus(counts);
  const widestCount = Math.max(1, ...places.map((p) => p.count));
  return (
    <div className="flex flex-col gap-4">
      <div className="shrink-0">
      <BarList
        title={`What commuters said (${number(answered)} answered, ${number(notGiven)} did not)`}
        outOf={answered}
        rows={counts.map((c) => ({ key: c.value, label: labelFor("connectivity", c.value), count: c.count, share: answered ? Math.round((c.count * 1000) / answered) / 10 : 0 }))}
        color="bg-chart-2"
        emptyText="Nobody answered this in these dates."
      />
      </div>
      {places.length === 0 ? (
        <p className={NONE}>Everyone who answered has a direct bus.</p>
      ) : (
        <ul className={LIST}>
          {places.map((p) => (
            <SheetRow
              key={p.value}
              title={<span className="font-medium">{p.name}</span>}
              sub={[p.noBus && `${number(p.noBus)} no bus`, p.changeBus && `${number(p.changeBus)} change bus`, p.fromHere && `${number(p.fromHere)} start here`, p.toHere && `${number(p.toHere)} end here`].filter(Boolean).join(" · ")}
              right={<MiniBar count={p.count} of={without} widest={widestCount} color="bg-chart-2" />}
              link={
                <Link to={`/requirements?${query({ stop: p.value, from: d.range.from, to: d.range.to })}`} className={LINK}>
                  Answers
                </Link>
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
};

const ReviewAll = ({ d }) => {
  const { reviewRoutes, reviewRule, range } = d;
  if (reviewRoutes.length === 0) return <p className={NONE}>No route needs a review in these dates.</p>;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        Rating {reviewRule.rating}/5 or less from {reviewRule.minimum}+ commuters, or {reviewRule.minimum}+ complaints. Commuters' feedback, not a finding.
      </p>
      {reviewRoutes.map((route) => (
        <div key={route.route} className="flex flex-col gap-2 rounded-lg border border-input border-l-4 border-l-destructive p-3 text-sm">
          <span>
            <RouteName route={route} />
          </span>
          <p>
            <span className="text-xs font-semibold text-muted-foreground">Why: </span>
            {whyReview(route)}
            {route.topCategory && <span className="text-muted-foreground"> (mostly {categoryLabel(route.topCategory)})</span>}
          </p>
          {route.issuePlaces.length > 0 && (
            <p>
              <span className="text-xs font-semibold text-muted-foreground">Where: </span>
              {route.issuePlaces.map((p, i) => (
                <span key={p.placeValue}>
                  {i > 0 && ", "}
                  {p.name} ({number(p.count)}
                  {p.topCategory ? `, ${categoryLabel(p.topCategory)}` : ""})
                </span>
              ))}
            </p>
          )}
          <div className="flex justify-end gap-4">
            <Link to={`/requirements?${query({ route: route.route, from: range.from, to: range.to })}`} className={LINK}>
              Answers <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {route.issueReports > 0 && (
              <Link to={`/issues?${query({ route: route.route, range: "custom", from: range.from, to: range.to })}`} className={LINK}>
                Complaints <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

const ReasonsAll = ({ d }) => {
  const rows = d.reasons.issueCategories;
  if (rows.length === 0) return <p className={NONE}>No complaint in these dates.</p>;
  const complaints = sum(rows);
  const widestCount = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className={LIST}>
      {rows.map((c) => (
        <SheetRow
          key={c.category ?? "none"}
          title={<span className="font-medium">{c.category ? categoryLabel(c.category) : "Not given"}</span>}
          sub={reasonWhere(c)}
          right={<MiniBar count={c.count} of={complaints} widest={widestCount} color="bg-destructive/70" />}
          link={
            c.category ? (
              <Link to={`/issues?${query({ category: c.category, range: "custom", from: d.range.from, to: d.range.to })}`} className={LINK}>
                Open
              </Link>
            ) : null
          }
        />
      ))}
    </ul>
  );
};

const UnlistedAll = ({ d }) => {
  const { unlisted } = d;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Link to="/review?category=stop" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          Match places ({number(unlisted.waiting.places)}) <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link to="/review?category=route" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input px-3 text-sm font-semibold hover:bg-muted">
          Match routes ({number(unlisted.waiting.routes)}) <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <div>
        <h3 className="mb-1.5 text-sm font-semibold">Places typed ({number(unlisted.placeCount)})</h3>
        {unlisted.places.length === 0 ? (
          <p className={NONE}>Every place is in DTC's list.</p>
        ) : (
          <ul className={LIST}>
            {unlisted.places.map((p) => (
              <SheetRow key={p.name} title={<span className="font-medium">{p.name}</span>} sub={givenAs(p)} right={<span className="text-right text-xs text-muted-foreground"><strong className="text-sm text-foreground">{number(p.waiting)}</strong> waiting</span>} />
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="mb-1.5 text-sm font-semibold">Route numbers typed ({number(unlisted.routeCount)})</h3>
        {unlisted.routes.length === 0 ? (
          <p className={NONE}>Every route number is in DTC's list.</p>
        ) : (
          <ul className={LIST}>
            {unlisted.routes.map((r) => (
              <SheetRow key={r.route} title={<strong>{r.route}</strong>} right={<span className="text-right text-xs text-muted-foreground"><strong className="text-sm text-foreground">{number(r.waiting)}</strong> waiting</span>} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default RouteStopTab;
