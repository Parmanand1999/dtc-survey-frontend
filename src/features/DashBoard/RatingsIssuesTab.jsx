import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert, MessageSquareWarning, Star, Timer } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StarRating, ratingTone } from "@/components/common/StarRating";
import { ISSUE_STATUS, categoryLabel, formatHours } from "@/features/Issues/issueLabels";
import { formatIst } from "@/utils/formatDate";
import { getDashboardRatingAnswersApi } from "@/Services/dashboardService";
import { Empty, KpiCard, LINK, MiniBar, Panel, Row, dates, ends, number, routeText, exact } from "./glanceUi";

// Ratings and issues tab (RFP 7): ratings by category where collected; issue/complaint categories; status and handling time
// where applicable. Four panels, one per point. Each figure says WHERE (the route rated lowest, the place and route a
// complaint comes up most), and every row leads to the records: the commuters' answers or the complaints.

const RATING_NAMES = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew behaviour", safety: "Safety" };
const reason = (value) => (value ? categoryLabel(value) : "No reason given");
const query = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();

// "At Dwarka Mor · Route 534 · Kashmere Gate ⇄ Mehrauli": the place first, so a cut line still says where
const whereText = (g) => [g.topPlace && `At ${g.topPlace.name}`, g.topRoute && `Route ${routeText(g.topRoute)}`].filter(Boolean).join(" · ") || "No place or route given";
// The place and the route that come up most for one reason, with how many complaints: one per line
const complaints = (n) => (n === 1 ? "1 complaint" : `${exact(n)} complaints`);
const whereTip = (g) =>
  [g.topPlace && `Top place: ${g.topPlace.name} · ${complaints(g.topPlace.count)}`, g.topRoute && `Top route: ${routeText(g.topRoute)} · ${complaints(g.topRoute.count)}`].filter(Boolean).join("\n");
// Short, so it is never cut: "23 rated · Lowest: Route 764 (1.9)". The route's ends are in the tooltip.
const lowestText = (r) => {
  if (!r.rated) return "Not collected in these dates";
  const [low] = r.lowestRoutes;
  return `${number(r.rated)} rated · ${low ? `Lowest: Route ${low.route} (${low.average})` : "No route rated by 5 yet"}`;
};
const handledWhere = (h) => [h.place && `At ${h.place.name}`, h.route && `Route ${routeText(h.route)}`].filter(Boolean).join(" · ") || "No place or route given";

// "★★★★☆ 4.2" in the colour of the rating
const Score = ({ value }) => (
  <span className="flex items-center justify-end gap-1.5">
    <StarRating value={value} size={12} />
    <span className={`w-9 rounded px-1 text-center text-sm font-bold tabular-nums ${ratingTone(value).bg} ${ratingTone(value).text}`}>{value ?? "—"}</span>
  </span>
);

// Where the records are: the Requirements page (commuters' answers) and the Issues page (complaints), for the same dates
const linksFor = (range) => ({
  answers: (params) => `/requirements?${query({ ...params, from: range.from, to: range.to })}`,
  complaints: (params) => `/issues?${query({ ...params, range: "custom", from: range.from, to: range.to })}`,
  complaint: (issueId) => `/issues/${issueId}`,
});

