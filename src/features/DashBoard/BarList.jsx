// A list of horizontal bars, one per answer: name, bar, count and share. Used by several dashboard tabs.
// rows: [{ key, label, count, share }]. The bar is as long as the share, so bars of one list can be compared.
// outOf (optional): the number of people the shares are out of; each row then reads "3 of 5" with the percent beside it.
// Long names (stops, localities) wrap onto a second line instead of being cut; hovering a row shows the full name and numbers.
const BarList = ({ title, rows, color = "bg-primary", emptyText = "No answers in this period.", outOf }) => (
  <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1">
    <h3 className="mb-1 text-sm font-semibold text-muted-foreground">{title}</h3>
    {rows.length === 0 ? (
      <p className="text-sm text-muted-foreground">{emptyText}</p>
    ) : (
      rows.map((row) => (
        <div
          key={row.key}
          className="-mx-1.5 flex items-center gap-2.5 rounded-md px-1.5 py-1 text-sm transition-colors hover:bg-muted/60"
          title={outOf ? `${row.label}: ${exactCount(row.count)} of ${exactCount(outOf)} (${row.share}%)` : `${row.label}: ${exactCount(row.count)} (${row.share}%)`}
        >
          <span className="line-clamp-2 w-[38%] max-w-48 min-w-24 shrink-0 leading-snug break-words">{row.label}</span>
          <div className="h-2.5 min-w-10 flex-1 rounded-full bg-muted">
            <div className={`h-2.5 rounded-full ${color}`} style={{ width: `${Math.min(100, row.share)}%` }} />
          </div>
          {outOf ? (
            <>
              <span className="w-[4.5rem] shrink-0 text-right font-semibold whitespace-nowrap tabular-nums">
                {formatCount(row.count)} of {formatCount(outOf)}
              </span>
              <span className="min-w-10 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{row.share}%</span>
            </>
          ) : (
            <>
              <span className="w-12 shrink-0 text-right font-semibold tabular-nums">{row.share}%</span>
              <span className="min-w-10 whitespace-nowrap shrink-0 text-right text-xs tabular-nums text-muted-foreground">{formatCount(row.count)}</span>
            </>
          )}
        </div>
      ))
    )}
  </div>
);
import { exactCount, formatCount } from "@/utils/formatNumber";

export default BarList;
