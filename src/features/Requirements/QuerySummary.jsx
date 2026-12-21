import { X } from "lucide-react";
import { TABLE_BOX } from "@/features/DashBoard/dashboardUi";
import { QUERY_GROUPS } from "./QueryPanel";
import { labelFor } from "./requirementLabels";
import { formatCount } from "@/utils/formatNumber";

// "Occupation" -> "occupation", but a word like DTC keeps its capitals
const headingName = (label) => label.split(" ").map((w) => (w === w.toUpperCase() ? w : w.toLowerCase())).join(" ");

// The table "Summary by ..." above the list: how many matching requirements gave each answer, with a bar for the share.
// Up to 100 rows (the API's limit); a long summary scrolls inside its box with the header in view.
const QuerySummary = ({ groupBy, rows, total, onClose }) => {
  const group = QUERY_GROUPS.find((g) => g.key === groupBy);
  if (!group) return null;

  const nameOf = (row) => {
    if (row.value === null) return "Not answered";
    if (group.place) return row.label ?? row.value;
    return group.kind === "route" ? row.value : labelFor(group.kind, row.value);
  };
  // The longest bar fills the column, so small differences are still visible
  const peak = Math.max(1, ...rows.map((r) => r.share));
  const several = groupBy === "improvement"; // a citizen can choose more than one

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Summary by {headingName(group.label)}</h3>
          <p className="text-xs text-muted-foreground">
            {formatCount(total)} matching requirements
            {several ? ". A citizen can choose more than one improvement, so the shares can add up to more than 100%." : ", split by their answer."}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the summary"
            title="Close the summary"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No requirements match these filters.</p>
      ) : (
        <div className={`${TABLE_BOX} max-h-80`}>
          <table className="w-full min-w-[460px] border-collapse text-left">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="pr-3 font-semibold">{group.label}</th>
                <th className="w-[40%] pr-3 font-semibold">
                  <span className="sr-only">Share as a bar</span>
                </th>
                <th className="pr-3 text-right font-semibold">Requirements</th>
                <th className="text-right font-semibold">Share</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.value ?? "none"} className="border-t border-input/60">
                  <td className={`py-2 pr-3 ${row.value === null ? "text-muted-foreground" : ""}`}>{nameOf(row)}</td>
                  <td className="py-2 pr-3">
                    <div className="h-2 rounded-full bg-muted">
                      <div className={`h-2 rounded-full ${row.value === null ? "bg-muted-foreground/40" : "bg-primary"}`} style={{ width: `${(row.share / peak) * 100}%` }} />
                    </div>
                  </td>
                  <td className="py-2 pr-3 text-right font-semibold">{formatCount(row.count)}</td>
                  <td className="py-2 text-right">{row.share}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default QuerySummary;
