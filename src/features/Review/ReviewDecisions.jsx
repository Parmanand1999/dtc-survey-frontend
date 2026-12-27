import { formatIst } from "@/utils/formatDate";

// Which answer a decision is about. The reason names it: "origin_unmatched" is the starting stop.
const ANSWER = {
  origin_unmatched: "Starting stop",
  destination_unmatched: "Ending stop",
  place_unmatched: "Stop",
  route_unmatched: "Route number",
};

// On a record's page: what an officer decided about its unmatched answers. The answers stay as the citizen gave them.
const ReviewDecisions = ({ decisions }) => {
  if (!decisions?.length) return null;

  return (
    <div role="note" className="rounded-lg bg-info px-3 py-2 text-sm text-info-foreground">
      <p className="font-medium">Reviewed by DTC. The citizen&apos;s answers below are unchanged.</p>
      <ul className="mt-1 flex flex-col gap-0.5">
        {decisions.map((d, i) => (
          // one answer can have two: cannot map, then matched later from the Unclear tab
          <li key={`${d.reason}-${i}`}>
            {ANSWER[d.reason] ?? d.reason}:{" "}
            {d.decision === "mapped" ? (
              <>
                mapped to <strong>{d.mappedName}</strong> <span className="font-mono text-xs">{d.mappedId}</span>
              </>
            ) : (
              "marked cannot map"
            )}
            {d.decidedByName && ` · ${d.decidedByName}`}
            {d.decidedAt && ` · ${formatIst(d.decidedAt)}`}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ReviewDecisions;
