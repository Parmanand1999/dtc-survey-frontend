import { labelFor } from "@/features/Requirements/requirementLabels";
import { StatTile, TABLE_BOX, TopPicker } from "./dashboardUi";

const number = (n) => n.toLocaleString("en-IN");
const dash = (value, kind) => (value ? labelFor(kind, value) : "—");

const MAPPING = [
  { key: "matched", label: "Both places in the master list", hint: "Counted by their master place" },
  { key: "unmatched", label: "Not in the master list yet", hint: "Counted by the text typed" },
  { key: "incomplete", label: "Origin or destination missing", hint: "Not part of any pair" },
];

// Origin–destination tab: the busiest pairs, how well they are connected today, and when they travel.
const OriginDestinationTab = ({ data, top, onTop }) => (
  <section className="flex flex-col gap-5 rounded-xl border border-input bg-card p-5 shadow-xs">
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h2 className="text-base font-semibold">Origin–destination demand</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {number(data.distinctPairs)} different pairs from {number(data.total)} current requirements. Shares are out of all current requirements. A to B and B to A are counted apart.
        </p>
      </div>
      <TopPicker value={top} onChange={onTop} />
    </div>

    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
      {MAPPING.map((m) => (
        <StatTile key={m.key} label={m.label} value={number(data.mapping[m.key])} hint={m.hint} />
      ))}
    </div>

    {data.pairs.length === 0 ? (
      <p className="text-sm text-muted-foreground">No requirements with both an origin and a destination in this date range.</p>
    ) : (
      <>
      <div className={TABLE_BOX}>
        <table className="w-full min-w-[820px] text-left">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th className="pr-3 font-semibold">#</th>
              <th className="pr-3 font-semibold">Origin → Destination</th>
              <th className="pr-3 text-right font-semibold">Requirements</th>
              <th className="pr-3 text-right font-semibold">Share</th>
              <th className="pr-3 font-semibold">Bus for the journey</th>
              <th className="pr-3 font-semibold">Morning</th>
              <th className="pr-3 font-semibold">Evening</th>
              <th className="font-semibold">Usually travel</th>
            </tr>
          </thead>
          <tbody>
            {data.pairs.map((p, i) => (
              <tr key={`${p.origin}|${p.destination}|${i}`} className="border-t border-input/60 align-top">
                <td className="py-2 pr-3 text-muted-foreground">{i + 1}</td>
                <td className="py-2 pr-3 font-medium">
                  {p.origin} → {p.destination}
                  {!p.mapped && (
                    <span className="ml-2 whitespace-nowrap rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground" title="At least one place is not in the master list yet">
                      not mapped
                    </span>
                  )}
                </td>
                <td className="py-2 pr-3 text-right font-semibold">{number(p.count)}</td>
                <td className="py-2 pr-3 text-right">{p.share}%</td>
                <td className="py-2 pr-3">
                  {p.connectivity.length === 0
                    ? "—"
                    : p.connectivity.map((c) => (
                        <div key={c.value} className="whitespace-nowrap text-xs">
                          {labelFor("connectivity", c.value)}: <span className="font-semibold">{c.share}%</span>
                        </div>
                      ))}
                </td>
                <td className="py-2 pr-3">{dash(p.peakMorningBand, "band")}</td>
                <td className="py-2 pr-3">{dash(p.peakEveningBand, "band")}</td>
                <td className="py-2">{dash(p.commonFrequency, "journeyFrequency")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Showing the {data.pairs.length} busiest of {number(data.distinctPairs)} pairs. Bus shares are out of the citizens on that pair; morning, evening and frequency show the most common answer.
      </p>
      </>
    )}
  </section>
);

export default OriginDestinationTab;
