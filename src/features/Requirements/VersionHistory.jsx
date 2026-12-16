import { formatIst } from "@/utils/formatDate";
import { STATUS_CHIP, labelFor } from "./requirementLabels";
import { changeValue, fieldLabel } from "./requirementFields";

const TYPE_LABEL = { new: "New", update: "Update", correction: "Correction" };
const SHOWN_CHANGES = 2;

// What this version did, in one or two lines: "Morning travel time: 7–8 AM → 8–9 AM".
function WhatChanged({ version }) {
  if (version.type === "new") return <span>First submission</span>;
  if (!version.changes.length) return <span>Saved again with the same answers</span>;
  return (
    <>
      {version.changes.slice(0, SHOWN_CHANGES).map((c) => (
        <span key={c.field} className="block">
          {fieldLabel(c.field)}: {changeValue(c.field, c.from)} → {changeValue(c.field, c.to)}
        </span>
      ))}
      {version.changes.length > SHOWN_CHANGES && (
        <span className="block text-muted-foreground">+ {version.changes.length - SHOWN_CHANGES} more (highlighted in the answers)</span>
      )}
    </>
  );
}

// Every version of the requirement, newest first (RFP 6.2, 6.3). Click one to read its answers; older versions are read-only.
const VersionHistory = ({ versions, selected, onSelect }) => (
  <ol className="flex flex-col gap-2">
    {versions.map((v) => {
      const on = v.version === selected;
      return (
        <li key={v.version}>
          <button
            type="button"
            onClick={() => onSelect(v.version)}
            aria-pressed={on}
            className={`w-full cursor-pointer rounded-lg border p-3 text-left text-sm transition-colors ${
              on ? "border-2 border-primary bg-primary/5" : "border-slate-200 hover:bg-slate-50"
            }`}
          >
            <span className="flex flex-wrap items-center gap-2 font-semibold">
              v{v.version} · {TYPE_LABEL[v.type] ?? v.type}
              <span className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${STATUS_CHIP[v.status] ?? ""}`}>{labelFor("status", v.status)}</span>
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">{formatIst(v.createdAt)} · commuter on WhatsApp</span>
            <span className="mt-1 block text-xs">
              <WhatChanged version={v} />
            </span>
            {v.type !== "new" && <span className="mt-1 block text-xs text-muted-foreground">Reason given: {v.changeReason ?? "—"}</span>}
            {v.withdrawal && (
              <span className="mt-1 block text-xs font-medium text-warning-foreground">
                Withdrawn on {formatIst(v.withdrawal.at)}. Reason: {v.withdrawal.reason ?? "—"}
              </span>
            )}
            {(v.replaces || v.replacedBy) && (
              <span className="mt-1 block text-xs text-muted-foreground">
                {[v.replaces && `replaces v${v.replaces}`, v.replacedBy && `superseded by v${v.replacedBy.version} (${v.replacedBy.type})`].filter(Boolean).join(" · ")}
              </span>
            )}
          </button>
        </li>
      );
    })}
  </ol>
);

export default VersionHistory;
