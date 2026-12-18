import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bus, ChevronDown, Flag, MapPinned, MessageSquareWarning, Route, Search, X } from "lucide-react";
import { categoryLabel } from "@/features/Issues/issueLabels";
import { labelFor } from "@/features/Requirements/requirementLabels";
import BarList from "./BarList";
import { TopPicker } from "./dashboardUi";

// Route and stop tab (RFP 7). The RFP line has five points, and each one is its own part of the page, in this order:
// 1 route and stop selections, 2 connectivity issues, 3 routes perceived by citizens as requiring review,
// 4 reason categories, 5 unlisted locations and mapping queue. Every number says WHERE: the place and the route.

const number = (n) => n.toLocaleString("en-IN");
const percent = (count, total) => (total ? Math.round((count * 1000) / total) / 10 : 0);
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
const query = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();

const RATING_NAMES = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew behaviour", safety: "Safety" };

const LINK = "inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-primary hover:underline";
const CHECK_TAG = "inline-block rounded bg-chart-2/15 px-1.5 py-0.5 align-middle text-xs font-normal whitespace-nowrap text-chart-5 hover:bg-chart-2/25";
const EMPTY = "rounded-lg bg-muted/60 px-3 py-6 text-center text-sm text-muted-foreground";
const LIST_BOX = "max-h-[30rem] overflow-auto rounded-lg border border-input text-sm";
const HEAD = "sticky top-0 z-10 border-b border-input bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground";
const ROW = "border-t border-input/60 px-3 py-2.5 first:border-t-0 hover:bg-muted/50";

// Full class names, so Tailwind can see them
const TONES = {
  green: { bar: "bg-chart-1", bubble: "bg-chart-1/10 text-chart-1" },
  orange: { bar: "bg-chart-2", bubble: "bg-chart-2/10 text-chart-2" },
  blue: { bar: "bg-chart-3", bubble: "bg-chart-3/10 text-chart-3" },
  red: { bar: "bg-destructive", bubble: "bg-destructive/10 text-destructive" },
  slate: { bar: "bg-chart-5", bubble: "bg-chart-5/10 text-chart-5" },
};

// One key number on top, one for each part of the page. Click it to jump to that part.
const KpiCard = ({ icon: Icon, tone, title, value, note, tip, onOpen, footer }) => (
  <div className="relative flex flex-col overflow-hidden rounded-xl border border-input bg-card shadow-xs transition-shadow hover:shadow-md" title={tip}>
    <span className={`absolute inset-x-0 top-0 h-1 ${TONES[tone].bar}`} aria-hidden="true" />
    <button type="button" onClick={onOpen} className="flex flex-1 cursor-pointer items-start gap-3 p-3.5 pt-5 text-left">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${TONES[tone].bubble}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-muted-foreground">{title}</span>
        <span className="block text-3xl leading-tight font-bold tabular-nums">{value}</span>
        <span className="block text-xs leading-snug text-muted-foreground">{note}</span>
      </span>
    </button>
    {footer && <div className="border-t border-input/60 bg-muted/30 px-4 py-1.5 text-xs">{footer}</div>}
  </div>
);

// One part of the page: a plain question as the title, one line under it, and the RFP point it answers
const Section = ({ id, step, title, rfp, hint, children }) => (
  <section id={id} className="flex scroll-mt-20 flex-col gap-4 rounded-xl border border-input bg-card p-5 shadow-xs">
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground" aria-hidden="true">
        {step}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-lg leading-tight font-semibold">{title}</h2>
          <span className="rounded-full border border-input px-2 py-0.5 text-[11px] font-medium text-muted-foreground" title="The point of the RFP (section 7, route tab) this part answers">
            RFP: {rfp}
          </span>
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>
      </div>
    </div>
    {children}
  </section>
);

// A small heading inside a part, with a line that says what the list counts
const SubHeading = ({ title, hint, right }) => (
  <div className="flex flex-wrap items-end justify-between gap-2">
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
    {right}
  </div>
);

