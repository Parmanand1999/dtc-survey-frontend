import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bus, ChevronDown, Flag, MapPinned, MessageSquareWarning, Route, Search, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardReasonRoutesApi, getDashboardReviewRoutesApi, getDashboardRouteStopApi, getDashboardUnlistedApi } from "@/Services/dashboardService";
import { getErrorMessage } from "@/utils/apiError";
import { categoryLabel } from "@/features/Issues/issueLabels";
import { labelFor } from "@/features/Requirements/requirementLabels";
import { CheckTag, Empty, KpiCard, LINK, MiniBar, Panel, Row, RouteName, dates, ends, number, plural, routeText, sum, exact, exactPlural } from "./glanceUi";

// Route and stop tab (RFP 7): route and stop selections, connectivity issues, routes perceived by citizens as requiring
// review, reason categories, unlisted locations and mapping queue. One panel per point, top 5 rows, every row says WHERE.
// "View all" opens a side sheet with the full list (and the search); the details live in hover tips, not in sentences.
// The tab's answer carries only what the page shows: the long lists (every route of a reason, every route to review) are
// read when their sheet opens, a page at a time.

const TOP = 5; // rows on the page
const FULL = 50; // rows in "View all" (the API's most)
const PAGE = 20; // rows read at a time in the long "View all" lists

const query = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
const noDirectBus = (counts) => sum(counts.filter((c) => c.value === "change_bus" || c.value === "no_bus"));

const RATING_NAMES = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew behaviour", safety: "Safety" };
const whyReview = (route) =>
  [...route.lowRatings.map((r) => `${RATING_NAMES[r.rating]} ${r.average}/5`), route.issueReports > 0 && plural(route.issueReports, "complaint", "complaints")]
    .filter(Boolean)
    .join(" · ");

// Connectivity: every answer commuters gave (direct, no bus, change bus, and any other code saved, shown as it is)
const OFFICIAL = ["direct", "change_bus", "no_bus"];
const connectivityLabel = (value) => (OFFICIAL.includes(value) ? labelFor("connectivity", value) : `Other answer ("${value}")`);
const connectivityColor = (value) => (value === "direct" ? "bg-chart-1" : "bg-chart-2");
// "Narela Terminal → Jaitpur Crossing"; an end not given says so
const journeyText = (j) => (j.origin === null && j.destination === null ? "Journey not given" : `${j.origin ?? "From not given"} → ${j.destination ?? "To not given"}`);

// A small switch in a panel header: [["routes", "Routes"], ["places", "Stops"]]
const Switch = ({ label, options, value, onChange }) => (
  <span role="group" aria-label={label} className="flex rounded-md bg-muted p-0.5 text-xs font-semibold">
    {options.map(([key, text]) => (
      <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`cursor-pointer rounded px-2 py-0.5 ${value === key ? "bg-card shadow-xs" : "text-muted-foreground hover:text-foreground"}`}>
        {text}
      </button>
    ))}
  </span>
);

// "See this commuter" / "See these 12 commuters": the count is what the page it opens shows
const see = (n, one, many) => (n === 1 ? `See this ${one}` : `See these ${number(n)} ${many}`);

// Where a typed place was given: "3 as From · 1 as To · 2 in complaints"
const givenAs = (p) =>
  [p.asOrigin && `${number(p.asOrigin)} as From`, p.asDestination && `${number(p.asDestination)} as To`, p.inIssues && `${number(p.inIssues)} in ${p.inIssues === 1 ? "a complaint" : "complaints"}`]
    .filter(Boolean)
    .join(" · ");

