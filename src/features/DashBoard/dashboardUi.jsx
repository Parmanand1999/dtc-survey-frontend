// Small building blocks shared by the dashboard tabs, so every tab looks and scrolls the same.

// A table box: at most about 12 rows tall, scrolls inside, and the header row stays in view while scrolling.
// Long lists (many routes, many stops) then never make the page itself very long.
export const TABLE_BOX =
  "max-h-[28rem] overflow-auto rounded-lg border border-input text-sm tabular-nums " +
  "[&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-muted [&_thead_th]:py-2.5 " +
  "[&_th:first-child]:pl-3 [&_td:first-child]:pl-3 [&_th:last-child]:pr-3 [&_td:last-child]:pr-3 " +
  "[&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-muted/50 [&_tbody_tr:last-child]:border-b-0";

// One card of a tab: a title, an optional line under it, and controls on the right
export const Panel = ({ title, hint, right, children, className = "" }) => (
  <section className={`flex flex-col gap-4 rounded-xl border border-input bg-card p-5 shadow-xs ${className}`}>
    {(title || right) && (
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
        {right}
      </div>
    )}
    {children}
  </section>
);

// How many rows the ranked lists show. The API allows up to 50; anything beyond that is for Query analysis.
export const TOP_CHOICES = [10, 20, 50];
export const DEFAULT_TOP = 20;

export const TopPicker = ({ value, onChange }) => (
  <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
    Show top
    <select
      className="h-8 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    >
      {TOP_CHOICES.map((c) => (
        <option key={c} value={c}>
          {c}
        </option>
      ))}
    </select>
  </label>
);

// A small number tile used inside a panel
export const StatTile = ({ label, value, hint }) => (
  <div className="rounded-lg border border-input p-3">
    <p className="text-xs font-semibold text-muted-foreground">{label}</p>
    <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);