const RatingsIssuesTab = ({ data }) => {
  const navigate = useNavigate();
  const [sheet, setSheet] = useState({ kind: null, open: false });
  const open = (kind) => () => setSheet({ kind, open: true });
  // "rating:punctuality" opens the answers behind one rating (see RatingAnswers)
  const openRating = (category) => () => setSheet({ kind: `rating:${category}`, open: true });
  const { ratings, issues, range } = data;
  const when = dates(range);
  const total = issues.total;
  const links = linksFor(range);
  const go = (to) => () => navigate(to);

  const lowest = ratings.filter((r) => r.average !== null).reduce((low, r) => (!low || r.average < low.average ? r : low), null);
  const topReason = issues.byCategory.find((c) => c.value);
  const { handling, oldestOpen: oldest } = issues;
  const widest = (rows) => Math.max(1, ...rows.map((r) => r.count));
  const ratingTip = (r) =>
    `${when} · ${RATING_NAMES[r.category]}: ${r.average ?? "not rated"} of 5 from ${exact(r.rated)} commuters (${exact(r.notRated)} skipped)\n` +
    [...r.distribution].reverse().map((d) => `${d.rating}★ ${exact(d.count)}`).join(" · ") +
    (r.lowestRoutes.length ? `\nLowest: route ${routeText(r.lowestRoutes[0])}, ${r.lowestRoutes[0].average} from ${exact(r.lowestRoutes[0].rated)}` : "") +
    "\nClick to see each answer, lowest first.";

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <KpiCard
          icon={Star}
          tone="red"
          title="Lowest rating"
          value={lowest ? `${lowest.average} of 5` : "—"}
          note={lowest ? `${RATING_NAMES[lowest.category]} · ${number(lowest.rated)} rated` : "Not collected"}
          tip={lowest ? ratingTip(lowest) : when}
          onOpen={open("ratings")}
        />
        <KpiCard
          icon={MessageSquareWarning}
          tone="blue"
          title="Complaints"
          value={total}
          note={topReason ? `Most: ${reason(topReason.value)}` : "None"}
          tip={`${when}: complaints commuters sent. Click to open them.`}
          onOpen={go(links.complaints({}))}
        />
        <KpiCard
          icon={CircleAlert}
          tone="orange"
          title="Still open"
          value={issues.open}
          note={`of ${number(total)} complaints`}
          tip="New and under review. Click to open them."
          onOpen={go(links.complaints({ tab: "open" }))}
        />
        <KpiCard
          icon={Timer}
          tone="green"
          title="Oldest open complaint"
          value={oldest ? formatHours(oldest.hours) : "None"}
          note={oldest ? "Click to open it" : "Nothing is waiting"}
          tip={oldest ? `Received ${formatIst(oldest.createdAt)} and still open. Counted from any date.` : "No complaint is open."}
          onOpen={go(oldest ? links.complaint(oldest.issueId) : links.complaints({ tab: "open" }))}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Service ratings" tip={`${when} · 1 to 5 from commuters; a skipped rating is not counted`} onAll={open("ratings")}>
          {ratings.map((r) => (
            <Row
              key={r.category}
              title={RATING_NAMES[r.category]}
              sub={lowestText(r)}
              right={<Score value={r.average} />}
              tip={ratingTip(r)}
              onClick={openRating(r.category)}
            />
          ))}
        </Panel>

        <Panel title="Complaints by reason" tip={`${when}: ${exact(total)} complaints, with the place and route each reason comes up most`} onAll={open("reasons")} allCount={issues.byCategory.length}>
          {issues.byCategory.length === 0 && <Empty text="No complaint in these dates." />}
          {issues.byCategory.slice(0, 5).map((c) => (
            <Row
              key={c.value ?? "none"}
              title={reason(c.value)}
              sub={whereText(c)}
              right={<MiniBar count={c.count} of={total} widest={widest(issues.byCategory)} color="bg-destructive/70" />}
              tip={`${when} · ${reason(c.value)}: ${exact(c.count)} of ${exact(total)}\n${whereTip(c)}\nClick to open these complaints.`}
              onClick={c.value ? go(links.complaints({ category: c.value })) : open("reasons")}
            />
          ))}
        </Panel>

        <Panel title="Status" tip={`${when}: where the complaints are now. Click one to open them.`} onAll={go(links.complaints({}))}>
          {issues.byStatus.map((s) => (
            <Row
              key={s.status}
              title={ISSUE_STATUS[s.status]?.label ?? s.status}
              sub={s.count ? whereText(s) : "None"}
              right={<MiniBar count={s.count} of={total} widest={widest(issues.byStatus)} color="bg-chart-2" />}
              tip={`${when} · ${ISSUE_STATUS[s.status]?.label}: ${exact(s.count)} of ${exact(total)}${s.count ? `\n${whereTip(s)}` : ""}`}
              onClick={go(links.complaints({ tab: s.status }))}
            />
          ))}
        </Panel>

        <Panel
          title="Handling time"
          tip={`${when}: from receiving a complaint until it was actioned or closed. ${exact(handling.handledCount)} handled. Slowest first; click one to open it.`}
          onAll={open("handling")}
          allCount={handling.handledCount}
        >
          {handling.slowest.length === 0 && <Empty text="No complaint is actioned or closed yet." />}
          {handling.slowest.slice(0, 5).map((h) => (
            <Row
              key={h.issueId}
              title={reason(h.category)}
              sub={handledWhere(h)}
              right={<span className="block text-right text-sm font-semibold tabular-nums">{formatHours(h.hours)}</span>}
              tip={`${h.issueId} · ${reason(h.category)} · handled in ${formatHours(h.hours)}\n${handledWhere(h)}\nClick to open it.`}
              onClick={go(links.complaint(h.issueId))}
            />
          ))}
        </Panel>
      </div>

      <AllSheet sheet={sheet} data={data} links={links} onClose={() => setSheet((s) => ({ ...s, open: false }))} />
    </div>
  );
};

// ---------- "View all": the full list, every row with a way to the records ----------