// ---------- The page: five small cards and six panels ----------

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
          value={routeSummary.distinctRoutes}
          note={`${number(data.distinctPlaces)} stops and places`}
          tip={`${when}: ${exact(routeSummary.withRoute)} of ${exact(data.total)} commuters named a route`}
          onOpen={open("routes")}
        />
        <KpiCard
          icon={Bus}
          tone="orange"
          title="Connectivity issues"
          value={without}
          note={`of ${number(answered)} have no direct bus`}
          tip={`${when}: ${connectivity.counts.map((c) => `${connectivityLabel(c.value)} ${exact(c.count)}`).join(" · ")}${connectivity.notGiven ? ` · not answered ${exact(connectivity.notGiven)}` : ""}`}
          onOpen={open("connectivity")}
        />
        <KpiCard
          icon={Flag}
          tone="red"
          title="Routes to review"
          value={data.reviewRoutesCount}
          note={`of ${number(data.reviewRoutesOutOf)} routes`}
          tip={`${when}: of ${exact(data.reviewRoutesOutOf)} routes named in answers or complaints, these have low ratings or many complaints (commuters' feedback, not a finding)`}
          onOpen={open("review")}
        />
        <KpiCard
          icon={MessageSquareWarning}
          tone="blue"
          title="Complaints"
          value={complaints}
          note={topReason ? `Top reason: ${categoryLabel(topReason.category)}` : "None"}
          tip={`${when}: complaints commuters sent, by reason`}
          onOpen={open("reasons")}
        />
        <KpiCard
          icon={MapPinned}
          tone="slate"
          title="Not in DTC's list"
          value={unlisted.placeCount + unlisted.routeCount}
          note={`${plural(unlisted.placeCount, "place", "places")} · ${plural(unlisted.routeCount, "route", "routes")} · waiting now`}
          tip={`Different places and route numbers commuters typed that DTC's list does not have, waiting in the Review queue now (not only these dates): ${exactPlural(unlisted.waiting.places + unlisted.waiting.routes, "answer", "answers")} in all`}
          onOpen={open("unlisted")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={pick === "routes" ? "Routes chosen" : "Stops chosen"}
          tip={pick === "routes" ? `${when}: routes commuters named, out of ${exact(routeSummary.withRoute)} who named one` : `${when}: stops and places commuters chose as From or To`}
          extra={<Switch label="Show routes or stops" options={[["routes", "Routes"], ["places", "Stops"]]} value={pick} onChange={setPick} />}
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
                tip={`${when}: ${exact(r.count)} of ${exact(routeSummary.withRoute)} commuters chose route ${routeText(r)}. Click to see their stops.`}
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
                tip={`${when}: ${p.name} chosen ${exact(p.total)} times (${exact(p.asOrigin)} as From, ${exact(p.asDestination)} as To)`}
                onClick={open("places")}
              />
            ))}
            </>
          )}
        </Panel>

        <Panel
          title="Connectivity"
          tip={`${when}: what ${exact(answered)} commuters said about a bus for their journey${connectivity.notGiven ? ` (${exact(connectivity.notGiven)} did not answer)` : ""}. Click one to see their journeys.`}
          onAll={open("connectivity")}
        >
          {connectivity.counts.length === 0 && <Empty text="Nobody answered this in these dates." />}
          {connectivity.counts.slice(0, TOP).map((c) => (
            <Row
              key={c.value}
              title={connectivityLabel(c.value)}
              right={<MiniBar count={c.count} of={answered} widest={widest(connectivity.counts)} color={connectivityColor(c.value)} />}
              tip={`${when}: ${exact(c.count)} of ${exact(answered)} commuters · ${exactPlural(c.distinctJourneys, "journey", "journeys")}. Click to see where.`}
              onClick={open("connectivity", c.value)}
            />
          ))}
        </Panel>

        <Panel title="Routes to review" extra={<span className="truncate text-xs text-muted-foreground">Commuters' feedback, not a finding</span>} tip={`${when}: a rating of ${data.reviewRule.rating}/5 or less from ${data.reviewRule.minimum}+ commuters, or ${data.reviewRule.minimum}+ complaints`} onAll={open("review")} allCount={data.reviewRoutesCount}>
          {review.length === 0 && <Empty text="No route needs a review in these dates." />}
          {review.map((r) => (
            <Row
              key={r.route}
              title={<RouteName route={r} />}
              sub={r.issuePlaces.length ? `At ${r.issuePlaces.slice(0, 2).map((p) => p.name).join(", ")}` : `Rated by ${plural(r.commuters, "commuter", "commuters")}`}
              right={<span className="block truncate text-right text-xs font-medium text-destructive">{whyReview(r)}</span>}
              tip={`${when}: route ${routeText(r)} · ${whyReview(r)}${r.issuePlaces.length ? ` · complaints at ${r.issuePlaces.map((p) => `${p.name} (${exact(p.count)})`).join(", ")}` : ""}`}
              onClick={open("review")}
            />
          ))}
        </Panel>

        <Panel title="Complaints by reason" tip={`${when}: ${exactPlural(complaints, "complaint", "complaints")}, with the route named most for each reason and where on it. View all shows every route and place.`} onAll={open("reasons")}>
          {reasonRows.length === 0 && <Empty text="No complaint in these dates." />}
          {reasonRows.map((c) => (
            <Row
              key={c.category ?? "none"}
              title={c.category ? categoryLabel(c.category) : "Not given"}
              sub={reasonWhereShort(c)}
              right={<MiniBar count={c.count} of={complaints} widest={widest(reasonRows)} color="bg-destructive/70" />}
              tip={`${when}: ${exact(c.count)} of ${exact(complaints)} complaints · ${reasonTip(c)}. Click to see every route and place.`}
              onClick={open("reasons", c.category ?? "none")}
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
            <li key={w.key} title={`${w.name}: ${exactPlural(w.waiting, "answer", "answers")} waiting${w.tip ? ` · ${w.tip}` : ""}`}>
              {w.name} <span className="text-xs text-muted-foreground">({number(w.waiting)})</span>
            </li>
          ))}
        </ul>
        <span className="flex flex-wrap items-center gap-2">
          <Link to="/review?category=stop" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
            Match places ({number(unlisted.waiting.places)} waiting) <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link to="/review?category=route" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-input px-3 text-xs font-semibold hover:bg-muted">
            Match routes ({number(unlisted.waiting.routes)} waiting) <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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

// The hover tip says it in full: "most on route 534 · Kashmere Gate ⇄ Mehrauli (4); of these, 3 at Dwarka Mor"
const reasonTip = (c) =>
  c.where
    ? `most on route ${routeText(c.where)} (${exact(c.where.count)})${c.where.place ? `; of these, ${exact(c.where.place.count)} at ${c.where.place.name}` : ""}`
    : "no route given";

// Short, for the page: "Most on route 534 (4) · at Dwarka Mor (3)"
const reasonWhereShort = (c) =>
  c.where ? [`Most on route ${c.where.route} (${number(c.where.count)})`, c.where.place && `at ${c.where.place.name} (${number(c.where.place.count)})`].filter(Boolean).join(" · ") : "No route given";

// ---------- "View all": the full list in a side sheet ----------

const SHEETS = {
  routes: { title: "Routes chosen", search: "Route number or a place on it", fetch: true },
  places: { title: "Stops and places chosen", search: "Search a place", fetch: true },
  connectivity: { title: "Connectivity", fetch: true },
  review: { title: "Routes to review" },
  reasons: { title: "Complaints by reason" },
  unlisted: { title: "Not in DTC's list" }, // its two lists are read page by page
};

const AllSheet = ({ sheet, data, onClose }) => (
  <Sheet open={Boolean(sheet?.open)} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-2xl">
      {sheet && <SheetBody key={sheet.n} sheet={sheet} data={data} />}
    </SheetContent>
  </Sheet>
);

// A long "View all" list, read a page at a time: the first page when it shows, the next on "Show more".
// A page that failed is asked again on the next click.
const usePages = (load, params) => {
  const key = JSON.stringify(params);
  const [want, setWant] = useState({ page: 1, n: 0 });
  const [state, setState] = useState({ rows: [], total: 0, loading: true, error: "" });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    load({ ...JSON.parse(key), page: want.page, limit: PAGE })
      .then((res) => {
        if (!live) return;
        const d = res.data.data;
        setState((s) => ({ rows: [...(want.page === 1 ? [] : s.rows), ...(d.rows ?? d.routes)], total: d.total, loading: false, error: "" }));
      })
      .catch((err) => live && setState((s) => ({ ...s, loading: false, error: err.response ? getErrorMessage(err, "Could not load the list.") : "Could not reach the server." })));
    return () => {
      live = false;
    };
  }, [load, key, want]);
  return { ...state, more: () => setWant((w) => ({ page: Math.floor(state.rows.length / PAGE) + 1, n: w.n + 1 })) };
};

