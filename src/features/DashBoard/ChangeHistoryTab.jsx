import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, FilePlus2, Pencil, RotateCcw, Undo2 } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { formatIst } from "@/utils/formatDate";
import { getDashboardChangesApi, getDashboardVersionsApi } from "@/Services/dashboardService";
import { ListEnd, LoadingRows, usePages } from "./pagedList";
import { Empty, KpiCard, LINK, MiniBar, Panel, Row, dates, number, routeText, exact } from "./glanceUi";

// Change history tab (RFP 7): new, updated, corrected, superseded and withdrawn records; current versus historical
// requirements. Left: what changed in the dates, each change with WHERE (journey and route) and a way to the requirement.
// Right: every version ever saved, current against the older ones kept, and whether they add up (RFP 10 acceptance).

// The card names are the Overview's, so one number has one name: Updated + Corrected = "Updates / corrections" there.
const TYPES = {
  new: { label: "New", count: "newRequirements", open: { tab: "all", change: "new" }, one: "new survey", many: "new surveys", icon: FilePlus2, tone: "green", title: "Completed surveys", note: "First version", same: "The same number as Completed surveys on the Overview.", tag: "bg-chart-1/15 text-chart-1" },
  update: { label: "Updated", count: "updates", open: { tab: "all", change: "update" }, one: "update", many: "updates", icon: RotateCcw, tone: "blue", title: "Updated", note: "New version by commuter", same: "Updated + Corrected = Updates / corrections on the Overview.", tag: "bg-chart-3/15 text-chart-3" },
  correction: { label: "Corrected", count: "corrections", open: { tab: "all", change: "correction" }, one: "correction", many: "corrections", icon: Pencil, tone: "orange", title: "Corrected", note: "Mistake fixed by commuter", same: "Updated + Corrected = Updates / corrections on the Overview.", tag: "bg-chart-2/15 text-chart-5" },
  withdrawal: { label: "Withdrawn", count: "withdrawals", open: { tab: "withdrawn", change: "withdrawn" }, one: "withdrawal", many: "withdrawals", icon: Undo2, tone: "red", title: "Withdrawals", note: "Taken back by commuter", same: "The same number as Withdrawals on the Overview.", tag: "bg-destructive/10 text-destructive" },
};
const TYPE_KEYS = Object.keys(TYPES);

const TypeTag = ({ type }) => <span className={`shrink-0 rounded px-1.5 py-px text-[11px] font-semibold whitespace-nowrap ${TYPES[type].tag}`}>{TYPES[type].label}</span>;
const journey = (r) => (r.origin || r.destination ? `${r.origin ?? "—"} → ${r.destination ?? "—"}` : null);
const whereText = (r) => [journey(r), r.route && `Route ${routeText(r.route)}`].filter(Boolean).join(" · ") || "No place or route given";
const shortDate = (at) => new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const detail = (r) => `/requirements/${r.requirementId}`;

// Every version ever saved, all time. Superseded and corrected versions are kept inside their requirement's history.
// Each row opens the versions drawer on it; the drawer links to the same list on the Requirements page.
const VERSION_ROWS = [
  { key: "current", label: "Current", sub: "Counted as demand", tip: "The latest valid version of each requirement: the demand counts use only these.", to: "/requirements?range=all", color: "bg-chart-1", tag: "bg-chart-1/15 text-chart-1" },
  { key: "withdrawn", label: "Withdrawn", sub: "Kept, not counted", tip: "Taken back by the commuter. Kept, never counted as demand.", to: "/requirements?tab=withdrawn&range=all", color: "bg-destructive", tag: "bg-destructive/10 text-destructive" },
  { key: "superseded", label: "Replaced by an update or withdrawal", short: "Replaced (update / withdrawal)", sub: "Older version, kept", tip: "Superseded: older versions the commuter replaced with an update, or took back (a withdrawal is saved as a new version). Kept for the record.", to: "/requirements?tab=all&replaced=superseded&range=all", color: "bg-chart-3", tag: "bg-chart-3/15 text-chart-3" },
  { key: "corrected", label: "Replaced by a correction", short: "Replaced (correction)", sub: "Older version, kept", tip: "Corrected: older versions the commuter replaced to fix a mistake. Kept for the record.", to: "/requirements?tab=all&replaced=corrected&range=all", color: "bg-chart-2", tag: "bg-chart-2/15 text-chart-5" },
];
const STATUS = Object.fromEntries(VERSION_ROWS.map((v) => [v.key, v]));
const MADE = { new: "New survey", update: "Update", correction: "Correction", withdrawal: "Withdrawal" };
const share = (count, total) => {
  const p = total ? (100 * count) / total : 0;
  return `${p > 0 && p < 0.1 ? "<0.1" : p.toFixed(1)}%`;
};

