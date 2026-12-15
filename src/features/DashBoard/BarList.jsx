// A list of horizontal bars, one per answer: name, bar, count and share. Used by several dashboard tabs.
// rows: [{ key, label, count, share }]. The bar is as long as the share, so bars of one list can be compared.
const BarList = ({ title, rows, color = "bg-primary", emptyText = "No answers in this period." }) => (
  <div className="flex min-w-0 flex-1 basis-72 flex-col gap-2">
    <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>
    {rows.length === 0 ? (
      <p className="text-sm text-muted-foreground">{emptyText}</p>
    ) : (
      rows.map((row) => (
        <div key={row.key} className="flex items-center gap-2.5 text-sm" title={`${row.label}: ${row.count.toLocaleString("en-IN")} (${row.share}%)`}>
          <span className="w-28 shrink-0 truncate">{row.label}</span>
          <div className="h-2.5 min-w-10 flex-1 rounded bg-muted">
            <div className={`h-2.5 rounded ${color}`} style={{ width: `${Math.min(100, row.share)}%` }} />
          </div>
          <span className="w-11 shrink-0 text-right font-semibold">{row.share}%</span>
          <span className="w-10 shrink-0 text-right text-xs text-muted-foreground">{row.count.toLocaleString("en-IN")}</span>
        </div>
      ))
    )}
  </div>
);

export default BarList;