// While the first page comes
const LoadingRows = ({ rows = 3 }) => (
  <div className="flex flex-col gap-2 py-1" role="status" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => (
      <Skeleton key={i} className="h-12 w-full" />
    ))}
  </div>
);

// Under a long list: the error of a page that failed, and "Show more (20 of 836)" while some are left
const ListEnd = ({ list }) => (
  <>
    {list.error && <p className="text-sm text-destructive">{list.error}</p>}
    {list.rows.length < list.total && (
      <button type="button" disabled={list.loading} onClick={list.more} className="cursor-pointer self-center rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:cursor-wait disabled:opacity-60">
        {list.loading ? "Loading…" : `Show more (${number(list.rows.length)} of ${number(list.total)})`}
      </button>
    )}
  </>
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
    connectivity: <ConnectivityAll d={d} initial={sheet.route} />,
    review: <ReviewAll d={d} />,
    reasons: <ReasonsAll d={d} openReason={sheet.route} />,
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

// "Showing 50 of 120" when the list is cut; "Search to find the others" only where the sheet has a search box
const Showing = ({ shown, of, search = true }) =>
  shown < of ? (
    <p className="mb-2 text-xs text-muted-foreground">
      {search ? `Showing ${number(shown)} of ${number(of)}. Search to find the others.` : `Showing the top ${number(shown)} of ${number(of)} journeys, most commuters first.`}
    </p>
  ) : null;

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
          <p className="text-xs font-semibold text-muted-foreground">Where these commuters travel (From → To)</p>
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
            {see(route.count, "commuter", "commuters")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
      <p className="mb-2 text-xs text-muted-foreground">
        {number(d.routeSummary.withRoute)} of {number(d.total)} commuters named a route · {number(d.routeSummary.routeNotKnown)} did not
      </p>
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
                {see(p.total, "commuter", "commuters")}
              </Link>
            }
          />
        ))}
      </ul>
    </>
  );
};