const ChangeHistoryTab = ({ data }) => {
  const navigate = useNavigate();
  const [sheet, setSheet] = useState({ type: "all", open: false });
  const open = (type) => () => setSheet({ type, open: true });
  const [versionSheet, setVersionSheet] = useState({ status: "all", open: false });
  const openVersions = (status) => () => setVersionSheet({ status, open: true });
  const { changes, versions, reconciliation, lists, range } = data;
  const when = dates(range);
  // The panel shows changes to requirements already sent (new ones have their own card), so they are not buried
  const EDITS = ["update", "correction", "withdrawal"];
  const latest = EDITS.flatMap((type) => lists[type].map((r) => ({ ...r, type }))).sort((a, b) => new Date(b.at) - new Date(a.at));
  const widest = Math.max(1, ...VERSION_ROWS.map((v) => versions[v.key]));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        {TYPE_KEYS.map((type) => (
          <KpiCard
            key={type}
            icon={TYPES[type].icon}
            tone={TYPES[type].tone}
            title={TYPES[type].title}
            value={changes[TYPES[type].count]}
            note={TYPES[type].note}
            tip={`${when}: ${exact(changes[TYPES[type].count])}. ${TYPES[type].same} Click to see them.`}
            onOpen={open(type)}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Latest changes" tip={`${when}: updates, corrections and withdrawals, newest first. Click one to open the requirement and its versions.`} onAll={open("all")}>
          {latest.length === 0 && <Empty text="No updates, corrections or withdrawals in these dates." />}
          {latest.slice(0, 5).map((r) => (
            <Row
              key={`${r.type}-${r.requirementId}-${r.version}`}
              title={r.requirementId}
              tag={<TypeTag type={r.type} />}
              sub={whereText(r)}
              right={<span className="block text-right text-xs text-muted-foreground tabular-nums">v{r.version} · {shortDate(r.at)}</span>}
              tip={`${TYPES[r.type].label} · ${formatIst(r.at)}${r.reason ? `\nReason: ${r.reason}` : ""}\n${whereText(r)}\nClick to open it.`}
              onClick={() => navigate(detail(r))}
            />
          ))}
        </Panel>

        <Panel
          title="Current and older versions"
          tip="All time: every version ever saved. Nothing is overwritten or deleted."
          extra={
            <span className="flex items-center gap-1.5">
            <span title="Every version ever saved: the dates above do not change these" className="shrink-0 rounded bg-muted px-1.5 py-px text-[11px] font-semibold whitespace-nowrap text-muted-foreground">
              All time
            </span>
            <span
              title={`${exact(reconciliation.requirements)} requirements: ${exact(reconciliation.withCurrentVersion)} have a current version, ${exact(reconciliation.withdrawn)} are withdrawn.${reconciliation.balanced ? "" : ` ${exact(reconciliation.inconsistent)} have neither: the data needs a look.`}`}
              className={`shrink-0 rounded px-1.5 py-px text-[11px] font-semibold whitespace-nowrap ${reconciliation.balanced ? "bg-chart-1/15 text-chart-1" : "bg-destructive/10 text-destructive"}`}
            >
              {reconciliation.balanced ? "Adds up ✓" : `${number(reconciliation.inconsistent)} to check`}
            </span>
            </span>
          }
          onAll={openVersions("all")}
          allCount={versions.total}
        >
          <li className="px-2 pt-1 text-xs text-muted-foreground" title={`${exact(versions.total)} versions of ${exact(reconciliation.requirements)} requirements`}>
            {number(versions.total)} versions of {number(reconciliation.requirements)} requirements
          </li>
          {VERSION_ROWS.map((v) => (
            <Row
              key={v.key}
              title={v.label}
              sub={`${share(versions[v.key], versions.total)} · ${v.sub}`}
              right={<MiniBar count={versions[v.key]} of={versions.total} widest={widest} color={v.color} />}
              tip={`${v.tip}\n${exact(versions[v.key])} of ${exact(versions.total)} versions (${share(versions[v.key], versions.total)}). Click to see them.`}
              onClick={openVersions(v.key)}
            />
          ))}
        </Panel>
      </div>

      <ChangeSheet sheet={sheet} setSheet={setSheet} changes={changes} range={range} when={when} />
      <VersionSheet sheet={versionSheet} setSheet={setVersionSheet} versions={versions} requirements={reconciliation.requirements} />
    </div>
  );
};

// "View all": the changes of one kind (or all), 20 at a time with "Show more", each with where, the reason and a link
// to the requirement. The search looks in every change of the dates (on the server), not only the rows already shown.
const ChangeSheet = ({ sheet, setSheet, changes, range, when }) => {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text]);
  const countOf = (type) => (type === "all" ? TYPE_KEYS.reduce((s, t) => s + changes[TYPES[t].count], 0) : changes[TYPES[type].count]);
  const picked = TYPES[sheet.type];
  const requirementsLink = picked && `/requirements?${new URLSearchParams({ ...picked.open, from: range.from, to: range.to })}`;

  return (
    <Sheet open={sheet.open} onOpenChange={(isOpen) => !isOpen && setSheet((s) => ({ ...s, open: false }))}>
      <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
        <SheetHeader className="border-b border-input/60 pr-12">
          <SheetTitle className="text-base font-semibold">Changes</SheetTitle>
          <SheetDescription>
            {when} · {number(countOf(sheet.type))}
          </SheetDescription>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["all", ...TYPE_KEYS].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSheet((s) => ({ ...s, type }))}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sheet.type === type ? "border-primary bg-primary/10 text-primary" : "border-input text-muted-foreground hover:bg-muted"}`}
              >
                {type === "all" ? "All" : TYPES[type].label} {number(countOf(type))}
              </button>
            ))}
          </div>
          <Input type="text" className="mt-1 h-8" placeholder="Search ID, place, route or reason" value={text} maxLength={60} onChange={(e) => setText(e.target.value)} />
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          {sheet.open && <ChangeList key={`${sheet.type}|${search}`} range={range} type={sheet.type} search={search} />}
          {picked && countOf(sheet.type) > 0 && (
            <p className="mt-3 flex justify-end">
              <Link to={requirementsLink} className={LINK}>
                {countOf(sheet.type) === 1 ? `See this ${picked.one}` : `See all ${number(countOf(sheet.type))} ${picked.many}`} on the Requirements page <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

const ChangeList = ({ range, type, search }) => {
  const list = usePages(getDashboardChangesApi, { from: range.from, to: range.to, type, search: search || undefined });
  if (list.loading && list.rows.length === 0) return <LoadingRows />;
  if (!list.error && list.rows.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">{search ? "No change matches this search." : "No changes to show."}</p>;
  return (
    <div className="flex flex-col gap-2">
      {search && <p className="text-xs text-muted-foreground">{number(list.total)} match the search</p>}
      <ul className="divide-y divide-input/60 rounded-lg border border-input">
        {list.rows.map((r) => (
          <li key={`${r.type}-${r.requirementId}-${r.version}`} className="flex flex-col gap-0.5 px-3 py-2">
            <span className="flex items-center gap-2">
              <span className="text-sm font-medium">{r.requirementId}</span>
              <TypeTag type={r.type} />
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                v{r.version} · {formatIst(r.at)}
              </span>
            </span>
            <span className="text-xs text-muted-foreground">{whereText(r)}</span>
            {r.reason && <span className="text-xs">Reason: {r.reason}</span>}
            <span className="flex justify-end">
              <Link to={detail(r)} className={LINK}>
                Open requirement <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </span>
          </li>
        ))}
      </ul>
      <ListEnd list={list} />
    </div>
  );
};

// "View all" of Current and older versions: every version ever saved (all time), one status or all, 20 at a time with
// "Show more", each with where and a link to the requirement. The search looks in every version (on the server).
const VersionSheet = ({ sheet, setSheet, versions, requirements }) => {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text]);
  const count = versions[sheet.status === "all" ? "total" : sheet.status];
  const picked = STATUS[sheet.status];
  const link = picked ? picked.to : "/requirements?tab=all&range=all";

  return (
    <Sheet open={sheet.open} onOpenChange={(isOpen) => !isOpen && setSheet((s) => ({ ...s, open: false }))}>
      <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
        <SheetHeader className="border-b border-input/60 pr-12">
          <SheetTitle className="text-base font-semibold">Current and older versions</SheetTitle>
          <SheetDescription title={`${exact(versions.total)} versions of ${exact(requirements)} requirements`}>
            All time · {number(versions.total)} versions of {number(requirements)} requirements
          </SheetDescription>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["all", ...VERSION_ROWS.map((v) => v.key)].map((status) => (
              <button
                key={status}
                type="button"
                title={status === "all" ? "Every version ever saved" : STATUS[status].tip}
                onClick={() => setSheet((s) => ({ ...s, status }))}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sheet.status === status ? "border-primary bg-primary/10 text-primary" : "border-input text-muted-foreground hover:bg-muted"}`}
              >
                {status === "all" ? "All" : (STATUS[status].short ?? STATUS[status].label)} {number(versions[status === "all" ? "total" : status])}
              </button>
            ))}
          </div>
          <Input type="text" className="mt-1 h-8" placeholder="Search ID, place, route or reason" value={text} maxLength={60} onChange={(e) => setText(e.target.value)} />
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          {sheet.open && <VersionList key={`${sheet.status}|${search}`} status={sheet.status} search={search} />}
          {count > 0 && (
            <p className="mt-3 flex justify-end">
              <Link to={link} className={LINK}>
                {count === 1 ? "See it" : `See all ${number(count)}`} on the Requirements page <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

const VersionList = ({ status, search }) => {
  const list = usePages(getDashboardVersionsApi, { status, search: search || undefined });
  if (list.loading && list.rows.length === 0) return <LoadingRows />;
  if (!list.error && list.rows.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">{search ? "No version matches this search." : "No versions to show."}</p>;
  return (
    <div className="flex flex-col gap-2">
      {search && <p className="text-xs text-muted-foreground">{number(list.total)} match the search</p>}
      <ul className="divide-y divide-input/60 rounded-lg border border-input">
        {list.rows.map((r) => (
          <li
            key={`${r.requirementId}-${r.version}`}
            title={`${STATUS[r.status].label} · version ${r.version} (${MADE[r.made]})\nSaved ${formatIst(r.savedAt)}${r.withdrawnAt ? `\nWithdrawn ${formatIst(r.withdrawnAt)}` : ""}`}
            className="flex flex-col gap-0.5 px-3 py-2"
          >
            <span className="flex items-center gap-2">
              <span className="text-sm font-medium">{r.requirementId}</span>
              <span className={`shrink-0 rounded px-1.5 py-px text-[11px] font-semibold whitespace-nowrap ${STATUS[r.status].tag}`}>{STATUS[r.status].short ?? STATUS[r.status].label}</span>
              <span className="ml-auto text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                v{r.version} · {MADE[r.made]} · {shortDate(r.withdrawnAt ?? r.savedAt)}
              </span>
            </span>
            <span className="text-xs text-muted-foreground">{whereText(r)}</span>
            {r.reason && <span className="text-xs">{r.withdrawnAt ? "Why withdrawn" : "Reason"}: {r.reason}</span>}
            <span className="flex justify-end">
              <Link to={`${detail(r)}?version=${r.version}`} className={LINK}>
                Open this version <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </span>
          </li>
        ))}
      </ul>
      <ListEnd list={list} />
    </div>
  );
};

export default ChangeHistoryTab;
