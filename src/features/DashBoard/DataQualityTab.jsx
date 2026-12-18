import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert, Clock, Database, FileWarning } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatIst } from "@/utils/formatDate";
import { Empty, KpiCard, LINK, MiniBar, Panel, Row, number } from "./glanceUi";

// Data quality tab (RFP 7): master-data version/status, unknown route/stop, unmapped locality, import errors and stale-data
// warnings. All of it is the data as it is now, not the date range. Unknown answers lead to the Review queue, where an
// officer maps them; master data leads to the Master data page.

const UNKNOWN = [
  { key: "stops", label: "Unknown stops", review: "/review?category=stop", tip: "Stops commuters typed that are not in DTC's list" },
  { key: "localities", label: "Unmapped localities", review: "/review?category=stop", tip: "Localities and landmarks commuters typed that are not in DTC's list" },
  { key: "routes", label: "Unknown routes", review: "/review?category=route", tip: "Route numbers commuters gave that are not in DTC's list" },
];
const MASTER = [
  { key: "stops", label: "Stops" },
  { key: "localities", label: "Localities" },
  { key: "routes", label: "Routes" },
];
const NOW = "Now, not only the dates above";

const DataQualityTab = ({ data }) => {
  const navigate = useNavigate();
  const [sheetOpen, setSheetOpen] = useState(false);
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
          title="Master-data version"
          value={m.version ?? "—"}
          note={loaded ? `${number(m.stops.active)} stops · ${number(m.routes.active)} routes active` : "Not loaded yet"}
          tip={`${NOW}. The version of the newest stop or route change.`}
          onOpen={() => navigate("/master-data")}
        />
        <KpiCard
          icon={Clock}
          tone={m.stale ? "red" : "green"}
          title="Stale-data warning"
          value={staleText}
          note={loaded ? `Changed ${plural(m.daysOld, "day")} ago · limit ${number(m.staleAfterDays)}` : `Limit ${number(m.staleAfterDays)} days`}
          tip={loaded ? `Last change: ${formatIst(m.lastChangedAt)}. Out of date after ${number(m.staleAfterDays)} days without a change (admin setting).` : "Nothing to check until DTC's master data is loaded."}
          onOpen={() => navigate("/master-data")}
        />
        <KpiCard
          icon={CircleAlert}
          tone="orange"
          title="Waiting to be mapped"
          value={number(waitingStops + unknown.routes.waiting)}
          note={`${number(waitingStops)} stops/localities · ${number(unknown.routes.waiting)} routes`}
          tip={`${NOW}: answers not in DTC's list, waiting in the Review queue. Click to open it.`}
          onOpen={() => navigate("/review")}
        />
        <KpiCard
          icon={FileWarning}
          tone="slate"
          title="Import errors"
          value={data.imports ? number(data.imports.errors) : "None yet"}
          note="No import has run"
          tip="The master-data import starts when DTC sends its stop and route list. Its errors will show here."
          onOpen={() => navigate("/master-data")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Unknown routes and stops" tip={`${NOW}: answers in requirements and issue reports that did not match DTC's list. Click a row to map them in the Review queue.`} onAll={() => setSheetOpen(true)}>
          {UNKNOWN.map((u) => {
            const p = unknown[u.key];
            const all = p.waiting + p.mapped + p.cannotMap;
            return (
              <Row
                key={u.key}
                title={u.label}
                sub={p.top.length ? `Most: ${p.top[0].name} (${number(p.top[0].waiting)})` : all ? "None waiting" : "None"}
                right={<MiniBar count={p.waiting} of={all} widest={widest} color="bg-chart-2" />}
                tip={`${u.tip}. ${number(p.waiting)} waiting, ${number(p.mapped)} mapped, ${number(p.cannotMap)} cannot map.\nClick to open the Review queue.`}
                onClick={() => navigate(u.review)}
              />
            );
          })}
        </Panel>

        <Panel title="Master-data status" tip={`${NOW}. Inactive entries are retired but kept, never deleted.`} onAll={() => navigate("/master-data")}>
          {!loaded && <Empty text="DTC's master data is not loaded yet." />}
          {loaded &&
            MASTER.map((x) => (
              <Row
                key={x.key}
                title={x.label}
                sub={`${number(m[x.key].inactive)} inactive`}
                right={<span className="block text-right text-sm font-semibold tabular-nums">{number(m[x.key].active)} <span className="text-xs font-normal text-muted-foreground">active</span></span>}
                tip={`${x.label}: ${number(m[x.key].active)} active, ${number(m[x.key].inactive)} inactive. Click to open Master data.`}
                onClick={() => navigate("/master-data")}
              />
            ))}
        </Panel>
      </div>

      <UnknownSheet open={sheetOpen} onClose={() => setSheetOpen(false)} unknown={unknown} />
    </div>
  );
};

const plural = (n, word) => `${number(n)} ${n === 1 ? word : `${word}s`}`;

// "View all": each kind with its decisions and the names waiting most, each kind opening the Review queue
const UnknownSheet = ({ open, onClose, unknown }) => (
  <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
      <SheetHeader className="border-b border-input/60 pr-12">
        <SheetTitle className="text-base font-semibold">Unknown routes and stops</SheetTitle>
        <SheetDescription>{NOW}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        {UNKNOWN.map((u) => {
          const p = unknown[u.key];
          return (
            <section key={u.key} className="rounded-lg border border-input px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold" title={u.tip}>
                  {u.label}
                </h3>
                <span className="text-xs text-muted-foreground tabular-nums">
                  <strong className="text-sm text-foreground">{number(p.waiting)}</strong> waiting · {number(p.mapped)} mapped · {number(p.cannotMap)} cannot map
                </span>
              </div>
              {p.top.length > 0 && (
                <ul className="mt-1.5 flex flex-col gap-0.5">
                  {p.top.map((t) => (
                    <li key={t.name} className="flex justify-between gap-3 text-xs">
                      <span className="truncate">{u.key === "routes" ? `Route ${t.name}` : t.name}</span>
                      <span className="shrink-0 text-muted-foreground tabular-nums">{number(t.waiting)} waiting</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-1.5 flex justify-end">
                <Link to={u.review} className={LINK}>
                  Map in Review queue <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>
          );
        })}
      </div>
    </SheetContent>
  </Sheet>
);

export default DataQualityTab;