// Pick an answer, see the journeys (From → To) behind it. One commuter has one journey, so the rows add up to the answer.
const ConnectivityAll = ({ d, initial }) => {
  const { counts, notGiven } = d.connectivity;
  const [pickValue, setPickValue] = useState(initial ?? counts.find((c) => c.value !== "direct")?.value ?? counts[0]?.value);
  const answered = sum(counts);
  const picked = counts.find((c) => c.value === pickValue);
  if (!counts.length) return <p className={NONE}>Nobody answered this in these dates.</p>;
  const widestCount = Math.max(1, ...(picked?.journeys ?? []).map((j) => j.count));
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        {number(answered)} answered{notGiven ? `, ${number(notGiven)} did not` : ""}
      </p>
      <div role="group" aria-label="Pick an answer" className="flex flex-wrap gap-2">
        {counts.map((c) => (
          <button
            key={c.value}
            type="button"
            aria-pressed={c.value === pickValue}
            onClick={() => setPickValue(c.value)}
            title={`${exact(c.count)} of ${exact(answered)} commuters`}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${c.value === pickValue ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-muted"}`}
          >
            {connectivityLabel(c.value)} <span className="tabular-nums">{number(c.count)}</span>
          </button>
        ))}
      </div>
      {picked && (
        <>
          {/* Every commuter who gave this answer, on the Requirements page with the same filter (any other code cannot be filtered) */}
          {OFFICIAL.includes(picked.value) && (
            <Link to={`/requirements?${query({ connectivity: picked.value, from: d.range.from, to: d.range.to })}`} className={`self-end ${LINK}`}>
              {picked.count === 1 ? "See this commuter" : `See all ${number(picked.count)} commuters`} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
          <Showing shown={picked.journeys.length} of={picked.distinctJourneys} search={false} />
          <ul className={LIST}>
            {picked.journeys.map((j, i) => (
              <SheetRow
                key={`${j.originValue}|${j.destinationValue}|${i}`}
                title={<span className="font-medium">{journeyText(j)}</span>}
                right={<MiniBar count={j.count} of={picked.count} widest={widestCount} color={connectivityColor(picked.value)} />}
                link={
                  j.originValue !== null && j.destinationValue !== null && OFFICIAL.includes(picked.value) ? (
                    <Link to={`/requirements?${query({ origin: j.originValue, destination: j.destinationValue, connectivity: picked.value, from: d.range.from, to: d.range.to })}`} className={LINK}>
                      {see(j.count, "commuter", "commuters")}
                    </Link>
                  ) : null
                }
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

// All four ratings of a route: a low one in red, one with too few ratings in grey (not enough to judge)
const RouteRatings = ({ route, minimum, low }) => (
  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
    <span className="text-xs font-semibold text-muted-foreground">Ratings:</span>
    {route.ratings.every((r) => !r.rated) && <span className="text-muted-foreground">Nobody rated this route</span>}
    {route.ratings.some((r) => r.rated) && route.ratings.map((r) => {
      const few = r.rated < minimum;
      const bad = !few && r.average <= low;
      return (
        <span
          key={r.rating}
          title={r.rated ? `${RATING_NAMES[r.rating]}: ${r.average} of 5 from ${exactPlural(r.rated, "commuter", "commuters")}${few ? ` (fewer than ${minimum}, too few to judge)` : ""}` : `${RATING_NAMES[r.rating]}: nobody rated it`}
          className={bad ? "font-semibold text-destructive" : few ? "text-muted-foreground" : ""}
        >
          {RATING_NAMES[r.rating]} {r.rated ? `${r.average}/5` : "–"}
          <span className="text-xs text-muted-foreground"> ({few ? (r.rated ? `only ${number(r.rated)}` : "none") : number(r.rated)})</span>
        </span>
      );
    })}
  </p>
);

const ReviewAll = ({ d }) => {
  const { reviewRule, range } = d;
  const list = usePages(getDashboardReviewRoutesApi, { from: range.from, to: range.to });
  if (list.rows.length === 0) {
    if (list.loading) return <LoadingRows rows={4} />;
    return list.error ? <p className="text-sm text-destructive">{list.error}</p> : <p className={NONE}>No route needs a review in these dates.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        Rating {reviewRule.rating}/5 or less from {reviewRule.minimum}+ commuters, or {reviewRule.minimum}+ complaints. Commuters' feedback, not a finding.
      </p>
      {list.rows.map((route) => (
        <div key={route.route} className="flex flex-col gap-2 rounded-lg border border-input border-l-4 border-l-destructive p-3 text-sm">
          <span>
            <RouteName route={route} />
          </span>
          <p>
            <span className="text-xs font-semibold text-muted-foreground">Why: </span>
            {whyReview(route)}
          </p>
          <RouteRatings route={route} minimum={reviewRule.minimum} low={reviewRule.rating} />
          {route.complaintReasons.length > 0 && (
            <p>
              <span className="text-xs font-semibold text-muted-foreground">Complaints: </span>
              {route.complaintReasons.map((c) => `${c.category ? categoryLabel(c.category) : "Reason not given"} ${number(c.count)}`).join(" · ")}
            </p>
          )}
          {route.askedFor.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xs font-semibold text-muted-foreground" title="What commuters on this route asked for about the route itself">Asked for:</span>
              {route.askedFor.map((x) => (
                <Link
                  key={x.improvement}
                  to={`/requirements?${query({ route: route.route, improvement: x.improvement, from: range.from, to: range.to })}`}
                  title={`${exactPlural(x.count, "commuter", "commuters")} on route ${route.route} asked for this. Click to see them.`}
                  className="text-primary hover:underline"
                >
                  {labelFor("improvement", x.improvement)} {number(x.count)}
                </Link>
              ))}
            </p>
          )}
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
            {route.commuters > 0 && (
              <Link to={`/requirements?${query({ route: route.route, from: range.from, to: range.to })}`} className={LINK}>
                {see(route.commuters, "commuter", "commuters")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            {route.issueReports > 0 && (
              <Link to={`/issues?${query({ route: route.route, range: "custom", from: range.from, to: range.to })}`} className={LINK}>
                {see(route.issueReports, "complaint", "complaints")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      ))}
      <ListEnd list={list} />
    </div>
  );
};

// The complaints of one reason on the Issues page: the reason, the route ("unknown" = no route), the place, the dates
const issuesOf = (range, params) => `/issues?${query({ ...params, range: "custom", from: range.from, to: range.to })}`;

// One reason; open it for EVERY route its complaints named, and every place on each route. Routes add up to the
// reason, places to the route, and each link opens exactly the complaints it counts.
const ReasonDetail = ({ c, complaints, widestCount, range, initiallyOpen }) => {
  const [open, setOpen] = useState(initiallyOpen);
  const named = c.routeCount;
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_10rem_1rem] items-center gap-3 px-3 py-2 text-left hover:bg-muted/50 ${open ? "bg-muted/40" : ""}`}>
        <span className="min-w-0">
          <span className="block text-sm font-medium">{c.category ? categoryLabel(c.category) : "Not given"}</span>
          <span className="block text-xs text-muted-foreground">{named ? `On ${plural(named, "route", "routes")}` : "No route given"}</span>
        </span>
        <MiniBar count={c.count} of={complaints} widest={widestCount} color="bg-destructive/70" />
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && <ReasonRoutes c={c} range={range} />}
    </li>
  );
};

// Read when a reason is opened: its routes a page at a time, each with its top 10 places and "+N more places"
const ReasonRoutes = ({ c, range }) => {
  const list = usePages(getDashboardReasonRoutesApi, { from: range.from, to: range.to, category: c.category ?? "none" });
  return (
    <div className="flex flex-col gap-1.5 bg-muted/20 px-4 pt-1 pb-3">
      {list.rows.length === 0 && list.loading && <LoadingRows rows={Math.min(3, Math.max(1, c.routeCount))} />}
      {list.rows.length > 0 && (
        <ul className="divide-y divide-input/60 rounded-lg border border-input bg-card text-sm">
          {list.rows.map((r) => {
            const route = r.route ?? "unknown";
            return (
              <li key={route} className="flex flex-col gap-1 px-3 py-2">
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">{r.route === null ? <span className="font-medium">Route not given</span> : <RouteName route={r} />}</span>
                  <span className="shrink-0 text-xs tabular-nums">
                    <strong className="text-sm">{number(r.count)}</strong> <span className="text-muted-foreground">of {number(c.count)}</span>
                  </span>
                </span>
                <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {r.places.map((p) =>
                    c.category ? (
                      <Link
                        key={p.value ?? "none"}
                        to={issuesOf(range, { category: c.category, route, place: p.value ?? "unknown", placeName: p.name ?? "" })}
                        className="text-primary hover:underline"
                        title={`${see(p.count, "complaint", "complaints")} at ${p.name ?? "no place given"}`}
                      >
                        {p.name ?? "Place not given"} {number(p.count)}
                      </Link>
                    ) : (
                      <span key={p.value ?? "none"} className="text-muted-foreground">
                        {p.name ?? "Place not given"} {number(p.count)}
                      </span>
                    ),
                  )}
                  {r.placeCount > r.places.length && (
                    <span
                      className="text-muted-foreground"
                      title={`${exactPlural(r.otherPlaces, "complaint", "complaints")} at ${exactPlural(r.placeCount - r.places.length, "other place", "other places")}${c.category ? ". The link below opens every complaint on this route" : ""}`}
                    >
                      +{plural(r.placeCount - r.places.length, "more place", "more places")} ({number(r.otherPlaces)})
                    </span>
                  )}
                </span>
                {c.category && (
                  <Link to={issuesOf(range, { category: c.category, route })} className={`self-end ${LINK}`}>
                    {see(r.count, "complaint", "complaints")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <ListEnd list={list} />
      {c.category && list.total > 1 && (
        <Link to={issuesOf(range, { category: c.category })} className={`self-end ${LINK}`}>
          See all {number(c.count)} {c.count === 1 ? "complaint" : "complaints"} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
};

const ReasonsAll = ({ d, openReason }) => {
  const rows = d.reasons.issueCategories;
  if (rows.length === 0) return <p className={NONE}>No complaint in these dates.</p>;
  const complaints = sum(rows);
  const widestCount = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className={LIST}>
      {rows.map((c) => (
        <ReasonDetail key={c.category ?? "none"} c={c} complaints={complaints} widestCount={widestCount} range={d.range} initiallyOpen={openReason === (c.category ?? "none")} />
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
          Match places ({number(unlisted.waiting.places)} waiting) <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link to="/review?category=route" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input px-3 text-sm font-semibold hover:bg-muted">
          Match routes ({number(unlisted.waiting.routes)} waiting) <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <div>
        <h3 className="mb-1.5 text-sm font-semibold">Places typed ({number(unlisted.placeCount)})</h3>
        {unlisted.placeCount === 0 ? (
          <p className={NONE}>Every place is in DTC's list.</p>
        ) : (
          <UnlistedList category="stop" />
        )}
      </div>
      <div>
        <h3 className="mb-1.5 text-sm font-semibold">Route numbers typed ({number(unlisted.routeCount)})</h3>
        {unlisted.routeCount === 0 ? (
          <p className={NONE}>Every route number is in DTC's list.</p>
        ) : (
          <UnlistedList category="route" />
        )}
      </div>
    </div>
  );
};

// One list of "Not in DTC's list" (places or route numbers), 20 at a time with "Show more", most waiting first
const UnlistedList = ({ category }) => {
  const list = usePages(getDashboardUnlistedApi, { category });
  const waiting = (n) => (
    <span className="text-right text-xs text-muted-foreground">
      <strong className="text-sm text-foreground">{number(n)}</strong> waiting
    </span>
  );
  if (list.loading && list.rows.length === 0) return <LoadingRows />;
  return (
    <div className="flex flex-col gap-2">
      <ul className={LIST}>
        {list.rows.map((r) =>
          category === "stop" ? (
            <SheetRow key={r.name} title={<span className="font-medium">{r.name}</span>} sub={givenAs(r)} right={waiting(r.waiting)} />
          ) : (
            <SheetRow key={r.route} title={<strong>{r.route}</strong>} right={waiting(r.waiting)} />
          ),
        )}
      </ul>
      <ListEnd list={list} />
    </div>
  );
};

export default RouteStopTab;
