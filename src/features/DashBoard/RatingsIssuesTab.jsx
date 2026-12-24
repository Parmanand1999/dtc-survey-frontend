import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert, MessageSquareWarning, Star, Timer } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StarRating, ratingTone } from "@/components/common/StarRating";
import { ISSUE_STATUS, categoryLabel, formatHours } from "@/features/Issues/issueLabels";
import { formatIst } from "@/utils/formatDate";
import { getDashboardHandledIssuesApi } from "@/Services/dashboardService";
import { ListEnd, LoadingRows, usePages } from "./pagedList";
import { Empty, KpiCard, LINK, MiniBar, Panel, Row, dates, number, exact } from "./glanceUi";

// Ratings and issues tab (RFP 7): ratings by category where collected; issue/complaint categories; status and handling time
// where applicable. Four panels, one per point, with only the numbers: where complaints happened (place and route) is on
// the Route and stop tab. Every row leads to the records: the commuters' answers or the complaints.

const RATING_NAMES = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew behaviour", safety: "Safety" };
const reason = (value) => (value ? categoryLabel(value) : "No reason given");
const query = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
const commuters = (n) => (n === 1 ? "1 commuter" : `${number(n)} commuters`);
const complaints = (n) => (n === 1 ? "1 complaint" : `${number(n)} complaints`);
const ratedText = (r) => (r.rated ? `${number(r.rated)} rated · ${number(r.notRated)} skipped` : "Not collected in these dates");

// "★★★★☆ 4.2" in the colour of the rating
const Score = ({ value }) => (
  <span className="flex items-center justify-end gap-1.5">
    <StarRating value={value} size={12} />
    <span className={`w-9 rounded px-1 text-center text-sm font-bold tabular-nums ${ratingTone(value).bg} ${ratingTone(value).text}`}>{value ?? "—"}</span>
  </span>
);

// Where the records are: the Requirements page (commuters' answers, it filters by a rating) and the Issues page
// (complaints), for the same dates
const linksFor = (range) => ({
  answers: (params) => `/requirements?${query({ ...params, from: range.from, to: range.to })}`,
  complaints: (params) => `/issues?${query({ ...params, range: "custom", from: range.from, to: range.to })}`,
  complaint: (issueId) => `/issues/${issueId}`,
});

