import { X } from "lucide-react";
import { TABLE_BOX } from "@/features/DashBoard/dashboardUi";
import { ISSUE_STATUS, categoryLabel } from "./issueLabels";
import { exactCount, formatCount } from "@/utils/formatNumber";

// "Summarise by" on the Issues screen (RFP 7: query results in summary form). The same issues as the list below
// (tab, search, filters, dates), counted by one field. Click a row to narrow the list to it.
export const ISSUE_GROUPS = [
  { key: "category", label: "Reason", empty: "No reason given", name: (v) => categoryLabel(v), filter: (v) => ({ category: v }) },
  { key: "route", label: "Route", empty: "No route given", name: (v) => `Route ${v}`, filter: (v) => ({ route: v ?? "unknown" }) },
  { key: "stop", label: "Stop", empty: "No stop given", name: (v, row) => row.label ?? v, filter: (v, row) => ({ search: row.label ?? v }) },
  { key: "status", label: "Status", empty: "No status", name: (v) => ISSUE_STATUS[v]?.label ?? v, filter: (v) => ({ tab: v }) },
];

const IssueSummary = ({ groupBy, rows, total, onPick, onClose }) => {
  const group = ISSUE_GROUPS.find((g) => g.key === groupBy);
  if (!group) return null;
  const peak = Math.max(1, ...rows.map((r) => r.share));
  const nameOf = (row) => (row.value === null ? group.empty : group.name(row.value, row));
  // A stop without a name cannot be searched for, so its row only shows the count
  const canPick = (row) => !(group.key === "stop" && row.value === null) && !(group.key === "category" && row.value === null);

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Summary by {group.label.toLowerCase()}</h3>
          <p className="text-xs text-muted-foreground">{formatCount(total)} matching issues · click a row to list them</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the summary"
          title="Close the summary"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No issues match these filters.</p>
      ) : (
        <div className={`${TABLE_BOX} max-h-80`}>
          <table className="w-full min-w-[460px] border-collapse text-left">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="pr-3 font-semibold">{group.label}</th>
                <th className="w-[40%] pr-3 font-semibold">
                  <span className="sr-only">Share as a bar</span>
                </th>
                <th className="pr-3 text-right font-semibold">Issues</th>
                <th className="text-right font-semibold">Share</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.value ?? "none"}
                  onClick={canPick(row) ? () => onPick(group.filter(row.value, row)) : undefined}
                  title={canPick(row) ? `List these ${exactCount(row.count)} issues` : undefined}
                  className={`border-t border-input/60 ${canPick(row) ? "cursor-pointer hover:bg-muted/60" : ""}`}
                >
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

export default IssueSummary;