// A bar with "5 of 14" beside it
const CountBar = ({ count, of, widest, color = "bg-primary", tip }) => (
  <span className="flex items-center gap-2" title={tip}>
    <span className="h-2.5 flex-1 rounded-full bg-muted">
      <span className={`block h-2.5 rounded-full ${color}`} style={{ width: `${Math.max(2, (count / Math.max(1, widest)) * 100)}%` }} />
    </span>
    <span className="w-16 shrink-0 text-right tabular-nums">
      <strong>{number(count)}</strong> <span className="text-xs text-muted-foreground">of {number(of)}</span>
    </span>
  </span>
);

// "534 · Kashmere Gate ⇄ Mehrauli". Not everyone remembers a number, so the two ends always go with it.
const RouteName = ({ route, mapped = Boolean(route.from) }) => (
  <span className="min-w-0 break-words">
    <strong>{route.route}</strong>
    {route.from && (
      <span className="text-muted-foreground">
        {" · "}
        {route.circular ? `${route.from} (circular)` : `${route.from} ⇄ ${route.to}`}
      </span>
    )}
    {!mapped && (
      <Link to="/review?category=route" onClick={(e) => e.stopPropagation()} title="This route is not in DTC's list yet. Open the Review queue to match it." className={`ml-2 ${CHECK_TAG}`}>
        Route to check
      </Link>
    )}
  </span>
);

const PlaceToCheck = () => (
  <Link to="/review?category=stop" onClick={(e) => e.stopPropagation()} title="This place is not in DTC's list yet. Open the Review queue to match it." className={`ml-2 ${CHECK_TAG}`}>
    Place to check
  </Link>
);