const RatingsIssuesTab = ({ data }) => {
  const navigate = useNavigate();
  const [sheet, setSheet] = useState({ kind: null, open: false });
  const open = (kind) => () => setSheet({ kind, open: true });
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
    "\nClick to see how many gave each star.";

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
          note={topReason ? `Top reason: ${reason(topReason.value)}` : "None"}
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
          tip={oldest ? `Received ${formatIst(oldest.createdAt)} and still open. Among the complaints of these dates.` : "No complaint of these dates is open."}
          onOpen={go(oldest ? links.complaint(oldest.issueId) : links.complaints({ tab: "open" }))}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Service ratings" tip={`${when} · 1 to 5 from commuters; a skipped rating is not counted`} onAll={open("ratings")}>
          {ratings.map((r) => (
            <Row key={r.category} title={RATING_NAMES[r.category]} sub={ratedText(r)} right={<Score value={r.average} />} tip={ratingTip(r)} onClick={open("ratings")} />
          ))}
        </Panel>

        <Panel title="Complaints by reason" tip={`${when}: ${exact(total)} complaints. Where they happened is on the Route and stop tab.`} onAll={open("reasons")} allCount={issues.byCategory.length}>
          {issues.byCategory.length === 0 && <Empty text="No complaint in these dates." />}
          {issues.byCategory.slice(0, 5).map((c) => (
            <Row
              key={c.value ?? "none"}
              title={reason(c.value)}
              right={<MiniBar count={c.count} of={total} widest={widest(issues.byCategory)} color="bg-destructive/70" />}
              tip={`${when} · ${reason(c.value)}: ${exact(c.count)} of ${exact(total)} complaints\nClick to open them.`}
              onClick={c.value ? go(links.complaints({ category: c.value })) : open("reasons")}
            />
          ))}
        </Panel>

        <Panel title="Status" tip={`${when}: where the complaints are now. Click one to open them.`} onAll={go(links.complaints({}))}>
          {issues.byStatus.map((s) => (
            <Row
              key={s.status}
              title={ISSUE_STATUS[s.status]?.label ?? s.status}
              right={<MiniBar count={s.count} of={total} widest={widest(issues.byStatus)} color="bg-chart-2" />}
              tip={`${when} · ${ISSUE_STATUS[s.status]?.label}: ${exact(s.count)} of ${exact(total)} complaints\nClick to open them.`}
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
              sub={h.issueId}
              right={<span className="block text-right text-sm font-semibold tabular-nums">{formatHours(h.hours)}</span>}
              tip={`${h.issueId} · ${reason(h.category)} · handled in ${formatHours(h.hours)}\nClick to open it.`}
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

// Each category with how many gave each star, 5 to 1. A star row opens those commuters on the Requirements page.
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
          <span className="text-xs text-muted-foreground">{ratedText(r)}</span>
          {r.rated > 0 &&
            [...r.distribution].reverse().map((d) => (
              <span key={d.rating} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 text-xs">
                <span className="text-muted-foreground">{d.rating}★</span>
                <span className="h-1.5 rounded-full bg-muted">
                  <span className={`block h-1.5 rounded-full ${ratingTone(d.rating).bar}`} style={{ width: `${(d.count / peak) * 100}%` }} />
                </span>
                {d.count > 0 ? (
                  <Go to={links.answers({ [r.category]: String(d.rating) })}>See {commuters(d.count)}</Go>
                ) : (
                  <span className="text-muted-foreground">None</span>
                )}
              </span>
            ))}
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
          {c.value && (
            <span className="flex justify-end">
              <Go to={links.complaints({ category: c.value })}>{c.count === 1 ? "See this complaint" : `See these ${complaints(c.count)}`}</Go>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
};

// Every handled complaint of the dates, slowest first, 20 at a time with "Show more"; the Issues page has them by status
const HandledList = ({ issues, range, links }) => {
  const { handling } = issues;
  const list = usePages(getDashboardHandledIssuesApi, { from: range.from, to: range.to });
  if (handling.handledCount === 0) return <p className={NONE}>No complaint is actioned or closed yet.</p>;
  const status = (name) => issues.byStatus.find((s) => s.status === name)?.count ?? 0;
  return (
    <div className="flex flex-col gap-2">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>{number(handling.handledCount)} handled, slowest first</span>
        <span className="flex flex-wrap items-center gap-x-3">
          On the Issues page:
          <Go to={links.complaints({ tab: "actioned" })}>Actioned {number(status("actioned"))}</Go>
          <Go to={links.complaints({ tab: "closed" })}>Closed {number(status("closed"))}</Go>
        </span>
      </p>
      {list.loading && list.rows.length === 0 ? (
        <LoadingRows />
      ) : (
        <ul className={LIST}>
          {list.rows.map((h) => (
            <li key={h.issueId} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{reason(h.category)}</span>
                <span className="block text-xs text-muted-foreground">Handled in {formatHours(h.hours)}</span>
              </span>
              <Go to={links.complaint(h.issueId)}>{h.issueId}</Go>
            </li>
          ))}
        </ul>
      )}
      <ListEnd list={list} />
    </div>
  );
};

const AllSheet = ({ sheet, data, links, onClose }) => (
  <Sheet open={sheet.open} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
      {sheet.kind && (
        <>
          <SheetHeader className="border-b border-input/60 pr-12">
            <SheetTitle className="text-base font-semibold">{TITLES[sheet.kind]}</SheetTitle>
            <SheetDescription>{dates(data.range)}</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4">
            {sheet.kind === "ratings" && <RatingsList ratings={data.ratings} links={links} />}
            {sheet.kind === "reasons" && <ReasonsList issues={data.issues} links={links} />}
            {sheet.kind === "handling" && <HandledList issues={data.issues} range={data.range} links={links} />}
          </div>
        </>
      )}
    </SheetContent>
  </Sheet>
);

export default RatingsIssuesTab;
