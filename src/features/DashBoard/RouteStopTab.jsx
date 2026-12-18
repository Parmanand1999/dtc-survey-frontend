import { categoryLabel } from "@/features/Issues/issueLabels";
import { labelFor } from "@/features/Requirements/requirementLabels";
import { RatingChip, RatingLegend } from "@/components/common/StarRating";
import BarList from "./BarList";
import { Panel, StatTile, TABLE_BOX, TopPicker } from "./dashboardUi";

const number = (n) => n.toLocaleString("en-IN");
const RATING_COLUMNS = [
  ["punctuality", "Punctuality"],
  ["cleanliness", "Cleanliness"],
  ["crew", "Crew"],
  ["safety", "Safety"],
];

const NotMapped = ({ title }) => (
  <span className="ml-2 whitespace-nowrap rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground" title={title}>
    not mapped
  </span>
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
// One card per question, and long lists scroll inside their own box.
const RouteStopTab = ({ data, top, onTop }) => (
  <div className="flex flex-col gap-4">
    <Panel
      title="Routes, stops and localities"
      hint={`From ${number(data.total)} current requirements. Ratings are what commuters said, not a finding about a route.`}
      right={<TopPicker value={top} onChange={onTop} />}
    >
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
        <StatTile label="Named a route" value={number(data.routeSummary.withRoute)} hint={`${number(data.routeSummary.distinctRoutes)} different routes`} />
        <StatTile label="Route not known" value={number(data.routeSummary.routeNotKnown)} hint="Not counted against any route" />
        <StatTile label="Different stops and localities" value={number(data.distinctPlaces)} hint="As origin or destination" />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">Most named routes</h3>
          <RatingLegend />
        </div>
        {data.routes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No requirement names a route in this date range.</p>
        ) : (
          <>
            <div className={TABLE_BOX}>
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th className="pr-3 font-semibold">Route</th>
                    <th className="pr-3 text-right font-semibold">Requirements</th>
                    {RATING_COLUMNS.map(([key, label]) => (
                      <th key={key} className="pr-3 text-right font-semibold">{label}</th>
                    ))}
                    <th className="pr-3 text-right font-semibold">Issue reports</th>
                    <th className="text-right font-semibold">Late bus</th>
                  </tr>
                </thead>
                <tbody>
                  {data.routes.map((r) => (
                    <tr key={r.route} className="border-t border-input/60">
                      <td className="py-2 pr-3 font-medium">
                        {r.route}
                        {!r.mapped && <NotMapped title="Not in the master list yet; waiting in the review queue" />}
                      </td>
                      <td className="py-2 pr-3 text-right font-semibold">{number(r.count)}</td>
                      {RATING_COLUMNS.map(([key]) => (
                        <td key={key} className="py-2 pr-3 text-right">
                          <RatingChip value={r.ratings[key].average} title={`${r.ratings[key].rated} rated`} />
                        </td>
                      ))}
                      <td className="py-2 pr-3 text-right">{number(r.issueReports)}</td>
                      <td className="py-2 text-right">{number(r.lateBusReports)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              Showing {data.routes.length} of {number(data.routeSummary.distinctRoutes)} routes. Ratings are averages out of 5 from the commuters who rated; "—" means nobody on that route rated it. Issue reports are counted on their own.
            </p>
          </>
        )}
      </div>
    </Panel>

    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="Most named stops and localities" hint={`Showing ${data.places.length} of ${number(data.distinctPlaces)}.`}>
        {data.places.length === 0 ? (
          <p className="text-sm text-muted-foreground">No origin or destination in this date range.</p>
        ) : (
          <div className={TABLE_BOX}>
            <table className="w-full min-w-[420px] text-left">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="pr-3 font-semibold">#</th>
                  <th className="pr-3 font-semibold">Stop or locality</th>
                  <th className="pr-3 text-right font-semibold">As origin</th>
                  <th className="pr-3 text-right font-semibold">As destination</th>
                  <th className="text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.places.map((p, i) => (
                  <tr key={`${p.name}-${i}`} className="border-t border-input/60">
                    <td className="py-2 pr-3 text-muted-foreground">{i + 1}</td>
                    <td className="py-2 pr-3 font-medium">
                      {p.name}
                      {p.type && <span className="ml-2 text-xs font-normal text-muted-foreground">{labelFor("placeType", p.type)}</span>}
                      {!p.mapped && <NotMapped title="At least one mention is not in the master list yet" />}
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
      </Panel>

      <Panel title="Is there a bus for the journey?" hint={`${number(data.connectivity.notGiven)} did not answer.`}>
        {/* A plain block: BarList sizes itself for a row, and would stretch tall in this column */}
        <div>
          <BarList
            title="All current requirements"
            rows={data.connectivity.counts.map((c) => ({ key: c.value, label: labelFor("connectivity", c.value), count: c.count, share: percent(c.count, data.total) }))}
            color="bg-chart-2"
          />
        </div>
        {data.connectivity.pairs.length > 0 && (
          <div className={TABLE_BOX}>
            <table className="w-full min-w-[420px] text-left">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="pr-3 font-semibold">Journey without a direct bus</th>
                  <th className="pr-3 text-right font-semibold">Need to change bus</th>
                  <th className="text-right font-semibold">No bus available</th>
                </tr>
              </thead>
              <tbody>
                {data.connectivity.pairs.map((p) => (
                  <tr key={`${p.origin}-${p.destination}`} className="border-t border-input/60">
                    <td className="py-2 pr-3 font-medium">
                      {p.origin} → {p.destination}
                    </td>
                    <td className="py-2 pr-3 text-right">{number(p.changeBus)}</td>
                    <td className="py-2 text-right">{number(p.noBus)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>

    <Panel
      title="Routes to review (from citizens' feedback)"
      hint={`Listed when a rating is ${data.reviewRule.rating} of 5 or less from at least ${data.reviewRule.minimum} people, or the route has at least ${data.reviewRule.minimum} issue reports. This is a feedback signal, not a finding about the route.`}
    >
      {data.reviewRoutes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No route meets this in the date range.</p>
      ) : (
        <ul className="flex max-h-[28rem] flex-col divide-y divide-input/60 overflow-auto rounded-lg border border-input">
          {data.reviewRoutes.map((route) => (
            <li key={route.route} className="flex flex-wrap gap-x-3 px-3 py-2 text-sm hover:bg-muted/50">
              <span className="min-w-20 font-semibold">Route {route.route}</span>
              <span className="text-muted-foreground">{reviewText(route)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>

    <Panel title="Reasons">
      <div className="grid gap-6 md:grid-cols-2">
        <BarList
          title="Reason categories: issue reports"
          rows={data.reasons.issueCategories.map((c) => ({
            key: c.category ?? "none",
            label: c.category ? categoryLabel(c.category) : "Not given",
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
    </Panel>
  </div>
);

export default RouteStopTab;
