import { labelFor } from "@/features/Requirements/requirementLabels";

const number = (n) => n.toLocaleString("en-IN");
const dash = (value, kind) => (value ? labelFor(kind, value) : "—");

const MAPPING = [
  { key: "matched", label: "Both places in the master list", hint: "Counted by their master place" },
  { key: "unmatched", label: "Not in the master list yet", hint: "Counted by the text typed" },
  { key: "incomplete", label: "Origin or destination missing", hint: "Not part of any pair" },
];

// Origin–destination tab: the busiest pairs, how well they are connected today, and when they travel.
const OriginDestinationTab = ({ data }) => (
  <section className="flex flex-col gap-5 rounded-xl border border-input bg-card p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-base font-semibold">Origin–destination demand</h2>
      <span className="text-xs text-muted-foreground">
        {number(data.distinctPairs)} different pairs from {number(data.total)} current requirements. Shares are out of all current requirements. A to B and B to A are counted apart.
      </span>
    </div>

    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
      {MAPPING.map((m) => (
        <div key={m.key} className="rounded-lg border border-input p-3">
          <p className="text-xs font-semibold text-muted-foreground">{m.label}</p>
          <p className="mt-1 text-xl font-bold">{number(data.mapping[m.key])}</p>
          <p className="text-xs text-muted-foreground">{m.hint}</p>
        </div>
      ))}
    </div>

    {data.pairs.length === 0 ? (
      <p className="text-sm text-muted-foreground">No requirements with both an origin and a destination in this date range.</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-input text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-semibold">#</th>
              <th className="py-2 pr-3 font-semibold">Origin → Destination</th>
              <th className="py-2 pr-3 text-right font-semibold">Requirements</th>
              <th className="py-2 pr-3 text-right font-semibold">Share</th>
              <th className="py-2 pr-3 font-semibold">Direct bus today?</th>
              <th className="py-2 pr-3 font-semibold">Morning</th>
              <th className="py-2 pr-3 font-semibold">Evening</th>
              <th className="py-2 font-semibold">Usually travel</th>
            </tr>
          </thead>
          <tbody>
            {data.pairs.map((p, i) => (
              <tr key={`${p.origin}|${p.destination}|${i}`} className="border-b border-input/60 align-top">
                <td className="py-2 pr-3 text-muted-foreground">{i + 1}</td>
                <td className="py-2 pr-3 font-medium">
                  {p.origin} → {p.destination}
                  {!p.mapped && (
                    <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground" title="At least one place is not in the master list yet">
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
        <p className="mt-2 text-xs text-muted-foreground">
          Showing the {data.pairs.length} busiest pairs. Direct bus shares are out of the citizens on that pair; morning, evening and frequency show the most common answer.
        </p>
      </div>
    )}
  </section>
);

export default OriginDestinationTab;
