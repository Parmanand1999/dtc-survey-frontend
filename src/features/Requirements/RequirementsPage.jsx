import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import DataTable from "@/components/common/TableComponents/DataTable";
import { getRequirementColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { DateField, FilterSelect } from "@/components/common/ListFilters";
import { Input } from "@/components/ui/input";
import { listRequirementsApi } from "@/Services/requirementService";
import { exportQueryApi, runQueryApi } from "@/Services/queryService";
import ExportMenu from "@/components/common/ExportMenu";
import { FILE_FORMATS, downloadErrorMessage, saveFile } from "@/utils/downloadFile";
import useAuth from "@/hooks/useAuth";
import { PERMISSIONS } from "@/constants/permissions";
import QueryPanel, { QUERY_FILTERS } from "./QueryPanel";
import QuerySummary from "./QuerySummary";
import NeedChips from "./NeedChips";
import useDebounce from "@/hooks/useDebounceHook";
import { getErrorMessage } from "@/utils/apiError";
import { LANGUAGE_OPTIONS } from "./requirementLabels";
import { formatCount } from "@/utils/formatNumber";

// The same sizes the table's "Rows per page" box offers
const PAGE_SIZES = [5, 10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;

// note: one line under the tabs that says what the open tab counts (RFP 6.3)
const TABS = [
  { id: "current", label: "Current demand", note: "Only the latest valid version of each requirement. Demand counts and reports use this list." },
  { id: "all", label: "All versions", note: "Every version ever saved, also the replaced and withdrawn ones. Nothing is overwritten or deleted." },
  { id: "withdrawn", label: "Withdrawn", note: "Requirements the citizen took back. They stay in the history but leave current demand." },
];

// What came in during the dates, as on the dashboard Overview cards. For a withdrawal the dates are the day it was withdrawn.
const CHANGE_OPTIONS = [
  { value: "new", label: "New survey" },
  { value: "edited", label: "Update or correction" },
  { value: "update", label: "Update" },
  { value: "correction", label: "Correction" },
  { value: "withdrawn", label: "Withdrawn" },
];
const CHANGES = CHANGE_OPTIONS.map((o) => o.value);
// The line under the tabs when the list is opened from an Overview card (that tab with that Change), so it says what the
// card counted, not the whole tab: "All versions" + "New survey" lists each survey once, as first sent.
const CARD_NOTES = {
  "all:new": { title: "Completed surveys", text: "Each survey once, as first sent. Some were later updated or withdrawn; open one to see its newest version." },
  "all:edited": { title: "Updates and corrections", text: "Each change to a survey already sent. The first sending is under completed surveys." },
  "all:update": { title: "Updates", text: "Each new version a commuter sent as an update. Corrections are listed on their own." },
  "all:correction": { title: "Corrections", text: "Each new version a commuter sent to fix a mistake. Updates are listed on their own." },
  "withdrawn:withdrawn": { title: "Withdrawals", text: "Surveys commuters took back in these dates, even if sent earlier. No longer in current demand." },
};
const shortDay = (date) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
// Older versions kept for the record (RFP 6.3): what replaced them
const REPLACED = { superseded: "Replaced by an update or withdrawal", corrected: "Replaced by a correction" };

// The "Dates" choice, as on the Issues page. Without a choice: the last 30 days, like the dashboard.
// A link that brings its own days (from the dashboard) opens them as a custom range.
const RANGES = [
  { value: "30d", label: "Last 30 days" },
  { value: "7d", label: "Last 7 days" },
  { value: "today", label: "Today" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom range" },
];
const DEFAULT_RANGE = "30d";
// Today (or some days back) in Indian time, as YYYY-MM-DD, whatever zone the browser is in
const istDay = (daysBack = 0) => new Date(Date.now() + 5.5 * 3600000 - daysBack * 86400000).toISOString().slice(0, 10);
const rangeDays = (range, from, to) => {
  if (range === "7d") return { from: istDay(6), to: istDay(0) };
  if (range === "today") return { from: istDay(0), to: istDay(0) };
  if (range === "all") return { from: "", to: "" };
  if (range === "custom") return { from, to };
  return { from: istDay(29), to: istDay(0) };
};
const longDay = (date) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
// "25 Nov – 24 Dec 2026", "From 1 Dec 2026", "All time"
const datesText = (from, to) => (from && to ? `${shortDay(from)} – ${longDay(to)}` : from ? `From ${longDay(from)}` : to ? `Up to ${longDay(to)}` : "All time");

const REVIEW_OPTIONS = [
  { value: "true", label: "Needs review" },
  { value: "false", label: "Matched" },
];

// "Requirements" menu page (RFP 6): travel requirements citizens sent through WhatsApp.
// Every choice (tab, search, filters, page) lives in the address bar, so the browser's back button
// from a requirement returns to exactly the same list.
const RequirementsPage = () => {
  const [params, setParams] = useSearchParams();
  const { can } = useAuth();
  const canQuery = can(PERMISSIONS.QUERY_USE);
  const canExport = canQuery && can(PERMISSIONS.EXPORT_CREATE);
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState({ key: null, rows: [], total: 0, summary: null, tabCounts: null, needCounts: null });

  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "current";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = PAGE_SIZES.includes(Number(params.get("limit"))) ? Number(params.get("limit")) : DEFAULT_PAGE_SIZE;
  const language = params.get("language") ?? "";
  const sourceTag = params.get("sourceTag") ?? "";
  const needsReview = params.get("needsReview") ?? "";
  const change = CHANGES.includes(params.get("change")) ? params.get("change") : "";
  // Only the older versions kept for the record (from the dashboard Change history tab), on the All versions tab
  const replaced = REPLACED[params.get("replaced")] ? params.get("replaced") : "";
  const typedFrom = params.get("from") ?? "";
  const typedTo = params.get("to") ?? "";
  const range = RANGES.some((r) => r.value === params.get("range")) ? params.get("range") : typedFrom || typedTo ? "custom" : DEFAULT_RANGE;
  const { from, to } = rangeDays(range, typedFrom, typedTo);
  const groupBy = params.get("groupBy") ?? "";
  const cardNote = CARD_NOTES[`${tab}:${change}`];
  const stopNotListed = params.get("stopNotListed") === "true" ? "true" : ""; // a need chip
  const queryFilters = Object.fromEntries(QUERY_FILTERS.map((f) => [f.key, params.get(f.key) || undefined]));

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

  // Everything the officer can narrow the list by. The tab and the page size are not filters, so they stay.
  const FILTER_KEYS = ["search", "language", "sourceTag", "needsReview", "change", "replaced", "range", "from", "to", "groupBy", "stopNotListed", ...QUERY_FILTERS.map((f) => f.key)];
  const hasFilters = FILTER_KEYS.some((key) => params.get(key)) || searchText !== "";
  const clearFilters = () => {
    setSearchText("");
    update(Object.fromEntries(FILTER_KEYS.map((key) => [key, ""])));
  };

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({
    page,
    limit: pageSize,
    tab,
    search: search || undefined,
    language: language || undefined,
    sourceTag: sourceTag.trim() || undefined,
    needsReview: needsReview || undefined,
    change: change || undefined,
    replaced: replaced || undefined,
    from: from || undefined,
    to: to || undefined,
    // The query filters and the summary need the query permission; without it the plain list is shown
    ...(canQuery && { ...queryFilters, groupBy: groupBy || undefined, stopNotListed: stopNotListed || undefined }),
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    (canQuery ? runQueryApi : listRequirementsApi)(JSON.parse(requestKey))
      .then((res) => {
        if (!ignore) {
          setResult({
            key: requestKey,
            rows: res.data.data.requirements,
            total: res.data.meta.total,
            summary: res.data.data.summary ?? null,
            tabCounts: res.data.data.tabCounts ?? null,
            needCounts: res.data.data.needCounts ?? null,
          });
        }
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the requirements."));
        setResult({ key: requestKey, rows: [], total: 0, summary: null, tabCounts: null, needCounts: null });
      });

    return () => {
      ignore = true;
    };
  }, [requestKey, canQuery]);

  // Downloads every record that matches the filters now on screen (not just this page), with the summary first
  // when "Summarise by" is chosen. The server writes the export to the audit log before it sends the file.
  const onExport = async (format) => {
    setExporting(true);
    try {
      const { page: _page, limit: _limit, ...filters } = JSON.parse(requestKey);
      const res = await exportQueryApi(filters, format);
      saveFile(res.data, `requirements-${istDay(0)}.${format}`);
      toast.success(`${FILE_FORMATS[format].label} downloaded. It is recorded in the audit log. Mobile numbers stay hidden.`);
    } catch (error) {
      if (error.response) toast.error(await downloadErrorMessage(error, "Could not export the requirements."));
    } finally {
      setExporting(false);
    }
  };

  const listLink = params.toString() ? `?${params.toString()}` : "";
  const columns = useMemo(() => getRequirementColumns({ search: listLink }), [listLink]);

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

  // The numbers on the tabs. They are kept from the last answer while a new one loads, so they do not blink.
  const [tabCounts, setTabCounts] = useState(null);
  useEffect(() => {
    if (result.tabCounts) setTabCounts(result.tabCounts);
  }, [result.tabCounts]);
  // The same for the numbers on the need chips
  const [needCounts, setNeedCounts] = useState(null);
  useEffect(() => {
    if (result.needCounts) setNeedCounts(result.needCounts);
  }, [result.needCounts]);
  const loaded = result.key === requestKey;
  const clearButton = hasFilters && (
    <button
      type="button"
      onClick={clearFilters}
      className="h-9 cursor-pointer rounded-lg border border-input bg-card px-3 text-sm font-semibold text-foreground hover:bg-muted"
    >
      Clear all filters
    </button>
  );
  const openTab = TABS.find((t) => t.id === tab);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-80">
          <h2 className="flex items-baseline gap-2 text-lg font-bold tracking-tight">
            Requirements
            <span className="text-sm font-semibold text-muted-foreground tabular-nums" aria-live="polite">
              {loaded ? `${formatCount(result.total)} ${result.total === 1 ? "record" : "records"}` : "Loading…"}
            </span>
          </h2>
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground" title="The tabs, the list and the export are all for these days">
              {datesText(from, to)}
            </span>{" "}
            · Travel requirements sent by citizens on WhatsApp. Mobile numbers are hidden in this list.
          </p>
        </div>
        {canExport && (
          <ExportMenu
            onExport={onExport}
            loading={exporting}
            disabled={result.total === 0}
            total={result.total}
            note={loaded ? `${formatCount(result.total)} ${result.total === 1 ? "record" : "records"} · ${datesText(from, to)}` : undefined}
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div role="tablist" aria-label="Requirement lists" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl bg-muted p-1">
          {TABS.map((item) => {
            const on = tab === item.id;
            const count = tabCounts?.[item.id];
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => update({ tab: item.id === "current" ? "" : item.id, replaced: "" })}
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
        <p className="text-xs text-muted-foreground">
          {cardNote ? (
            <>
              <span className="font-semibold text-foreground">
                {cardNote.title}
                {from && to && ` (${shortDay(from)} – ${shortDay(to)})`}:
              </span>{" "}
              {cardNote.text}
            </>
          ) : (
            openTab.note
          )}
        </p>
        {replaced && (
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2.5 py-0.5 text-xs">
            <span className="text-muted-foreground">Older versions:</span> {REPLACED[replaced]}
            <button type="button" onClick={() => update({ replaced: "" })} aria-label="Show every version" className="cursor-pointer text-muted-foreground hover:text-foreground">
              ✕
            </button>
          </span>
        )}
      </div>

      {canQuery && <NeedChips needs={needCounts} params={params} update={update} />}

      {/* One row of filters; the labels are in the boxes, so the table starts higher on the screen */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex flex-col text-xs font-semibold text-muted-foreground">
          <span className="sr-only">Search</span>
          <Input
            type="search"
            maxLength={100}
            className="h-9 w-56 bg-card font-normal text-foreground"
            placeholder="Search ID or stop name"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </label>
        <FilterSelect
          hideLabel
          label="Language"
          value={language}
          options={LANGUAGE_OPTIONS}
          onChange={(value) => update({ language: value })}
        />
        {/* <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Source
          <Input
            type="search"
            maxLength={100}
            className="h-9 w-40 bg-card font-normal text-foreground"
            placeholder="QR or link tag"
            value={sourceTag}
            onChange={(e) => update({ sourceTag: e.target.value })}
          />
        </label> */}
        <FilterSelect
          hideLabel
          label="Stops"
          value={needsReview}
          options={REVIEW_OPTIONS}
          onChange={(value) => update({ needsReview: value })}
        />
        <FilterSelect hideLabel label="Change" value={change} options={CHANGE_OPTIONS} onChange={(value) => update({ change: value })} />
        <label className="flex flex-col text-xs font-semibold text-muted-foreground">
          <span className="sr-only">Dates</span>
          <select
            className="h-9 min-w-36 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
            value={range}
            onChange={(e) =>
              // a custom range starts from the days on show; another choice forgets the typed days
              update(
                e.target.value === "custom"
                  ? { range: "custom", from: from || istDay(29), to: to || istDay(0) }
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
            <DateField hideLabel label="From" value={typedFrom} max={typedTo || undefined} onChange={(value) => update({ range: "custom", from: value })} />
            <span aria-hidden="true" className="text-sm text-muted-foreground">to</span>
            <DateField hideLabel label="To" value={typedTo} min={typedFrom || undefined} onChange={(value) => update({ range: "custom", to: value })} />
          </>
        )}
        {!canQuery && clearButton}
      </div>

      {canQuery && <QueryPanel params={params} update={update} toolbarEnd={clearButton} />}

      {canQuery && groupBy && result.key === requestKey && (
        <QuerySummary groupBy={groupBy} rows={result.summary ?? []} total={result.total} onClose={() => update({ groupBy: "" })} />
      )}

      <DataTable
        columns={columns}
        data={result.rows}
        totalCount={result.total}
        loading={!loaded}
        pagination={{ pageIndex: page, pageSize }}
        setPagination={setPagination}
        maxHeight="max(420px, calc(100vh - 230px))"
      />
    </div>
  );
};

export default RequirementsPage;
