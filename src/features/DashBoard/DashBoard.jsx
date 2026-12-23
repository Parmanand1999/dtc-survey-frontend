import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Skeleton } from "@/components/ui/skeleton";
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
import RatingsIssuesTab from "./RatingsIssuesTab";
import ReportsTab from "./ReportsTab";
import RouteStopTab from "./RouteStopTab";
import Suggestions from "./Suggestions";
import TimePatternsTab from "./TimePatternsTab";
import { RANGE_PRESETS, firstDayWithinYear, lastDayWithinYear, presetOf, rangeForPreset, todayIst } from "./dashboardRange";

// The ten modules of RFP 7. A tab without a `load` is not built yet and cannot be opened.
// ownRange: the tab does not use the date range above (Reports has its own period).
const TABS = [
  { key: "overview", label: "Overview", load: getDashboardOverviewApi, view: OverviewTab },
  { key: "origin-destination", label: "Origin–destination", load: getDashboardOriginDestinationApi, view: OriginDestinationTab },
  { key: "route-stop", label: "Route and stop", load: getDashboardRouteStopApi, view: RouteStopTab },
  { key: "time", label: "Time patterns", load: getDashboardTimePatternsApi, view: TimePatternsTab },
  { key: "ratings-issues", label: "Ratings and issues", load: getDashboardRatingsIssuesApi, view: RatingsIssuesTab },
  { key: "mode-payment", label: "Mode and payment", load: getDashboardModePaymentApi, view: ModePaymentTab },
  { key: "history", label: "Change history", load: getDashboardChangeHistoryApi, view: ChangeHistoryTab },
  { key: "quality", label: "Data quality", load: getDashboardDataQualityApi, view: DataQualityTab },
  { key: "reports", label: "Reports", load: getDashboardDownloadLogApi, view: ReportsTab, ownRange: true },
];

// RFP 7: the dashboard refreshes after a valid submission is saved. The server counts each tab once and shares it (Redis);
// after a new submission an answer 30 seconds old is counted again, so the submission shows within about a minute.
// The open tab asks again every 30 seconds (only while the browser tab is visible) and when the officer comes back to it.
// Asking is cheap: it reads the shared answer.
const REFRESH_MS = 30_000;
// The tab row scrolls sideways when the screen is too narrow for all ten tabs. Arrows show that more tabs are there.
const TabStrip = ({ activeKey, children }) => {
  const box = useRef(null);
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const measure = () => setMore({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      watch.disconnect();
    };
  }, []);

  // The open tab is always in view, also when the page is opened with ?tab=reports
  useEffect(() => {
    box.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeKey]);

  const arrow = (side) => (
    <button
      type="button"
      aria-label={side === "left" ? "Show earlier tabs" : "Show more tabs"}
      onClick={() => box.current?.scrollBy({ left: side === "left" ? -240 : 240, behavior: "smooth" })}
      className={`absolute top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-input bg-card shadow-sm hover:bg-muted ${side === "left" ? "left-0" : "right-0"}`}
    >
      {side === "left" ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
    </button>
  );

  return (
    <div className="relative">
      {more.left && arrow("left")}
      <div
        ref={box}
        className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          maskImage: `linear-gradient(to right, ${more.left ? "transparent, black 48px" : "black"}, ${more.right ? "black calc(100% - 48px), transparent" : "black"})`,
        }}
      >
        {children}
      </div>
      {more.right && arrow("right")}
    </div>
  );
};

