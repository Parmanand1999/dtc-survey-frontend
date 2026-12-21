import { ArrowRight } from "lucide-react";
import { exactCount, formatCount, isShortened } from "@/utils/formatNumber";

// The pieces every dashboard tab is built from, so the tabs look and read the same (see the Route and stop tab):
// small KPI cards, panels with the top rows and "View all", rows with a where-line and a "5 of 14" bar.

// number: what the screen shows (short from 1 lakh). exact: for hover text.
export const number = formatCount;
export const exact = exactCount;
export const plural = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`;
export const exactPlural = (n, one, many) => `${exact(n)} ${n === 1 ? one : many}`;
export const day = (date, withYear) =>
  new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "Asia/Kolkata" });
export const dates = (range) => `${day(range.from)} – ${day(range.to, true)}`;
export const sum = (rows) => rows.reduce((total, r) => total + r.count, 0);

// "Kashmere Gate ⇄ Mehrauli". Not everyone remembers a route number, so its two ends always go with it.
export const ends = (r) => (r.from ? (r.circular ? `${r.from} (circular)` : `${r.from} ⇄ ${r.to}`) : "");
export const routeText = (r) => (r.from ? `${r.route} · ${ends(r)}` : r.route);
export const RouteName = ({ route }) => (
  <>
    <strong>{route.route}</strong>
    {route.from && <span className="text-muted-foreground"> · {ends(route)}</span>}
  </>
);

export const LINK = "inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-primary hover:underline";
export const ICONS = {
  green: "bg-chart-1/10 text-chart-1",
  orange: "bg-chart-2/15 text-chart-5",
  red: "bg-destructive/10 text-destructive",
  blue: "bg-chart-3/10 text-chart-3",
  slate: "bg-chart-5/10 text-chart-5",
};

// "Place to check": not in DTC's list yet, waiting in the Review queue
export const CheckTag = ({ children = "Place to check" }) => (
  <span title="Not in DTC's list yet. It waits in the Review queue." className="shrink-0 rounded bg-chart-2/15 px-1.5 py-px text-[11px] whitespace-nowrap text-chart-5">
    {children}
  </span>
);

// A bar with "5 of 14" beside it
export const MiniBar = ({ count, of, widest, color }) => (
  <span className="flex items-center gap-2">
    <span className="h-2 min-w-8 flex-1 rounded-full bg-muted">
      <span className={`block h-2 rounded-full ${color}`} style={{ width: `${Math.max(4, (count / Math.max(1, widest)) * 100)}%` }} />
    </span>
    <span className="min-w-[4.5rem] shrink-0 text-right text-xs whitespace-nowrap tabular-nums">
      <strong className="text-sm">{number(count)}</strong>
      {of != null && <span className="text-muted-foreground"> of {number(of)}</span>}
    </span>
  </span>
);

export const KpiCard = ({ icon: Icon, tone, title, value, note, tip, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    title={typeof value === "number" && isShortened(value) ? `${exactCount(value)} · ${tip}` : tip}
    className="flex cursor-pointer flex-col gap-0.5 rounded-xl border border-input bg-card px-3 py-2.5 text-left shadow-xs transition-shadow hover:shadow-md">
    <span className="flex items-start justify-between gap-2">
      <span className="text-xs font-semibold text-muted-foreground">{title}</span>
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${ICONS[tone]}`}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </span>
    <span className="text-xl leading-tight font-bold tabular-nums">{typeof value === "number" ? number(value) : value}</span>
    <span className="truncate text-xs text-muted-foreground">{note}</span>
  </button>
);

export const Panel = ({ title, tip, extra, onAll, allCount, children }) => (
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

export const Empty = ({ text }) => <li className="py-6 text-center text-sm text-muted-foreground">{text}</li>;

// One row of a panel. Click it to open the full list.
export const Row = ({ title, tag, sub, right, tip, onClick }) => (
  <li>
    <button type="button" onClick={onClick} title={tip} className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_minmax(9.5rem,auto)] items-center gap-3 rounded-md px-2 text-left hover:bg-muted/60 ${sub ? "py-1" : "py-1.5"}`}>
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
