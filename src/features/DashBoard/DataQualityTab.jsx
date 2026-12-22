import { useNavigate } from "react-router-dom";
import { CircleAlert, Clock, Database, FileWarning } from "lucide-react";
import { formatIst } from "@/utils/formatDate";
import { Empty, KpiCard, MiniBar, Panel, Row, number, exact } from "./glanceUi";

// Data quality tab (RFP 7): master-data version/status, unknown route/stop, unmapped locality, import errors and stale-data
// warnings. All of it is the data as it is now, not the date range. Answers not in DTC's list lead to the Review queue,
// where an officer matches them; the names typed are listed on the Route and stop tab, so they are not repeated here.

const UNKNOWN = [
  { key: "stops", label: "Stops", review: "/review?category=stop", tip: "Unknown stops: stops commuters typed that are not in DTC's list" },
  { key: "localities", label: "Localities", review: "/review?category=stop", tip: "Unmapped localities: localities and landmarks commuters typed that are not in DTC's list" },
  { key: "routes", label: "Route numbers", review: "/review?category=route", tip: "Unknown routes: route numbers commuters typed that are not in DTC's list" },
];
// "2 waiting · 30 matched · 1 cannot match"
const decisions = (p) => `${number(p.waiting)} waiting · ${number(p.mapped)} matched · ${number(p.cannotMap)} cannot match`;
const MASTER = [
  { key: "stops", label: "Stops" },
  { key: "localities", label: "Localities" },
  { key: "routes", label: "Routes" },
];
const NOW = "Now, not only the dates above";

const DataQualityTab = ({ data }) => {
  const navigate = useNavigate();
  const { masterData: m, unknown } = data;
  const loaded = Boolean(m.lastChangedAt);
  const waitingStops = unknown.stops.waiting + unknown.localities.waiting;
  const widest = Math.max(1, ...UNKNOWN.map((u) => unknown[u.key].waiting + unknown[u.key].mapped + unknown[u.key].cannotMap));
  const staleText = !loaded ? "No master data yet" : m.stale ? "Out of date" : "Up to date";

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <KpiCard
          icon={Database}
          tone="blue"
          title="DTC's list version"
          value={m.version ?? "—"}
          note={loaded ? `${number(m.stops.active)} stops · ${number(m.routes.active)} routes active` : "Not loaded yet"}
          tip={`${NOW}. The master-data version of the newest stop or route change. Click to open Master data.`}
          onOpen={() => navigate("/master-data")}
        />
        <KpiCard
          icon={Clock}
          tone={m.stale ? "red" : "green"}
          title="Is DTC's list current?"
          value={staleText}
          note={loaded ? `Changed ${plural(m.daysOld, "day")} ago · limit ${number(m.staleAfterDays)}` : `Limit ${number(m.staleAfterDays)} days`}
          tip={loaded ? `Stale-data warning. Last change: ${formatIst(m.lastChangedAt)}. Out of date after ${exact(m.staleAfterDays)} days without a change (admin setting).` : "Nothing to check until DTC's master data is loaded."}
          onOpen={() => navigate("/master-data")}
        />
        <KpiCard
          icon={CircleAlert}
          tone="orange"
          title="Waiting to be matched"
          value={waitingStops + unknown.routes.waiting}
          note={`${number(waitingStops)} stops/localities · ${number(unknown.routes.waiting)} routes`}
          tip={`${NOW}: answers not in DTC's list that no officer has matched yet. Click to open the Review queue.`}
          onOpen={() => navigate("/review")}
        />
        <KpiCard
          icon={FileWarning}
          tone="slate"
          title="Import errors"
          value={data.imports ? data.imports.errors : "None yet"}
          note="No import has run"
          tip="The master-data import starts when DTC sends its stop and route list. Its errors will show here."
          onOpen={() => navigate("/master-data")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Not in DTC's list"
          tip={`${NOW}: answers in surveys and complaints that did not match DTC's list, and what officers decided. The names typed are on the Route and stop tab. Click a row to match them in the Review queue.`}
          onAll={() => navigate("/review")}
        >
          {UNKNOWN.map((u) => {
            const p = unknown[u.key];
            const all = p.waiting + p.mapped + p.cannotMap;
            return (
              <Row
                key={u.key}
                title={u.label}
                sub={all ? decisions(p) : "None"}
                right={<MiniBar count={p.waiting} of={all} widest={widest} color="bg-chart-2" />}
                tip={`${u.tip}. ${exact(p.waiting)} of ${exact(all)} still waiting, ${exact(p.mapped)} matched by an officer, ${exact(p.cannotMap)} cannot match.\nClick to open the Review queue.`}
                onClick={() => navigate(u.review)}
              />
            );
          })}
        </Panel>

        <Panel title="DTC's list now" tip={`${NOW}. Master-data status. Inactive entries are retired but kept, never deleted.`} onAll={() => navigate("/master-data")}>
          {!loaded && <Empty text="DTC's master data is not loaded yet." />}
          {loaded &&
            MASTER.map((x) => (
              <Row
                key={x.key}
                title={x.label}
                sub={`${number(m[x.key].inactive)} inactive`}
                right={<span className="block text-right text-sm font-semibold tabular-nums">{number(m[x.key].active)} <span className="text-xs font-normal text-muted-foreground">active</span></span>}
                tip={`${x.label}: ${exact(m[x.key].active)} active, ${exact(m[x.key].inactive)} inactive. Click to open Master data.`}
                onClick={() => navigate("/master-data")}
              />
            ))}
        </Panel>
      </div>

    </div>
  );
};

const plural = (n, word) => `${number(n)} ${n === 1 ? word : `${word}s`}`;

export default DataQualityTab;