// A search box that updates the list a moment after the officer stops typing
const SearchBox = ({ value, onSearch, placeholder, label }) => {
  const [text, setText] = useState(value);
  useEffect(() => {
    if (text === value) return undefined;
    const timer = setTimeout(() => onSearch(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text, value, onSearch]);
  return (
    <div className="flex items-center gap-1">
      <label className="relative">
        <span className="sr-only">{label}</span>
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} maxLength={60} className="h-9 w-64 rounded-lg border border-input bg-card pr-2 pl-8 text-sm" />
      </label>
      {value && (
        <button type="button" onClick={() => { setText(""); onSearch(""); }} className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-primary/10">
          <X className="h-4 w-4" aria-hidden="true" /> Clear
        </button>
      )}
    </div>
  );
};

// ---------- 1. Route and stop selections ----------

const ROUTE_GRID = "grid grid-cols-[2rem_minmax(14rem,1fr)_minmax(9rem,13rem)_1.5rem] items-center gap-x-3";
const JOURNEY_GRID = "grid grid-cols-[minmax(0,1fr)_6rem_4.5rem] items-center gap-x-3";

// One route: the number with its ends, how many chose it; open it for the exact stops they chose
const RouteRow = ({ route, rank, widest, named, range, open, onToggle }) => (
  <li className="border-t border-input/60 first:border-t-0">
    <div onClick={onToggle} className={`${ROUTE_GRID} cursor-pointer px-3 py-2.5 transition-colors hover:bg-muted/50 ${open ? "bg-muted/40" : ""}`}>
      <span className="text-xs text-muted-foreground">{rank}</span>
      <button type="button" aria-expanded={open} className="cursor-pointer text-left" title="Click to see the exact stops commuters chose on this route">
        <RouteName route={route} mapped={route.mapped} />
      </button>
      <CountBar count={route.count} of={named} widest={widest} tip={`${number(route.count)} of ${number(named)} commuters who named a route chose this one`} />
      <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
    </div>
    {open && (
      <div className="flex flex-col gap-2 bg-muted/20 px-4 pt-3 pb-4">
        <SubHeading title="Stops chosen on this route" hint={`From and To, as the ${number(route.count)} commuters on this route chose them`} />
        {route.journeys.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nobody gave both a From and a To place on this route.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-input bg-card text-sm">
            <div className={`${JOURNEY_GRID} border-b border-input bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground`}>
              <span>From → To</span>
              <span className="text-right">Commuters</span>
              <span />
            </div>
            <ul className="divide-y divide-input/60">
              {route.journeys.map((j) => (
                <li key={`${j.originValue}|${j.destinationValue}`} className={`${JOURNEY_GRID} px-3 py-2`}>
                  <span className="min-w-0 break-words">
                    {j.origin} → {j.destination}
                    {!j.mapped && <PlaceToCheck />}
                  </span>
                  <span className="text-right tabular-nums" title={`${number(j.count)} of ${number(route.count)} commuters on this route`}>
                    <strong>{number(j.count)}</strong> <span className="text-xs text-muted-foreground">of {number(route.count)}</span>
                  </span>
                  <Link to={`/requirements?${query({ route: route.route, origin: j.originValue, destination: j.destinationValue, from: range.from, to: range.to })}`} title="Open these commuters' answers" className={`justify-end ${LINK}`}>
                    Answers
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex justify-end">
          <Link to={`/requirements?${query({ route: route.route, from: range.from, to: range.to })}`} className={`text-sm ${LINK}`}>
            All answers on route {route.route} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    )}
  </li>
);

const RoutesList = ({ data, top, onTop, filters, onFilters }) => {
  const [openKey, setOpenKey] = useState(null);
  const named = data.routeSummary.withRoute;
  const widest = Math.max(1, ...data.routes.map((r) => r.count));
  return (
    <div className="flex flex-col gap-2">
      <SubHeading
        title="Routes chosen"
        hint={`${number(named)} of ${number(data.total)} commuters named a route; ${number(data.routeSummary.routeNotKnown)} did not know it`}
        right={
          <div className="flex flex-wrap items-center gap-3">
            <SearchBox value={filters.rq} onSearch={(rq) => onFilters({ rq })} placeholder="Route number or a place on it" label="Search a route" />
            <span className="text-xs text-muted-foreground">Showing {number(data.routes.length)} of {number(data.routeSummary.matchingRoutes)}</span>
            <TopPicker value={top} onChange={onTop} />
          </div>
        }
      />
      {data.routes.length === 0 ? (
        <p className={EMPTY}>{filters.rq ? "No route matches this search." : "No commuter has named a route in these dates."}</p>
      ) : (
        <div className={LIST_BOX}>
          <div className="min-w-[560px]">
            <div className={`${ROUTE_GRID} ${HEAD}`}>
              <span>#</span>
              <span>Route</span>
              <span title="Commuters who named this route, out of all who named a route">Commuters</span>
              <span />
            </div>
            <ul>
              {data.routes.map((r, i) => (
                <RouteRow key={r.route} route={r} rank={i + 1} widest={widest} named={named} range={data.range} open={openKey === r.route} onToggle={() => setOpenKey(openKey === r.route ? null : r.route)} />
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

const PLACE_GRID = "grid grid-cols-[2rem_minmax(0,1fr)_minmax(8rem,11rem)_5.5rem_5.5rem_4.5rem] items-center gap-x-3";

const PlacesList = ({ data, filters, onFilters }) => {
  const widest = Math.max(1, ...data.places.map((p) => p.total));
  const total = data.total;
  return (
    <div className="flex flex-col gap-2">
      <SubHeading
        title="Stops and places chosen"
        hint="Where commuters start (From here) and end (To here) their journey"
        right={
          <div className="flex flex-wrap items-center gap-3">
            <SearchBox value={filters.pq} onSearch={(pq) => onFilters({ pq })} placeholder="Search a place" label="Search a place" />
            <span className="text-xs text-muted-foreground">Showing {number(data.places.length)} of {number(data.matchingPlaces)}</span>
          </div>
        }
      />
      {data.places.length === 0 ? (
        <p className={EMPTY}>{filters.pq ? "No place matches this search." : "No commuter has given a From or To place in these dates."}</p>
      ) : (
        <div className={LIST_BOX}>
          <div className="min-w-[640px]">
            <div className={`${PLACE_GRID} ${HEAD}`}>
              <span>#</span>
              <span>Place</span>
              <span title="Times this place was chosen, as a start or an end">Chosen</span>
              <span className="text-right" title="Commuters who start their journey here">From here</span>
              <span className="text-right" title="Commuters who end their journey here">To here</span>
              <span />
            </div>
            <ul>
              {data.places.map((p, i) => (
                <li key={`${p.value}-${i}`} className={`${PLACE_GRID} ${ROW}`}>
                  <span className="text-xs text-muted-foreground">{i + 1}</span>
                  <span className="min-w-0 break-words font-medium">
                    {p.name}
                    {!p.mapped && <PlaceToCheck />}
                  </span>
                  <span className="flex items-center gap-2" title={`Chosen ${number(p.total)} times (a commuter can choose it as From and as To)`}>
                    <span className="h-2.5 flex-1 rounded-full bg-muted">
                      <span className="block h-2.5 rounded-full bg-chart-3" style={{ width: `${Math.max(2, (p.total / widest) * 100)}%` }} />
                    </span>
                    <strong className="w-8 text-right tabular-nums">{number(p.total)}</strong>
                  </span>
                  <span className="text-right tabular-nums" title={`${number(p.asOrigin)} of ${number(total)} commuters start here`}>
                    {number(p.asOrigin)} <span className="text-xs text-muted-foreground">of {number(total)}</span>
                  </span>
                  <span className="text-right tabular-nums" title={`${number(p.asDestination)} of ${number(total)} commuters end here`}>
                    {number(p.asDestination)} <span className="text-xs text-muted-foreground">of {number(total)}</span>
                  </span>
                  <Link to={`/requirements?${query({ stop: p.value, from: data.range.from, to: data.range.to })}`} title="Open the answers that start or end here" className={`justify-end ${LINK}`}>
                    Answers
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

// ---------- 2. Connectivity issues ----------

const NOBUS_GRID = "grid grid-cols-[minmax(0,1fr)_minmax(9rem,13rem)_4.5rem_5.5rem_4.5rem] items-center gap-x-3";

const ConnectivityPart = ({ data }) => {
  const { counts, places, pairs } = data.connectivity;
  const answered = counts.reduce((sum, c) => sum + c.count, 0);
  const without = counts.filter((c) => c.value === "change_bus" || c.value === "no_bus").reduce((sum, c) => sum + c.count, 0);
  const widestPlace = Math.max(1, ...places.map((p) => p.count));
  const widestPair = Math.max(1, ...pairs.map((p) => p.changeBus + p.noBus));
  const range = data.range;
  return (
    <div className="flex flex-col gap-5">
      <div className="max-w-2xl">
        <BarList
          title={`What commuters said (${number(answered)} answered, ${number(data.connectivity.notGiven)} did not)`}
          outOf={answered}
          rows={counts.map((c) => ({ key: c.value, label: labelFor("connectivity", c.value), count: c.count, share: percent(c.count, answered) }))}
          color="bg-chart-2"
          emptyText="Nobody has answered this in these dates."
        />
      </div>

      <div className="flex flex-col gap-2">
        <SubHeading title="Places with no direct bus" hint={`Where the ${number(without)} commuters without a direct bus start or end their journey`} />
        {places.length === 0 ? (
          <p className={EMPTY}>Every commuter who answered has a direct bus.</p>
        ) : (
          <div className={LIST_BOX}>
            <div className="min-w-[640px]">
              <div className={`${NOBUS_GRID} ${HEAD}`}>
                <span>Place</span>
                <span title="Commuters without a direct bus who start or end here">Without a direct bus</span>
                <span className="text-right" title="There is no bus at all">No bus</span>
                <span className="text-right" title="They have to change buses">Change bus</span>
                <span />
              </div>
              <ul>
                {places.map((p) => (
                  <li key={p.value} className={`${NOBUS_GRID} ${ROW}`}>
                    <span className="min-w-0 break-words">
                      <span className="font-medium">{p.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {p.fromHere > 0 && `${number(p.fromHere)} start here`}
                        {p.fromHere > 0 && p.toHere > 0 && " · "}
                        {p.toHere > 0 && `${number(p.toHere)} end here`}
                      </span>
                    </span>
                    <CountBar count={p.count} of={without} widest={widestPlace} color="bg-chart-2" tip={`${number(p.count)} of ${number(without)} commuters without a direct bus start or end here`} />
                    <span className="text-right tabular-nums">{number(p.noBus)}</span>
                    <span className="text-right tabular-nums">{number(p.changeBus)}</span>
                    <Link to={`/requirements?${query({ stop: p.value, from: range.from, to: range.to })}`} title="Open the answers that start or end here" className={`justify-end ${LINK}`}>
                      Answers
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <SubHeading title="Journeys with no direct bus" hint="From and To, as commuters chose them" />
        {pairs.length === 0 ? (
          <p className={EMPTY}>No journey without a direct bus in these dates.</p>
        ) : (
          <div className={LIST_BOX}>
            <div className="min-w-[640px]">
              <div className={`${NOBUS_GRID} ${HEAD}`}>
                <span>From → To</span>
                <span title="Commuters on this journey without a direct bus">Without a direct bus</span>
                <span className="text-right">No bus</span>
                <span className="text-right">Change bus</span>
                <span />
              </div>
              <ul>
                {pairs.map((p) => {
                  const n = p.changeBus + p.noBus;
                  return (
                    <li key={`${p.originValue}|${p.destinationValue}`} className={`${NOBUS_GRID} ${ROW}`}>
                      <span className="min-w-0 break-words font-medium">{p.origin} → {p.destination}</span>
                      <CountBar count={n} of={without} widest={widestPair} color="bg-chart-2" tip={`${number(n)} of ${number(without)} commuters without a direct bus`} />
                      <span className="text-right tabular-nums">{number(p.noBus)}</span>
                      <span className="text-right tabular-nums">{number(p.changeBus)}</span>
                      <Link to={`/requirements?${query({ origin: p.originValue, destination: p.destinationValue, from: range.from, to: range.to })}`} title="Open the answers for this journey" className={`justify-end ${LINK}`}>
                        Answers
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ---------- 3. Routes perceived by citizens as requiring review ----------

const ReviewPart = ({ data }) => {
  const { range, reviewRoutes } = data;
  if (reviewRoutes.length === 0) return <p className={EMPTY}>No route has low ratings or many complaints in these dates.</p>;
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {reviewRoutes.map((route) => (
        <li key={route.route} className="flex flex-col gap-3 rounded-lg border border-input border-l-4 border-l-destructive p-4">
          <RouteName route={route} />
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase">Why</p>
            <ul className="mt-1 flex flex-col gap-0.5 text-sm">
              {route.lowRatings.map((r) => (
                <li key={r.rating}>
                  {RATING_NAMES[r.rating]}: <strong>{r.average} of 5</strong> <span className="text-muted-foreground">from {number(r.rated)} commuters</span>
                </li>
              ))}
              {route.issueReports > 0 && (
                <li>
                  <strong>{number(route.issueReports)}</strong> {route.issueReports === 1 ? "complaint" : "complaints"}
                  {route.topCategory && <span className="text-muted-foreground">, mostly {categoryLabel(route.topCategory)}</span>}
                </li>
              )}
            </ul>
          </div>
          {route.issuePlaces.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase">Where the complaints came from</p>
              <ul className="mt-1 flex flex-col gap-0.5 text-sm">
                {route.issuePlaces.map((p) => (
                  <li key={p.placeValue}>
                    <span className="font-medium">{p.name}</span>
                    {!p.mapped && <PlaceToCheck />}
                    <span className="text-muted-foreground">
                      {" "}
                      · {number(p.count)} {p.topCategory ? `(${categoryLabel(p.topCategory)})` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-auto flex flex-wrap justify-end gap-x-5 gap-y-1 border-t border-input/60 pt-2">
            <Link to={`/requirements?${query({ route: route.route, from: range.from, to: range.to })}`} className={LINK}>
              Commuters' answers <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {route.issueReports > 0 && (
              <Link to={`/issues?${query({ route: route.route, range: "custom", from: range.from, to: range.to })}`} className={LINK}>
                Complaints <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

// ---------- 4. Reason categories ----------

const REASON_GRID = "grid grid-cols-[minmax(9rem,13rem)_minmax(8rem,12rem)_minmax(0,1fr)_3.5rem] items-center gap-x-4";

// "Route 764 · Jharoda Kalan ⇄ Nehru Place (4)" and "At Dwarka Mor (3)"
const ReasonWhere = ({ row }) =>
  !row.topRoute && !row.topPlace ? (
    <span className="text-xs text-muted-foreground">No route or place given</span>
  ) : (
    <span className="flex min-w-0 flex-col text-xs leading-snug">
      {row.topRoute && (
        <span className="min-w-0 break-words" title={`${number(row.topRoute.count)} of these name route ${row.topRoute.route}`}>
          <span className="text-muted-foreground">Route </span>
          <RouteName route={row.topRoute} mapped />
          <span className="text-muted-foreground"> ({number(row.topRoute.count)})</span>
        </span>
      )}
      {row.topPlace && (
        <span className="min-w-0 break-words" title={`${number(row.topPlace.count)} of these name ${row.topPlace.name}`}>
          <span className="text-muted-foreground">At </span>
          <span className="font-medium">{row.topPlace.name}</span>
          <span className="text-muted-foreground"> ({number(row.topPlace.count)})</span>
        </span>
      )}
    </span>
  );

const ReasonList = ({ title, hint, rows, outOf, color, label, link, emptyText }) => {
  const widest = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="flex flex-col gap-2">
      <SubHeading title={title} hint={hint} />
      {rows.length === 0 ? (
        <p className={EMPTY}>{emptyText}</p>
      ) : (
        <div className={LIST_BOX}>
          <div className="min-w-[700px]">
            <div className={`${REASON_GRID} ${HEAD}`}>
              <span>Reason</span>
              <span>How many</span>
              <span title="The route and the place this reason comes up most">Mostly</span>
              <span />
            </div>
            <ul>
              {rows.map((r) => (
                <li key={r.key} className={`${REASON_GRID} ${ROW}`}>
                  <span className="font-medium">{label(r)}</span>
                  <CountBar count={r.count} of={outOf} widest={widest} color={color} tip={`${number(r.count)} of ${number(outOf)}`} />
                  <ReasonWhere row={r} />
                  {link(r) ? (
                    <Link to={link(r)} className={`justify-end ${LINK}`}>
                      Open
                    </Link>
                  ) : (
                    <span />
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

const ReasonsPart = ({ data }) => {
  const { issueCategories, improvements } = data.reasons;
  const complaints = issueCategories.reduce((sum, c) => sum + c.count, 0);
  const range = data.range;
  return (
    <div className="flex flex-col gap-5">
      <ReasonList
        title="What went wrong"
        hint={`From the ${number(complaints)} complaints commuters sent in these dates`}
        rows={issueCategories.map((c) => ({ ...c, key: c.category ?? "none" }))}
        outOf={complaints}
        color="bg-destructive/70"
        label={(r) => (r.category ? categoryLabel(r.category) : "Not given")}
        link={(r) => (r.category ? `/issues?${query({ category: r.category, range: "custom", from: range.from, to: range.to })}` : null)}
        emptyText="No complaint in these dates."
      />
      <ReasonList
        title="What commuters asked for"
        hint={`From ${number(data.total)} commuters; one commuter can ask for more than one thing. "At" is where they start.`}
        rows={improvements.map((c) => ({ ...c, key: c.value }))}
        outOf={data.total}
        color="bg-chart-1"
        label={(r) => labelFor("improvement", r.value)}
        link={(r) => `/requirements?${query({ improvement: r.value, from: range.from, to: range.to })}`}
        emptyText="Nobody has answered this in these dates."
      />
    </div>
  );
};

// ---------- 5. Unlisted locations and mapping queue ----------

const UNLISTED_GRID = "grid grid-cols-[minmax(0,1fr)_5rem_minmax(9rem,13rem)] items-center gap-x-3";
const ROUTE_WAIT_GRID = "grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-x-3";

// Where a typed place was given: "3 as From · 1 as To · 2 in complaints"
const givenAs = (p) =>
  [
    p.asOrigin && `${number(p.asOrigin)} as From`,
    p.asDestination && `${number(p.asDestination)} as To`,
    p.inIssues && `${number(p.inIssues)} in ${p.inIssues === 1 ? "a complaint" : "complaints"}`,
  ]
    .filter(Boolean)
    .join(" · ");

const UnlistedPart = ({ data }) => {
  const { unlisted } = data;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-chart-2/40 bg-chart-2/10 px-4 py-3">
        <p className="text-sm">
          <strong>Waiting in the Review queue now:</strong> {number(unlisted.waiting.places)} {unlisted.waiting.places === 1 ? "answer" : "answers"} with a place and{" "}
          {number(unlisted.waiting.routes)} with a route number that DTC's list does not have.
        </p>
        <div className="flex gap-2">
          <Link to="/review?category=stop" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
            Match places <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/review?category=route" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-card px-3 text-sm font-semibold hover:bg-muted">
            Match routes <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <SubHeading title={`Places typed by commuters (${number(unlisted.placeCount)})`} hint="Shown as the commuter typed them" />
          {unlisted.places.length === 0 ? (
            <p className={EMPTY}>Every place commuters gave is in DTC's list.</p>
          ) : (
            <div className={LIST_BOX}>
              <div className={`${UNLISTED_GRID} ${HEAD}`}>
                <span>Place</span>
                <span className="text-right" title="Answers with this place waiting to be matched">Waiting</span>
                <span>Given as</span>
              </div>
              <ul>
                {unlisted.places.map((p) => (
                  <li key={p.name} className={`${UNLISTED_GRID} ${ROW}`}>
                    <span className="min-w-0 break-words font-medium">{p.name}</span>
                    <span className="text-right font-semibold tabular-nums">{number(p.waiting)}</span>
                    <span className="text-xs text-muted-foreground">{givenAs(p)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <SubHeading title={`Route numbers typed (${number(unlisted.routeCount)})`} hint="Not in DTC's list of routes" />
          {unlisted.routes.length === 0 ? (
            <p className={EMPTY}>Every route number commuters gave is in DTC's list.</p>
          ) : (
            <div className={LIST_BOX}>
              <div className={`${ROUTE_WAIT_GRID} ${HEAD}`}>
                <span>Route number</span>
                <span className="text-right">Waiting</span>
              </div>
              <ul>
                {unlisted.routes.map((r) => (
                  <li key={r.route} className={`${ROUTE_WAIT_GRID} ${ROW}`}>
                    <strong>{r.route}</strong>
                    <span className="text-right font-semibold tabular-nums">{number(r.waiting)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ---------- The tab ----------

const RouteStopTab = ({ data, top, onTop, filters, onFilters }) => {
  const { routeSummary, connectivity, reasons, unlisted } = data;
  const answered = connectivity.counts.reduce((sum, c) => sum + c.count, 0);
  const without = connectivity.counts.filter((c) => c.value === "change_bus" || c.value === "no_bus").reduce((sum, c) => sum + c.count, 0);
  const complaints = reasons.issueCategories.reduce((sum, c) => sum + c.count, 0);
  const topReason = reasons.issueCategories.find((c) => c.category);
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <KpiCard
          icon={Route}
          tone="green"
          title="Routes chosen"
          value={number(routeSummary.distinctRoutes)}
          note={`by ${number(routeSummary.withRoute)} of ${number(data.total)} commuters · ${number(data.distinctPlaces)} places chosen`}
          tip="Different routes commuters named, and the places they chose as From or To"
          onOpen={() => scrollTo("rs-selections")}
        />
        <KpiCard
          icon={Bus}
          tone="orange"
          title="No direct bus"
          value={number(without)}
          note={`of ${number(answered)} commuters who answered`}
          tip="Commuters who have to change buses, or have no bus at all"
          onOpen={() => scrollTo("rs-connectivity")}
        />
        <KpiCard
          icon={Flag}
          tone="red"
          title="Routes to review"
          value={number(data.reviewRoutes.length)}
          note={`of ${number(routeSummary.distinctRoutes)} routes chosen`}
          tip="Routes with low ratings or many complaints. Commuters' feedback, not a finding about the route."
          onOpen={() => scrollTo("rs-review")}
        />
        <KpiCard
          icon={MessageSquareWarning}
          tone="blue"
          title="Complaints"
          value={number(complaints)}
          note={topReason ? `most: ${categoryLabel(topReason.category)} (${number(topReason.count)})` : "none in these dates"}
          tip="Complaints commuters sent in these dates, by reason"
          onOpen={() => scrollTo("rs-reasons")}
        />
        <KpiCard
          icon={MapPinned}
          tone="slate"
          title="Not in DTC's list"
          value={number(unlisted.placeCount + unlisted.routeCount)}
          note={`${number(unlisted.placeCount)} ${unlisted.placeCount === 1 ? "place" : "places"} · ${number(unlisted.routeCount)} ${unlisted.routeCount === 1 ? "route" : "routes"} waiting`}
          tip="Places and route numbers commuters typed that DTC's list does not have. They wait in the Review queue."
          onOpen={() => scrollTo("rs-unlisted")}
          footer={
            <Link to="/review" className="font-semibold text-chart-5 hover:underline">
              Open the Review queue →
            </Link>
          }
        />
      </div>

      <Section id="rs-selections" step={1} rfp="Route and stop selections" title="Which routes and stops commuters chose" hint="Open a route to see the exact stops commuters chose on it.">
        <RoutesList data={data} top={top} onTop={onTop} filters={filters} onFilters={onFilters} />
        <PlacesList data={data} filters={filters} onFilters={onFilters} />
      </Section>

      <Section id="rs-connectivity" step={2} rfp="Connectivity issues" title="Where commuters have no direct bus" hint="The places and journeys where commuters said they must change buses, or there is no bus.">
        <ConnectivityPart data={data} />
      </Section>

      <Section
        id="rs-review"
        step={3}
        rfp="Routes perceived by citizens as requiring review"
        title="Routes commuters want reviewed"
        hint={`A rating of ${data.reviewRule.rating} of 5 or less from at least ${data.reviewRule.minimum} commuters, or ${data.reviewRule.minimum} or more complaints. Commuters' feedback, not a finding.`}
      >
        <ReviewPart data={data} />
      </Section>

      <Section id="rs-reasons" step={4} rfp="Reason categories" title="Why commuters complained, and what they asked for" hint="Each reason with the route and the place it comes up most.">
        <ReasonsPart data={data} />
      </Section>

      <Section id="rs-unlisted" step={5} rfp="Unlisted locations and mapping queue" title="Places and routes not in DTC's list" hint="Typed by commuters and waiting in the Review queue to be matched. This is the queue now, not only these dates.">
        <UnlistedPart data={data} />
      </Section>
    </div>
  );
};

export default RouteStopTab;