const timeIst = (date) => date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" });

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

  // Custom dates: picking one end past the other moves the other with it, and so does going past 1 year
  const pickFrom = (v) => {
    let end = v && shownTo && v > shownTo ? v : shownTo;
    if (v && end && end > lastDayWithinYear(v)) {
      end = lastDayWithinYear(v);
      toast.info("At most 1 year: the To date moved");
    }
    setRange({ from: v, to: end });
  };
  const pickTo = (v) => {
    let start = v && shownFrom && v < shownFrom ? v : shownFrom;
    if (v && start && start < firstDayWithinYear(v)) {
      start = firstDayWithinYear(v);
      toast.info("At most 1 year: the From date moved");
    }
    setRange({ from: start, to: v });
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
  // Reports has its own controls, so they are left alone.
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

  // The fields show what the officer picked. Only when nothing is picked do they show the default range (the last 30 days):
  // the one the server used, or, while a tab is still loading, the same 30 days worked out here, so they are never blank.
  // Reports and Query analysis answer without a range, so it may be missing.
  const answered = data?.range;
  const defaultRange = answered ?? rangeForPreset("30");
  const shownFrom = from || defaultRange.from;
  const shownTo = to || defaultRange.to;
  // The numbers below belong to the range the server answered for. While a new range is loading, say so.
  const upToDate = answered && answered.from === shownFrom && answered.to === shownTo && !loading;

  // One short line under the title: which dates the numbers are for, and when the server counted them
  const statusLine = [
    loading && !data && "Loading…",
    answered && (upToDate ? `${formatDate(answered.from, "d MMM")} – ${formatDate(answered.to, "d MMM yyyy")}` : "Updating…"),
    data?.lastUpdated && `Last submission ${formatIst(data.lastUpdated)}`,
    data?.computedAt && `Updated ${timeIst(new Date(data.computedAt))}`,
  ].filter(Boolean);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-5">
      {/* Title, date range and Refresh in one row, so the numbers start high on the screen */}
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight">Dashboard</h1>

        <div className="flex flex-wrap items-center gap-2">
        {!tab.ownRange && (
          <form aria-label="Filters" className="flex flex-wrap items-center gap-2" onSubmit={(e) => e.preventDefault()}>
            <label className="flex flex-col text-xs font-semibold text-muted-foreground">
              <span className="sr-only">Date range</span>
              <select
                className="h-9 min-w-36 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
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
            <DateField hideLabel label="From" value={shownFrom} max={todayIst()} onChange={pickFrom} />
            <span aria-hidden="true" className="text-sm text-muted-foreground">to</span>
            <DateField hideLabel label="To" value={shownTo} max={todayIst()} onChange={pickTo} />
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              title="Load the numbers again now"
              onClick={() => setRefresh((r) => ({ n: r.n + 1, silent: false }))}
              className="flex h-9 cursor-pointer items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </form>
        )}
          <Suggestions from={from} to={to} />
        </div>
        </div>
        <p role="status" className="text-xs text-muted-foreground" title="Updated: when these numbers were counted. A new submission shows within about a minute; this page checks every 30 seconds.">
          {statusLine.join(" · ")}
        </p>
      </header>

      {/* One line of tabs; on a narrow screen it scrolls sideways instead of breaking into two lines */}
      <TabStrip activeKey={tab.key}>
        <div role="tablist" aria-label="Dashboard modules" className="flex w-max gap-0.5 rounded-xl bg-muted p-1">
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
                className={`h-8 cursor-pointer whitespace-nowrap rounded-lg px-2.5 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </TabStrip>

      {loading && !data ? (
        // A new tab or range: cards in the shape of the page, with grey bars where the numbers and rows will be
        <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-3">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex h-24 flex-col justify-between rounded-xl border border-border bg-card p-3">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-7 w-1/3" />
              </div>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                <Skeleton className="h-4 w-1/3" />
                {[0, 1, 2, 3, 4].map((r) => (
                  <div key={r} className="flex items-center gap-3">
                    <Skeleton className="h-3 w-1/4" />
                    <Skeleton className="h-3 flex-1" />
                    <Skeleton className="h-3 w-8" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : error && !data ? (
        <p className="rounded-xl border border-input bg-card p-5 text-sm text-destructive">{error}</p>
      ) : data ? (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <View data={data} />
        </div>
      ) : null}
    </div>
  );
};

export default DashBoard;
