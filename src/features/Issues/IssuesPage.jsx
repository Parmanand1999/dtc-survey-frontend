import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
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
import { categoryLabel, formatHours } from "./issueLabels";
import { allChoices, loadAnswerOptions } from "@/features/Requirements/answerOptions";

// One page for the Route box (search + infinite scroll). Issues with no route are the box's "Not known" choice.
const routePage = async ({ search, page }) => {
  const res = await getIssueFilterValuesApi({ field: "route", search: search || undefined, page, limit: 20 });
  return { items: res.data.data, hasNextPage: res.data.meta.hasNextPage };
};

// The same sizes the table's "Rows per page" box offers
const PAGE_SIZES = [5, 10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;

const TABS = [
  { id: "all", label: "All" },
  { id: "open", label: "Open (new + under review)" },
  { id: "new", label: "New" },
  { id: "under_review", label: "Under review" },
  { id: "actioned", label: "Actioned" },
  { id: "closed", label: "Closed" },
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

const SummaryCard = ({ label, value }) => (
  <div className="rounded-xl border border-slate-200/80 bg-card p-4 shadow-xs">
    <div className="text-xs text-muted-foreground">{label}</div>
    <div className="mt-1 text-2xl font-bold">{value}</div>
  </div>
);

// "Issues" menu page (RFP 6.6, 7): bus and route complaints citizens sent through WhatsApp, with the counts,
// the status and the handling time. Every choice (tab, search, filters, page) lives in the address bar,
// so the browser's back button from an issue returns to exactly the same list.
const IssuesPage = () => {
  const [params, setParams] = useSearchParams();
  const { can } = useAuth();
  const canExport = can(PERMISSIONS.EXPORT_CREATE);
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState({ key: null, rows: [], total: 0 });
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
  const needsReview = params.get("needsReview") ?? "";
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
    needsReview: needsReview || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    listIssuesApi(JSON.parse(requestKey))
      .then((res) => {
        if (!ignore) setResult({ key: requestKey, rows: res.data.data.issues, total: res.data.meta.total });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the issues."));
        setResult({ key: requestKey, rows: [], total: 0 });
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
      const { page: _page, limit: _limit, ...filters } = JSON.parse(requestKey);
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

  const numbers = summary.key === summaryKey ? summary.data : null;
  const dash = numbers ? null : "—";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Issues</h2>
          <p className="text-xs text-muted-foreground">
            Bus and route complaints sent by citizens on WhatsApp. They are kept apart from travel requirements, so they
            never change the demand counts. Mobile numbers are hidden in this list.
          </p>
        </div>
        {canExport && (
          <ExportMenu onExport={onExport} loading={exporting} disabled={result.total === 0} align="start" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <SummaryCard label="Issue reports" value={dash ?? numbers.total} />
        <SummaryCard label="Open (new + under review)" value={dash ?? numbers.open} />
        <SummaryCard label="Actioned" value={dash ?? numbers.byStatus.actioned} />
        <SummaryCard label="Closed" value={dash ?? numbers.byStatus.closed} />
        <SummaryCard label="Median handling time" value={dash ?? formatHours(numbers.medianHandlingHours)} />
      </div>
      {numbers && (
        <p className="-mt-2 text-xs text-muted-foreground">
          The numbers are for the dates chosen below. {numbers.openNow} issue{numbers.openNow === 1 ? " is" : "s are"} open
          right now, whenever they were received.
        </p>
      )}

      <div role="tablist" aria-label="Issue lists" className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => update({ tab: item.id === "all" ? "" : item.id })}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${
              tab === item.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Search
          <Input
            type="search"
            maxLength={100}
            className="h-9 w-72 bg-card font-normal text-foreground"
            placeholder="Issue ID, category, route or stop"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </label>
        <FilterSelect label="Category" value={category} options={categoryOptions} onChange={(value) => update({ category: value })} />
        <InfiniteFilterSelect label="Route" value={route} fetchPage={routePage} extraItems={routeExtras} onChange={(value) => update({ route: value })} />
        <FilterSelect
          label="Stops"
          value={needsReview}
          options={REVIEW_OPTIONS}
          onChange={(value) => update({ needsReview: value })}
        />
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Dates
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
        {range === "custom" && (
          <>
            <DateField label="From" value={params.get("from") ?? ""} max={params.get("to") || undefined} onChange={(value) => update({ from: value })} />
            <DateField label="To" value={params.get("to") ?? ""} min={params.get("from") || undefined} onChange={(value) => update({ to: value })} />
          </>
        )}
      </div>

      <DataTable
        columns={columns}
        data={result.rows}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={{ pageIndex: page, pageSize }}
        setPagination={setPagination}
        maxHeight="65vh"
      />
    </div>
  );
};

export default IssuesPage;
