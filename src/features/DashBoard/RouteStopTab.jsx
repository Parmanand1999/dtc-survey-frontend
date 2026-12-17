import { categoryLabel } from "@/features/Issues/issueLabels";
import { labelFor } from "@/features/Requirements/requirementLabels";
import BarList from "./BarList";

const number = (n) => n.toLocaleString("en-IN");
const RATING_COLUMNS = [
  ["punctuality", "Punctuality"],
  ["cleanliness", "Cleanliness"],
  ["crew", "Crew"],
  ["safety", "Safety"],
];

const Card = ({ label, value, hint }) => (
  <div className="rounded-lg border border-input p-3">
    <p className="text-xs font-semibold text-muted-foreground">{label}</p>
    <p className="mt-1 text-xl font-bold">{value}</p>
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

// "Punctuality 2.1 (14 ratings) · 8 issue reports, mostly Bus was late"
const reviewText = (route) => {
  const parts = route.lowRatings.map(
    (r) => `${RATING_COLUMNS.find(([key]) => key === r.rating)?.[1] ?? r.rating} ${r.average} of 5 (${number(r.rated)} ratings)`,
  );
  if (route.issueReports) {
    const mostly = route.topCategory ? `, mostly ${categoryLabel(route.topCategory)}` : "";
    parts.push(`${number(route.issueReports)} issue ${route.issueReports === 1 ? "report" : "reports"}${mostly}`);
  }
  return parts.join(" · ");
};

const percent = (count, total) => (total ? Math.round((count * 1000) / total) / 10 : 0);

// Route and stop tab: the routes and places citizens name most. Ratings are their feedback, not findings about a route.
const RouteStopTab = ({ data }) => (
  <section className="flex flex-col gap-6 rounded-xl border border-input bg-card p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-base font-semibold">Routes, stops and localities</h2>
      <span className="text-xs text-muted-foreground">From {number(data.total)} current requirements. Ratings are what commuters said, not a finding about a route.</span>
    </div>

    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
      <Card label="Named a route" value={number(data.routeSummary.withRoute)} hint={`${number(data.routeSummary.distinctRoutes)} different routes`} />
      <Card label="Route not known" value={number(data.routeSummary.routeNotKnown)} hint="Not counted against any route" />
      <Card label="Different stops and localities" value={number(data.distinctPlaces)} hint="As origin or destination" />
    </div>

    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted-foreground">Most named routes</h3>
      {data.routes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No requirement names a route in this date range.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-input text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">Route</th>
                <th className="py-2 pr-3 text-right font-semibold">Requirements</th>
                {RATING_COLUMNS.map(([key, label]) => (
                  <th key={key} className="py-2 pr-3 text-right font-semibold">{label}</th>
                ))}
                <th className="py-2 pr-3 text-right font-semibold">Issue reports</th>
                <th className="py-2 text-right font-semibold">Late bus</th>
              </tr>
            </thead>
            <tbody>
              {data.routes.map((r) => (
                <tr key={r.route} className="border-b border-input/60">
                  <td className="py-2 pr-3 font-medium">
                    {r.route}
                    {!r.mapped && (
                      <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground" title="Not in the master list yet; waiting in the review queue">
                        not mapped
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-3 text-right font-semibold">{number(r.count)}</td>
                  {RATING_COLUMNS.map(([key]) => (
                    <td key={key} className="py-2 pr-3 text-right" title={`${r.ratings[key].rated} rated`}>
                      {r.ratings[key].average ?? "—"}
                    </td>
                  ))}
                  <td className="py-2 pr-3 text-right">{number(r.issueReports)}</td>
                  <td className="py-2 text-right">{number(r.lateBusReports)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">Ratings are averages out of 5 from the commuters who rated; "—" means nobody on that route rated it. Issue reports are counted on their own.</p>
        </div>
      )}
    </div>

    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted-foreground">Most named stops and localities</h3>
      {data.places.length === 0 ? (
        <p className="text-sm text-muted-foreground">No origin or destination in this date range.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-input text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">#</th>
                <th className="py-2 pr-3 font-semibold">Stop or locality</th>
                <th className="py-2 pr-3 text-right font-semibold">As origin</th>
                <th className="py-2 pr-3 text-right font-semibold">As destination</th>
                <th className="py-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.places.map((p, i) => (
                <tr key={`${p.name}-${i}`} className="border-b border-input/60">
                  <td className="py-2 pr-3 text-muted-foreground">{i + 1}</td>
                  <td className="py-2 pr-3 font-medium">
                    {p.name}
                    {p.type && <span className="ml-2 text-xs font-normal text-muted-foreground">{labelFor("placeType", p.type)}</span>}
                    {!p.mapped && (
                      <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground" title="At least one mention is not in the master list yet">
                        not mapped
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-3 text-right">{number(p.asOrigin)}</td>
                  <td className="py-2 pr-3 text-right">{number(p.asDestination)}</td>
                  <td className="py-2 text-right font-semibold">{number(p.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted-foreground">Routes to review (from citizens&apos; feedback)</h3>
      <p className="text-xs text-muted-foreground">
        Listed when a rating is {data.reviewRule.rating} of 5 or less from at least {data.reviewRule.minimum} people, or the route has at
        least {data.reviewRule.minimum} issue reports. This is a feedback signal, not a finding about the route.
      </p>
      {data.reviewRoutes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No route meets this in the date range.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-input/60 rounded-lg border border-input">
          {data.reviewRoutes.map((route) => (
            <li key={route.route} className="flex flex-wrap gap-x-3 px-3 py-2 text-sm">
              <span className="min-w-20 font-semibold">{route.route}</span>
              <span className="text-muted-foreground">{reviewText(route)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>

    <div className="flex flex-col gap-2">
      {/* A plain block: BarList sizes itself for a row, and would stretch tall in this column */}
      <div>
        <BarList
          title="Connectivity: is there a direct bus?"
          rows={data.connectivity.counts.map((c) => ({ key: c.value, label: labelFor("connectivity", c.value), count: c.count, share: percent(c.count, data.total) }))}
          color="bg-chart-2"
        />
      </div>
      <p className="text-xs text-muted-foreground">{number(data.connectivity.notGiven)} did not answer.</p>
      {data.connectivity.pairs.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-input text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">Journey without a direct bus</th>
                <th className="py-2 pr-3 text-right font-semibold">No direct bus</th>
                <th className="py-2 text-right font-semibold">Change needed</th>
              </tr>
            </thead>
            <tbody>
              {data.connectivity.pairs.map((p) => (
                <tr key={`${p.origin}-${p.destination}`} className="border-b border-input/60">
                  <td className="py-2 pr-3 font-medium">
                    {p.origin} → {p.destination}
                  </td>
                  <td className="py-2 pr-3 text-right">{number(p.noDirect)}</td>
                  <td className="py-2 text-right">{number(p.changeNeeded)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    <div className="grid gap-6 md:grid-cols-2">
      <BarList
        title="Reason categories: issue reports"
        rows={data.reasons.issueCategories.map((c) => ({ key: c.category ?? "none", label: c.category ? categoryLabel(c.category) : "Not given",
          count: c.count,
          share: percent(c.count, data.reasons.issueCategories.reduce((sum, x) => sum + x.count, 0)),
        }))}
        color="bg-chart-4"
      />
      <BarList
        title="Improvements asked for (one person can pick several)"
        rows={data.reasons.improvements.map((c) => ({ key: c.value, label: labelFor("improvement", c.value), count: c.count, share: percent(c.count, data.total) }))}
        color="bg-chart-1"
      />
    </div>
  </section>
);

export default RouteStopTab;
