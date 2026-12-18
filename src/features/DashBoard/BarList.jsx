// A list of horizontal bars, one per answer: name, bar, count and share. Used by several dashboard tabs.
// rows: [{ key, label, count, share }]. The bar is as long as the share, so bars of one list can be compared.
// Long names (stops, localities) wrap onto a second line instead of being cut; hovering a row shows the full name and numbers.
const BarList = ({ title, rows, color = "bg-primary", emptyText = "No answers in this period." }) => (
  <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1">
    <h3 className="mb-1 text-sm font-semibold text-muted-foreground">{title}</h3>
    {rows.length === 0 ? (
      <p className="text-sm text-muted-foreground">{emptyText}</p>
    ) : (
      rows.map((row) => (
        <div
          key={row.key}
          className="-mx-1.5 flex items-center gap-2.5 rounded-md px-1.5 py-1 text-sm transition-colors hover:bg-muted/60"
          title={`${row.label}: ${row.count.toLocaleString("en-IN")} (${row.share}%)`}
        >
          <span className="line-clamp-2 w-[38%] max-w-48 min-w-24 shrink-0 leading-snug break-words">{row.label}</span>
          <div className="h-2.5 min-w-10 flex-1 rounded-full bg-muted">
            <div className={`h-2.5 rounded-full ${color}`} style={{ width: `${Math.min(100, row.share)}%` }} />
          </div>
          <span className="w-12 shrink-0 text-right font-semibold tabular-nums">{row.share}%</span>
          <span className="w-10 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{row.count.toLocaleString("en-IN")}</span>
        </div>
      ))
    )}
  </div>
);

export default BarList;
