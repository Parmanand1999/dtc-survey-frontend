import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Archive, CircleCheck, Inbox, ListChecks, Timer, X } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import { getIssueColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { DateField, FilterSelect } from "@/components/common/ListFilters";
import { Input } from "@/components/ui/input";
import { exportIssuesApi, getIssueFilterOptionsApi, getIssueFilterValuesApi, getIssueSummaryApi, listIssuesApi } from "@/Services/issueService";
import InfiniteFilterSelect from "@/components/common/InfiniteFilterSelect";
import ExportMenu from "@/components/common/ExportMenu";
import { FILE_FORMATS, downloadErrorMessage, saveFile } from "@/utils/downloadFile";
import useAuth from "@/hooks/useAuth";
import { PERMISSIONS } from "@/constants/permissions";
import useDebounce from "@/hooks/useDebounceHook";
import { getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { categoryLabel, formatHours } from "./issueLabels";
import IssueSummary, { ISSUE_GROUPS } from "./IssueSummary";
import { allChoices, loadAnswerOptions } from "@/features/Requirements/answerOptions";
import { exactCount, formatCount, isShortened } from "@/utils/formatNumber";

// One page for the Route box (search + infinite scroll). Issues with no route are the box's "Not known" choice.
const routePage = async ({ search, page }) => {
  const res = await getIssueFilterValuesApi({ field: "route", search: search || undefined, page, limit: 20 });
  return { items: res.data.data, hasNextPage: res.data.meta.hasNextPage };
};

// The same sizes the table's "Rows per page" box offers
const PAGE_SIZES = [5, 10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;

// note: one line under the tabs that says what the open tab lists
const TABS = [
  { id: "all", label: "All", note: "Every issue report, whatever its status." },
  { id: "open", label: "Open", note: "New and under review: issues still waiting for action (the dashboard's open issues)." },
  { id: "new", label: "New", note: "Received on WhatsApp, nobody has looked at them yet." },
  { id: "under_review", label: "Under review", note: "An officer is looking into them." },
  { id: "actioned", label: "Actioned", note: "Action was taken. The handling time stops here." },
  { id: "closed", label: "Closed", note: "Finished. The handling time stays as it was when they were actioned." },
];

const REVIEW_OPTIONS = [
  { value: "true", label: "Needs review" },
  { value: "false", label: "Matched" },
];

// The "Dates" choice. The list and the numbers above it use the same days. Without a choice: the last 30 days.
const RANGES = [
  { value: "30d", label: "Last 30 days" },
  { value: "7d", label: "Last 7 days" },
  { value: "today", label: "Today" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom range" },
];
const DEFAULT_RANGE = "30d";
const EARLIEST_DAY = "2020-01-01"; // before any issue, so "all time" asks the summary for everything

// "25 Nov – 24 Dec 2026": the days the numbers and the list are for
const dayText = (at, withYear) => new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(withYear && { year: "numeric" }), timeZone: "Asia/Kolkata" });

// Today (or some days back) in Indian time, as YYYY-MM-DD, whatever zone the browser is in
const istDay = (daysBack = 0) => new Date(Date.now() + 5.5 * 3600000 - daysBack * 86400000).toISOString().slice(0, 10);

// The first and last day of a range; an empty one means no limit on that side
const rangeDays = (range, from, to) => {
  if (range === "7d") return { from: istDay(6), to: istDay(0) };
  if (range === "today") return { from: istDay(0), to: istDay(0) };
  if (range === "all") return { from: "", to: "" };
  if (range === "custom") return { from, to };
  return { from: istDay(29), to: istDay(0) };
};

// One number of the strip above the list: a small icon in the tone of its meaning, the label and the value.
const TONES = {
  all: "bg-primary text-primary-foreground",
  open: "bg-orange-50 text-orange-600",
  actioned: "bg-teal-50 text-teal-600",
  closed: "bg-slate-100 text-slate-600",
  time: "bg-sky-50 text-sky-600",
};
// A card with onClick opens its tab; the card of the tab on show is marked.
const SummaryCard = ({ icon: Icon, tone, label, value, onClick, active, hint }) => {
  const Tag = onClick ? "button" : "div";
  const clickable = onClick ? { type: "button", onClick, "aria-pressed": active, title: hint ?? `Show ${label.toLowerCase()}` } : {};
  return (
    <Tag
      {...clickable}
      className={`flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left shadow-xs ${onClick ? "cursor-pointer transition-colors hover:border-primary/40" : ""} ${
        active ? "border-primary/60 ring-1 ring-primary/30" : "border-slate-200/80"
      }`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}>
        <Icon size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="truncate text-xs font-semibold text-muted-foreground">{label}</div>
        <div className="text-xl font-bold leading-tight tabular-nums" title={typeof value === "number" && isShortened(value) ? exactCount(value) : undefined}>
          {typeof value === "number" ? formatCount(value) : value}
        </div>
      </div>
    </Tag>
  );
};

// "Issues" menu page (RFP 6.6, 7): bus and route complaints citizens sent through WhatsApp, with the counts,
// the status and the handling time. Every choice (tab, search, filters, page) lives in the address bar,
// so the browser's back button from an issue returns to exactly the same list.
const IssuesPage = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const canExport = can(PERMISSIONS.EXPORT_CREATE);
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState({ key: null, rows: [], total: 0, tabCounts: null, summary: null });
  const [summary, setSummary] = useState({ key: null, data: null });
  const [options, setOptions] = useState({ categories: [], routes: [], withoutRoute: 0 });
  const [questions, setQuestions] = useState([]);
  useEffect(() => {
    loadAnswerOptions().then(setQuestions);
  }, []);

  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "all";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = PAGE_SIZES.includes(Number(params.get("limit"))) ? Number(params.get("limit")) : DEFAULT_PAGE_SIZE;
  const category = params.get("category") ?? "";
  const route = params.get("route") ?? "";
  // Where it happened, exactly (a dashboard link sends it): the stop ID or the typed place, and the name to show
  const place = params.get("place") ?? "";
  const placeName = params.get("placeName") ?? "";
  const needsReview = params.get("needsReview") ?? "";
  const groupBy = ISSUE_GROUPS.some((g) => g.key === params.get("groupBy")) ? params.get("groupBy") : "";
  const range = RANGES.some((r) => r.value === params.get("range")) ? params.get("range") : DEFAULT_RANGE;
  const { from, to } = rangeDays(range, params.get("from") ?? "", params.get("to") ?? "");

  // The box shows what the officer types at once; the list (and the address bar) follow after a short pause.
  const [searchText, setSearchText] = useState(params.get("search") ?? "");
  const debouncedSearch = useDebounce(searchText.trim(), 400);

  // Change some of the choices. Anything but the page itself sends the list back to page 1.
  const update = (changes, { keepPage = false } = {}) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        if (!keepPage) next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    if (debouncedSearch !== (params.get("search") ?? "")) update({ search: debouncedSearch });
    // update() only reads the address bar; the search text is the one thing that should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const search = params.get("search") ?? "";

  // The categories and routes the filters can offer, from what the issues really contain
  useEffect(() => {
    let ignore = false;
    getIssueFilterOptionsApi()
      .then((res) => !ignore && setOptions(res.data.data))
      .catch(() => {}); // the filters simply stay empty; the list still works
    return () => {
      ignore = true;
    };
  }, []);

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({
    page,
    limit: pageSize,
    tab,
    search: search || undefined,
    category: category || undefined,
    route: route || undefined,
    place: place || undefined,
    needsReview: needsReview || undefined,
    from: from || undefined,
    to: to || undefined,
    groupBy: groupBy || undefined,
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    listIssuesApi(JSON.parse(requestKey))
      .then((res) => {
        if (!ignore)
          setResult({ key: requestKey, rows: res.data.data.issues, total: res.data.meta.total, tabCounts: res.data.data.tabCounts ?? null, summary: res.data.data.summary ?? null });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the issues."));
        setResult({ key: requestKey, rows: [], total: 0, tabCounts: null, summary: null });
      });

    return () => {
      ignore = true;
    };
  }, [requestKey]);

  // The numbers above the list follow the chosen days only (not the tab or the other filters)
  const summaryKey = JSON.stringify({ from: from || EARLIEST_DAY, to: to || undefined });
  useEffect(() => {
    let ignore = false;
    getIssueSummaryApi(JSON.parse(summaryKey))
      .then((res) => !ignore && setSummary({ key: summaryKey, data: res.data.data }))
      .catch(() => !ignore && setSummary({ key: summaryKey, data: null }));
    return () => {
      ignore = true;
    };
  }, [summaryKey]);

  // Downloads every issue that matches the tab, search and filters now on screen (not just this page).
  // The server writes the export to the audit log before it sends the file.
  const onExport = async (format) => {
    setExporting(true);
    try {
      const { page: _page, limit: _limit, groupBy: _groupBy, ...filters } = JSON.parse(requestKey);
      const res = await exportIssuesApi(filters, format);
      saveFile(res.data, `issues-${istDay(0)}.${format}`);
      toast.success(`${FILE_FORMATS[format].label} downloaded. It is recorded in the audit log. Mobile numbers stay hidden.`);
    } catch (error) {
      if (error.response) toast.error(await downloadErrorMessage(error, "Could not export the issues."));
    } finally {
      setExporting(false);
    }
  };

  const listLink = params.toString() ? `?${params.toString()}` : "";
  const columns = useMemo(() => getIssueColumns({ search: listLink }), [listLink]);

  const setPagination = (change) => {
    const next = typeof change === "function" ? change({ pageIndex: page, pageSize }) : change;
    update(
      {
        page: next.pageIndex > 1 ? String(next.pageIndex) : "",
        limit: next.pageSize === DEFAULT_PAGE_SIZE ? "" : String(next.pageSize),
      },
      { keepPage: true },
    );
  };

  const categoryOptions = allChoices(questions, ["issue_category"], options.categories.map((c) => c.category), categoryLabel);
  const routeExtras = useMemo(
    () => (options.withoutRoute > 0 ? [{ value: "unknown", label: "Not known", count: options.withoutRoute }] : []),
    [options.withoutRoute],
  );

  // The numbers on the tabs. They are kept from the last answer while a new one loads, so they do not blink.
  const [tabCounts, setTabCounts] = useState(null);
  useEffect(() => {
    if (result.tabCounts) setTabCounts(result.tabCounts);
  }, [result.tabCounts]);
  const openTab = TABS.find((item) => item.id === tab);

  // The filters in use, shown as chips so each can be removed with one click. A route's name is only known to the Route box.
  const [routeNames, setRouteNames] = useState({});
  const onRouteName = useCallback((value, name) => setRouteNames((prev) => (prev[value] === name ? prev : { ...prev, [value]: name })), []);
  const inUse = [
    category && { label: "Category", text: categoryLabel(category), clear: { category: "" } },
    route && { label: "Route", text: routeNames[route] ?? route, clear: { route: "" } },
    place && { label: "Place", text: place === "unknown" ? "Not given" : placeName || place, clear: { place: "", placeName: "" } },
    needsReview && { label: "Stops", text: REVIEW_OPTIONS.find((o) => o.value === needsReview)?.label ?? needsReview, clear: { needsReview: "" } },
    range !== DEFAULT_RANGE && {
      label: "Dates",
      text: range === "custom" ? [from || "start", to || "today"].join(" to ") : RANGES.find((r) => r.value === range)?.label,
      clear: { range: "", from: "", to: "" },
    },
  ].filter(Boolean);

  const numbers = summary.key === summaryKey ? summary.data : null;
  const dash = numbers ? null : "—";
  const oldest = numbers?.oldestOpen;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-80">
          <h2 className="flex items-baseline gap-2 text-lg font-bold tracking-tight">
            Issues
            <span className="text-sm font-semibold text-muted-foreground tabular-nums" aria-live="polite">
              {result.key === requestKey ? `${formatCount(result.total)} ${result.total === 1 ? "record" : "records"}` : "Loading…"}
            </span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Bus and route complaints sent by citizens on WhatsApp. Kept apart from travel requirements, so they never change the demand counts.
            Mobile numbers are hidden.
          </p>
        </div>
        {canExport && <ExportMenu onExport={onExport} loading={exporting} disabled={result.total === 0} total={result.total} />}
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
        <SummaryCard icon={ListChecks} tone="all" label="Issue reports" value={dash ?? numbers.total} onClick={() => update({ tab: "" })} active={tab === "all"} />
        <SummaryCard icon={Inbox} tone="open" label="Open issues" value={dash ?? numbers.open} onClick={() => update({ tab: "open" })} active={tab === "open"} />
        <SummaryCard
          icon={CircleCheck}
          tone="actioned"
          label="Actioned"
          value={dash ?? numbers.byStatus.actioned}
          onClick={() => update({ tab: "actioned" })}
          active={tab === "actioned"}
        />
        <SummaryCard icon={Archive} tone="closed" label="Closed" value={dash ?? numbers.byStatus.closed} onClick={() => update({ tab: "closed" })} active={tab === "closed"} />
        <SummaryCard
          icon={Timer}
          tone="time"
          label="Oldest open complaint"
          value={dash ?? (oldest ? formatHours(oldest.hours) : "None")}
          hint={oldest ? `Received ${formatIst(oldest.createdAt)} and still open. Among the complaints of these dates. Click to open it.` : undefined}
          onClick={oldest ? () => navigate(`/issues/${oldest.issueId}`, { state: { from: `/issues?${params}` } }) : undefined}
        />
      </div>
      {numbers && (
        <p className="-mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span title="The cards, the tabs and the list are all for these days">
            {from ? `${dayText(numbers.period.from)} – ${dayText(numbers.period.to, true)}` : to ? `Up to ${dayText(numbers.period.to, true)}` : "All time"}
          </span>
          {range !== "all" && numbers.openNow > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                title="Every complaint still open (new or under review), whenever it was received"
                onClick={() => update({ tab: "open", range: "all", from: "", to: "" })}
                className="cursor-pointer font-semibold text-primary hover:underline"
              >
                {formatCount(numbers.openNow)} open from any date →
              </button>
            </>
          )}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <div role="tablist" aria-label="Issue lists" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl bg-muted p-1">
          {TABS.map((item) => {
            const on = tab === item.id;
            const count = tabCounts?.[item.id];
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => update({ tab: item.id === "all" ? "" : item.id })}
                className={`flex h-8 cursor-pointer items-center gap-2 rounded-lg px-3 text-[13px] font-semibold transition-colors ${
                  on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
                {count !== undefined && (
                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${on ? "bg-primary/10 text-primary" : "bg-card/70"}`}>
                    {formatCount(count)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">{openTab.note}</p>
      </div>

      {/* One row of filters; the names are in the boxes, so the table starts higher on the screen */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex flex-col text-xs font-semibold text-muted-foreground">
          <span className="sr-only">Search</span>
          <Input
            type="search"
            maxLength={100}
            className="h-9 w-72 bg-card font-normal text-foreground"
            placeholder="Issue ID, category, route or stop"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </label>
        <FilterSelect hideLabel label="Category" value={category} options={categoryOptions} onChange={(value) => update({ category: value })} />
        <InfiniteFilterSelect hideLabel label="Route" value={route} fetchPage={routePage} extraItems={routeExtras} onValueName={onRouteName} onChange={(value) => update({ route: value })} />
        <FilterSelect hideLabel label="Stops" value={needsReview} options={REVIEW_OPTIONS} onChange={(value) => update({ needsReview: value })} />
        <label className="flex flex-col text-xs font-semibold text-muted-foreground">
          <span className="sr-only">Dates</span>
          <select
            className="h-9 min-w-36 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
            value={range}
            onChange={(e) =>
              // a choice other than the custom range forgets the typed days
              update(
                e.target.value === "custom"
                  ? { range: "custom" }
                  : { range: e.target.value === DEFAULT_RANGE ? "" : e.target.value, from: "", to: "" },
              )
            }
          >
            {RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex h-9 items-center gap-2 rounded-lg border border-input bg-card pl-3 text-sm font-semibold text-muted-foreground">
          Summarise by
          <select className="h-full cursor-pointer rounded-r-lg bg-transparent pr-2 font-semibold text-foreground outline-none" value={groupBy} onChange={(e) => update({ groupBy: e.target.value })}>
            <option value="">None</option>
            {ISSUE_GROUPS.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        {range === "custom" && (
          <>
            <DateField hideLabel label="From" value={params.get("from") ?? ""} max={params.get("to") || undefined} onChange={(value) => update({ from: value })} />
            <span aria-hidden="true" className="text-sm text-muted-foreground">to</span>
            <DateField hideLabel label="To" value={params.get("to") ?? ""} min={params.get("from") || undefined} onChange={(value) => update({ to: value })} />
          </>
        )}
      </div>

      {inUse.length > 0 && (
        <div className="-mt-1 flex flex-wrap items-center gap-1.5" aria-label="Filters in use">
          {inUse.map((filter) => (
            <span key={filter.label} className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 py-0.5 pr-1 pl-2.5 text-xs">
              <span className="text-muted-foreground">{filter.label}:</span>
              <span className="font-semibold">{filter.text}</span>
              <button
                type="button"
                aria-label={`Remove the ${filter.label} filter`}
                onClick={() => update(filter.clear)}
                className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-primary/10 hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {inUse.length > 1 && (
            <button
              type="button"
              onClick={() => update(Object.assign({}, ...inUse.map((f) => f.clear)))}
              className="cursor-pointer px-1 text-xs font-semibold text-primary hover:underline"
            >
              Remove these
            </button>
          )}
        </div>
      )}

      {groupBy && result.key === requestKey && result.summary && (
        <IssueSummary
          groupBy={groupBy}
          rows={result.summary}
          total={result.total}
          onPick={(filter) => {
            if (filter.search !== undefined) setSearchText(filter.search);
            update({ ...filter, groupBy: "" });
          }}
          onClose={() => update({ groupBy: "" })}
        />
      )}

      <DataTable
        columns={columns}
        data={result.rows}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={{ pageIndex: page, pageSize }}
        setPagination={setPagination}
        maxHeight="max(420px, calc(100vh - 300px))"
      />
    </div>
  );
};

export default IssuesPage;
