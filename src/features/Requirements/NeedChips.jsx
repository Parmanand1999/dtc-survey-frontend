import { Tooltip } from "@/components/common/Tooltip";
import { formatCount } from "@/utils/formatNumber";

// What each need means, in a few words. The backend sends the needs, their filter and their number (needCounts).
const NEEDS = {
  no_bus: { label: "No bus", says: "say there is no bus for their journey" },
  change_bus: { label: "Change bus", says: "have to change buses" },
  new_route: { label: "New route", says: "asked for a new route" },
  more_frequency: { label: "More frequent", says: "asked for more frequent buses" },
  better_timing: { label: "Better timing", says: "asked for better timing" },
  direct_bus: { label: "Direct bus", says: "asked for a direct bus" },
  stop_not_listed: { label: "Stop not listed", says: "gave a stop that is not in the master data yet" },
};

// The needs above the list. A chip turns its filter on or off; the other filters stay as they are.
// A requirement can have several needs, so the numbers can add up to more than the list.
const NeedChips = ({ needs, params, update }) => {
  if (!needs?.length) return null;
  return (
    <div role="group" aria-label="Needs" className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-semibold text-muted-foreground">Needs</span>
      {needs.map(({ need, filter, value, count }) => {
        const on = params.get(filter) === value;
        const text = NEEDS[need] ?? { label: need, says: `chose ${need}` };
        return (
          <Tooltip key={need} title={`${formatCount(count)} ${count === 1 ? "commuter" : "commuters"} ${text.says}`}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => update({ [filter]: on ? "" : value })}
              className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
                on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-foreground hover:bg-muted"
              }`}
            >
              {text.label}
              <span className={`tabular-nums ${on ? "" : "text-muted-foreground"}`}>{formatCount(count)}</span>
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
};

export default NeedChips;
