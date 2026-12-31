import { useState } from "react";
import { formatIst } from "@/utils/formatDate";
import { STATUS_CHIP, labelFor } from "./requirementLabels";
import { changeValue, fieldLabel } from "./requirementFields";

const TYPE_LABEL = { new: "New", update: "Update", correction: "Correction", withdrawal: "Withdrawal" };
const SHOWN_CHANGES = 2;
// A requirement a commuter keeps updating can have many versions: the newest few show, the rest open on request.
const SHOWN_VERSIONS = 5;

// What this version did, in one or two lines: "Morning travel time: 7–8 AM → 8–9 AM".
function WhatChanged({ version }) {
  if (version.type === "new") return <span>First submission</span>;
  if (version.type === "withdrawal") return <span>Taken back by the commuter, same answers as before</span>;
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

const linkText = (v) =>
  [v.replaces && `replaces v${v.replaces}`, v.replacedBy && `superseded by v${v.replacedBy.version} (${v.replacedBy.type})`].filter(Boolean).join(" · ");

// Every version of the requirement, newest first (RFP 6.2, 6.3), as a timeline. Click one to read its answers; older versions are read-only.
const VersionHistory = ({ versions, selected, onSelect }) => {
  const [all, setAll] = useState(false);
  const long = versions.length > SHOWN_VERSIONS;
  // The version being read always stays in the list, even when it is far down
  const shown = all || !long ? versions : versions.filter((v, i) => i < SHOWN_VERSIONS || v.version === selected);
  return (
    <div className="flex flex-col gap-2">
      <ol className={`relative flex flex-col gap-1.5 border-l-2 border-slate-200 pl-3 ${all && long ? "max-h-[28rem] overflow-y-auto pr-1" : ""}`}>
        {shown.map((v) => {
          const on = v.version === selected;
          const links = linkText(v);
          return (
            <li key={v.version} className="relative">
              <span
                aria-hidden="true"
                className={`absolute top-3.5 -left-[19px] h-2.5 w-2.5 rounded-full border-2 border-white ${on ? "bg-primary" : "bg-slate-300"}`}
              />
              <button
                type="button"
                onClick={() => onSelect(v.version)}
                aria-pressed={on}
                className={`w-full cursor-pointer rounded-lg border px-2.5 py-2 text-left text-sm transition-colors ${
                  on ? "border-2 border-primary bg-primary/5" : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold">
                  v{v.version} · {TYPE_LABEL[v.type] ?? v.type}
                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${STATUS_CHIP[v.status] ?? ""}`}>{labelFor("status", v.status)}</span>
                </span>
                <span className="block text-[11px] text-muted-foreground">{formatIst(v.createdAt)} · commuter on WhatsApp</span>
                <span className="mt-1 block text-xs">
                  <WhatChanged version={v} />
                </span>
                {v.withdrawal && (
                  <span className="mt-1 block text-xs font-medium text-warning-foreground">
                    Withdrawn on {formatIst(v.withdrawal.at)}. Reason: {v.withdrawal.reason ?? "—"}
                  </span>
                )}
                {(!["new", "withdrawal"].includes(v.type) || links) && (
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {[!["new", "withdrawal"].includes(v.type) && `Reason: ${v.changeReason ?? "—"}`, links].filter(Boolean).join(" · ")}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {long && (
        <button type="button" onClick={() => setAll((on) => !on)} className="w-fit cursor-pointer text-xs font-semibold text-primary hover:underline">
          {all ? "Show fewer versions" : `Show all ${versions.length} versions`}
        </button>
      )}
    </div>
  );
};

export default VersionHistory;
