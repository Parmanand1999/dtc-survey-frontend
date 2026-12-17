import { QUERY_GROUPS } from "./QueryPanel";
import { labelFor } from "./requirementLabels";

// "Occupation" -> "occupation", but a word like DTC keeps its capitals
const headingName = (label) => label.split(" ").map((w) => (w === w.toUpperCase() ? w : w.toLowerCase())).join(" ");

// The table "Summary by ..." above the list: how many matching requirements gave each answer.
const QuerySummary = ({ groupBy, rows, total }) => {
  const group = QUERY_GROUPS.find((g) => g.key === groupBy);
  if (!group) return null;

  const nameOf = (row) => {
    if (row.value === null) return "Not answered";
    if (group.place) return row.label ?? row.value;
    return group.kind === "route" ? row.value : labelFor(group.kind, row.value);
  };

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-input bg-card p-4">
      <h3 className="text-sm font-semibold">Summary by {headingName(group.label)}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No requirements match these filters.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-sm">
            <thead>
              <tr className="bg-muted/40 text-left text-xs text-muted-foreground">
                <th className="px-3 py-2 font-semibold">{group.label}</th>
                <th className="px-3 py-2 text-right font-semibold">Requirements</th>
                <th className="px-3 py-2 text-right font-semibold">Share</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.value ?? "none"} className="border-t border-border">
                  <td className="px-3 py-2">{nameOf(row)}</td>
                  <td className="px-3 py-2 text-right font-semibold">{row.count.toLocaleString("en-IN")}</td>
                  <td className="px-3 py-2 text-right">{row.share}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {total.toLocaleString("en-IN")} matching{" "}
        {groupBy === "improvement" ? "requirements. A citizen can choose more than one improvement, so the shares can add up to more than 100%." : "requirements in all."}
      </p>
    </section>
  );
};

export default QuerySummary;
