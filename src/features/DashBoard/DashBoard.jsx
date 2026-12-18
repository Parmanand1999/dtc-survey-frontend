import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import CustomLoader from "@/components/common/CustomLoader";
import { DateField, FilterSelect } from "@/components/common/ListFilters";
import {
  getDashboardChangeHistoryApi,
  getDashboardDataQualityApi,
  getDashboardDownloadLogApi,
  getDashboardModePaymentApi,
  getDashboardOriginDestinationApi,
  getDashboardOverviewApi,
  getDashboardRatingsIssuesApi,
  getDashboardRouteStopApi,
  getDashboardTimePatternsApi,
} from "@/Services/dashboardService";
import { getErrorMessage } from "@/utils/apiError";
import { formatDate, formatIst } from "@/utils/formatDate";
import ChangeHistoryTab from "./ChangeHistoryTab";
import DataQualityTab from "./DataQualityTab";
import ModePaymentTab from "./ModePaymentTab";
import OriginDestinationTab from "./OriginDestinationTab";
import OverviewTab from "./OverviewTab";
import QueryAnalysisTab from "./QueryAnalysisTab";
import RatingsIssuesTab from "./RatingsIssuesTab";
import ReportsTab from "./ReportsTab";
import RouteStopTab from "./RouteStopTab";
import TimePatternsTab from "./TimePatternsTab";
import { RANGE_PRESETS, presetOf, rangeForPreset, todayIst } from "./dashboardRange";

// The ten modules of RFP 7. A tab without a `load` is not built yet and cannot be opened.
// ownRange: the tab does not use the date range above (Reports has its own period; Query analysis is a link).
const TABS = [
  { key: "overview", label: "Overview", load: getDashboardOverviewApi, view: OverviewTab },
  { key: "origin-destination", label: "Origin–destination", load: getDashboardOriginDestinationApi, view: OriginDestinationTab },
  { key: "route-stop", label: "Route and stop", load: getDashboardRouteStopApi, view: RouteStopTab },
  { key: "time", label: "Time patterns", load: getDashboardTimePatternsApi, view: TimePatternsTab },
  { key: "ratings-issues", label: "Ratings and issues", load: getDashboardRatingsIssuesApi, view: RatingsIssuesTab },
  { key: "mode-payment", label: "Mode and payment", load: getDashboardModePaymentApi, view: ModePaymentTab },
  { key: "query", label: "Query analysis", load: () => Promise.resolve({ data: { data: {} } }), view: QueryAnalysisTab, ownRange: true },
  { key: "history", label: "Change history", load: getDashboardChangeHistoryApi, view: ChangeHistoryTab },
  { key: "quality", label: "Data quality", load: getDashboardDataQualityApi, view: DataQualityTab },
  { key: "reports", label: "Reports", load: getDashboardDownloadLogApi, view: ReportsTab, ownRange: true },
];

// RFP 7: the dashboard refreshes after a valid submission is saved. The numbers are read live on every load, so the open
// tab simply loads again every minute (only while the browser tab is visible) and when the officer comes back to it.
const REFRESH_MS = 60_000;