const TITLES = { ratings: "Service ratings", reasons: "Complaints by reason", handling: "Handling time" };
const LIST = "divide-y divide-input/60 rounded-lg border border-input";
const NONE = "py-8 text-center text-sm text-muted-foreground";

const Go = ({ to, children }) => (
  <Link to={to} className={LINK}>
    {children} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
  </Link>
);

const RatingsList = ({ ratings, links }) => (
  <ul className={LIST}>
    {ratings.map((r) => {
      const peak = Math.max(1, ...r.distribution.map((d) => d.count));
      return (
        <li key={r.category} className="flex flex-col gap-1.5 px-3 py-2.5">
          <span className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">{RATING_NAMES[r.category]}</span>
            <Score value={r.average} />
          </span>
          <span className="text-xs text-muted-foreground">{r.rated ? `${number(r.rated)} rated · ${number(r.notRated)} skipped` : "Not collected in these dates"}</span>
          {r.rated > 0 && (
            <span className="flex gap-3">
              {[...r.distribution].reverse().map((d) => (
                <span key={d.rating} className="flex flex-1 items-center gap-1 text-xs" title={`${d.rating} of 5: ${exact(d.count)}`}>
                  <span className="w-4 text-muted-foreground">{d.rating}★</span>
                  <span className="h-1.5 flex-1 rounded-full bg-muted">
                    <span className={`block h-1.5 rounded-full ${ratingTone(d.rating).bar}`} style={{ width: `${(d.count / peak) * 100}%` }} />
                  </span>
                  <span className="min-w-5 text-right tabular-nums">{number(d.count)}</span>
                </span>
              ))}
            </span>
          )}
          {r.rated > 0 && (
            <span className="mt-1 flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {r.lowestRoutes.length ? "By route, lowest first" : "No route rated by 5 commuters yet"}
              </span>
              {r.lowestRoutes.map((low) => (
                <span key={low.route} className="flex items-center gap-2 text-xs" title={`Route ${routeText(low)}: ${low.average} of 5 from ${exact(low.rated)} commuters`}>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">Route {low.route}</span>
                    {low.from && <span className="text-muted-foreground"> · {ends(low)}</span>}
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{number(low.rated)} rated</span>
                  <span className={`w-8 shrink-0 rounded px-1 text-center font-bold tabular-nums ${ratingTone(low.average).bg} ${ratingTone(low.average).text}`}>{low.average}</span>
                  <span className="shrink-0" title={`All ${exact(low.answers)} answers on route ${low.route} in these dates, rated or not. Open one to see its stars.`}>
                    <Go to={links.answers({ route: low.route })}>{low.answers === 1 ? "1 answer" : `${number(low.answers)} answers`}</Go>
                  </span>
                </span>
              ))}
            </span>
          )}
        </li>
      );
    })}
  </ul>
);

const ReasonsList = ({ issues, links }) => {
  const widest = Math.max(1, ...issues.byCategory.map((c) => c.count));
  if (issues.byCategory.length === 0) return <p className={NONE}>No complaint in these dates.</p>;
  return (
    <ul className={LIST}>
      {issues.byCategory.map((c) => (
        <li key={c.value ?? "none"} className="flex flex-col gap-1 px-3 py-2">
          <span className="grid grid-cols-[minmax(0,1fr)_10rem] items-center gap-3">
            <span className="text-sm font-medium">{reason(c.value)}</span>
            <MiniBar count={c.count} of={issues.total} widest={widest} color="bg-destructive/70" />
          </span>
          <span className="text-xs whitespace-pre-line text-muted-foreground">{whereTip(c) || "No place or route given"}</span>
          {c.value && (
            <span className="flex flex-wrap justify-end gap-x-4 gap-y-1">
              {c.topPlace && <Go to={links.complaints({ category: c.value, search: c.topPlace.name })}>See complaints at {c.topPlace.name}</Go>}
              {c.topRoute && <Go to={links.complaints({ category: c.value, route: c.topRoute.route })}>See complaints on route {c.topRoute.route}</Go>}
              <Go to={links.complaints({ category: c.value })}>{c.count === 1 ? "See this complaint" : `See all ${number(c.count)} complaints`}</Go>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
};

const HandledList = ({ handling, links }) => {
  if (handling.slowest.length === 0) return <p className={NONE}>No complaint is actioned or closed yet.</p>;
  return (
    <>
      <p className="mb-2 text-xs text-muted-foreground">
        {number(handling.handledCount)} handled
        {handling.slowest.length < handling.handledCount && `, slowest ${number(handling.slowest.length)} shown`}
      </p>
      <ul className={LIST}>
        {handling.slowest.map((h) => (
          <li key={h.issueId} className="flex flex-col gap-1 px-3 py-2">
            <span className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{reason(h.category)}</span>
              <span className="text-sm font-semibold tabular-nums">{formatHours(h.hours)}</span>
            </span>
            <span className="flex items-center justify-between gap-3">
              <span className="min-w-0 text-xs text-muted-foreground">{handledWhere(h)}</span>
              <Go to={links.complaint(h.issueId)}>{h.issueId}</Go>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
};

// "Click a rating": every commuter answer that gave it, lowest first, 20 at a time. Each row has the journey, the route
// with its two ends, the stars, and a link to the requirement. Skipped ratings are not listed.
const ANSWERS_PAGE = 20;
const routeOf = (r) => routeText({ route: r.number, ...r });

const RatingAnswers = ({ category, range }) => {
  const [state, setState] = useState({ items: [], total: 0, page: 0, loading: true, failed: false });

  useEffect(() => {
    let ignore = false;
    setState({ items: [], total: 0, page: 0, loading: true, failed: false });
    getDashboardRatingAnswersApi({ category, from: range.from, to: range.to, page: 1, limit: ANSWERS_PAGE })
      .then((res) => !ignore && setState({ items: res.data.data.items, total: res.data.data.total, page: 1, loading: false, failed: false }))
      .catch(() => !ignore && setState((s) => ({ ...s, loading: false, failed: true })));
    return () => {
      ignore = true;
    };
  }, [category, range.from, range.to]);

  const showMore = () => {
    const next = state.page + 1;
    setState((s) => ({ ...s, loading: true, failed: false }));
    getDashboardRatingAnswersApi({ category, from: range.from, to: range.to, page: next, limit: ANSWERS_PAGE })
      .then((res) => setState((s) => ({ ...s, items: [...s.items, ...res.data.data.items], page: next, loading: false })))
      .catch(() => setState((s) => ({ ...s, loading: false, failed: true })));
  };

  if (state.loading && state.page === 0) return <p className={NONE}>Loading…</p>;
  if (state.failed && state.page === 0) return <p className={NONE}>Could not load these answers. Close and open again.</p>;
  if (state.total === 0) return <p className={NONE}>No commuter gave a {RATING_NAMES[category]} rating in these dates.</p>;

  return (
    <>
      <p className="mb-2 text-xs text-muted-foreground">
        {number(state.total)} rated · skipped ones are not listed · showing {number(state.items.length)}
      </p>
      <ul className={LIST}>
        {state.items.map((a) => (
          <li key={a.requirementId} className="flex flex-col gap-1 px-3 py-2">
            <span className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-sm font-medium">
                {a.origin ?? "Not given"} → {a.destination ?? "Not given"}
              </span>
              <Score value={a.rating} />
            </span>
            <span className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-xs text-muted-foreground" title={a.route ? `Route ${routeOf(a.route)}` : undefined}>
                {a.route ? `Route ${routeOf(a.route)}` : "No route given"} · {formatIst(a.at)}
              </span>
              <Go to={`/requirements/${a.requirementId}`}>Open</Go>
            </span>
          </li>
        ))}
      </ul>
      {state.items.length < state.total && (
        <button
          type="button"
          onClick={showMore}
          disabled={state.loading}
          className="mt-3 w-full rounded-lg border border-input py-2 text-sm font-medium hover:bg-muted disabled:opacity-60"
        >
          {state.loading ? "Loading…" : `Show more (${number(state.total - state.items.length)} left)`}
        </button>
      )}
    </>
  );
};

const AllSheet = ({ sheet, data, links, onClose }) => (
  <Sheet open={sheet.open} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
      {sheet.kind && (
        <>
          <SheetHeader className="border-b border-input/60 pr-12">
            <SheetTitle className="text-base font-semibold">
              {sheet.kind.startsWith("rating:") ? `${RATING_NAMES[sheet.kind.slice(7)]}: lowest first` : TITLES[sheet.kind]}
            </SheetTitle>
            <SheetDescription>{dates(data.range)}</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4">
            {sheet.kind === "ratings" && <RatingsList ratings={data.ratings} links={links} />}
            {sheet.kind.startsWith("rating:") && <RatingAnswers category={sheet.kind.slice(7)} range={data.range} />}
            {sheet.kind === "reasons" && <ReasonsList issues={data.issues} links={links} />}
            {sheet.kind === "handling" && <HandledList handling={data.issues.handling} links={links} />}
          </div>
        </>
      )}
    </SheetContent>
  </Sheet>
);

export default RatingsIssuesTab;