// Dashboard (RFP 7). The tab and the date range live in the address (?tab=&from=&to=), like the list screens.
const DashBoard = () => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.key === params.get("tab") && t.load) ?? TABS[0];
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  // The numbers are kept with the tab they belong to, so another tab never gets them while its own are loading
  const [loaded, setLoaded] = useState(null);
  const data = loaded?.key === tab.key ? loaded.data : null;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // n: +1 = load again. silent: a background refresh keeps the numbers on screen and shows no error toast.
  const [refresh, setRefresh] = useState({ n: 0, silent: false });
  const [checkedAt, setCheckedAt] = useState(null);
  const lastLoaded = useRef(""); // which tab and range the numbers on screen are for

  const setRange = (next) => {
    setParams(
      (old) => {
        const p = new URLSearchParams(old);
        for (const key of ["from", "to"]) {
          if (next[key]) p.set(key, next[key]);
          else p.delete(key);
        }
        return p;
      },
      { replace: true },
    );
  };

  const pickPreset = (value) => {
    if (value === "30") setRange({ from: "", to: "" });
    else if (value !== "custom") setRange(rangeForPreset(value));
  };

  useEffect(() => {
    let current = true;
    const want = `${tab.key}|${from}|${to}`;
    // Only a refresh of the same tab and range is quiet; a new tab or range shows that it is loading
    const silent = refresh.silent && lastLoaded.current === want;
    if (!silent) {
      setLoading(true);
      setError("");
    }
    tab
      .load({ from: from || undefined, to: to || undefined })
      .then((res) => {
        if (!current) return;
        lastLoaded.current = want;
        setLoaded({ key: tab.key, data: res.data.data });
        setCheckedAt(new Date());
        setError("");
      })
      .catch((err) => {
        if (!current || silent) return; // a failed background refresh keeps the last numbers; the next one tries again
        const message = err.response ? getErrorMessage(err, "Could not load the dashboard.") : "Could not reach the server.";
        setError(message);
        toast.error(message);
      })
      .finally(() => current && !silent && setLoading(false));
    return () => {
      current = false;
    };
  }, [tab, from, to, refresh]);

  // Every minute while the page is visible, and at once when the officer comes back to it.
  // Reports and Query analysis have their own controls, so they are left alone.
  useEffect(() => {
    if (tab.ownRange) return undefined;
    const again = () => document.visibilityState === "visible" && setRefresh((r) => ({ n: r.n + 1, silent: true }));
    const timer = setInterval(again, REFRESH_MS);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", again);
    };
  }, [tab]);

  const View = tab.view;
  const preset = presetOf(from, to);

  // The fields show what the officer picked. Only when nothing is picked do they show the default range the server used.
  // Reports and Query analysis answer without a range, so it may be missing.
  const answered = data?.range;
  const shownFrom = from || answered?.from || "";
  const shownTo = to || answered?.to || "";
  // The numbers below belong to the range the server answered for. While a new range is loading, say so.
  const upToDate = answered && answered.from === shownFrom && answered.to === shownTo && !loading;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data?.lastUpdated ? `Last submission saved ${formatIst(data.lastUpdated)}. ` : ""}
            {tab.ownRange
              ? ""
              : `Refreshes every minute${checkedAt ? `, last checked ${formatIst(checkedAt)}` : ""}.`}
          </p>
        </div>
        {!tab.ownRange && (
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => setRefresh((r) => ({ n: r.n + 1, silent: false }))}
            className="flex cursor-pointer items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        )}
      </header>

      {!tab.ownRange && (
      <form aria-label="Filters" className="flex flex-wrap items-end gap-3 rounded-xl border border-input bg-card p-4" onSubmit={(e) => e.preventDefault()}>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Date range
          <select
            className="h-9 min-w-40 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
            value={preset}
            onChange={(e) => pickPreset(e.target.value)}
          >
            {RANGE_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
            <option value="custom">Custom range</option>
          </select>
        </label>
        {/* Picking a From after the To (or a To before the From) moves the other end with it, so the range is never upside down */}
        <DateField label="From" value={shownFrom} max={todayIst()} onChange={(v) => setRange({ from: v, to: v && shownTo && v > shownTo ? v : shownTo })} />
        <DateField label="To" value={shownTo} max={todayIst()} onChange={(v) => setRange({ from: v && shownFrom && v < shownFrom ? v : shownFrom, to: v })} />
        <p role="status" className="ml-auto self-center text-xs text-muted-foreground">
          {answered ? (upToDate ? `Showing ${formatDate(answered.from, "d MMM yyyy")} to ${formatDate(answered.to, "d MMM yyyy")}` : "Updating…") : ""}
        </p>
      </form>
      )}

      <div role="tablist" aria-label="Dashboard modules" className="flex flex-wrap gap-0.5 self-start rounded-xl bg-muted p-1">
        {TABS.map((t) => {
          const on = t.key === tab.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={on}
              disabled={!t.load}
              title={t.load ? undefined : "Coming soon"}
              onClick={() => setParams((old) => { const p = new URLSearchParams(old); p.set("tab", t.key); return p; }, { replace: true })}
              className={`h-8 cursor-pointer rounded-lg px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {loading && !data ? (
        <CustomLoader />
      ) : error && !data ? (
        <p className="rounded-xl border border-input bg-card p-5 text-sm text-destructive">{error}</p>
      ) : data ? (
        <div className={loading ? "opacity-60 transition-opacity" : undefined}>
          <View data={data} />
        </div>
      ) : null}
    </div>
  );
};

export default DashBoard;
