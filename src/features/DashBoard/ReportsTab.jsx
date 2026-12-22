import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarRange, CircleAlert, Download, Inbox } from "lucide-react";
import { toast } from "react-toastify";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import ExportMenu from "@/components/common/ExportMenu";
import CustomLoader from "@/components/common/CustomLoader";
import { downloadErrorMessage, saveFile } from "@/utils/downloadFile";
import useAuth from "@/hooks/useAuth";
import { PERMISSIONS } from "@/constants/permissions";
import { downloadDashboardReportApi, getDashboardDownloadLogApi, getDashboardReportApi } from "@/Services/dashboardService";
import { getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { categoryLabel, formatHours } from "@/features/Issues/issueLabels";
import { todayIst } from "./dashboardRange";
import { Empty, KpiCard, LINK, Panel, Row, day, ends, number, plural } from "./glanceUi";

// Reports tab (RFP 7): daily, weekly and monthly reports, the controlled download (Excel, CSV or PDF; only with the export
// permission, and every download is logged first) and the download log. It has its own period, so the dates above do not apply.
// The report is made from the same numbers as the other tabs; every row leads to the records behind it.

const PERIODS = [
  { value: "daily", label: "Daily", tip: "One day" },
  { value: "weekly", label: "Weekly", tip: "Monday to Sunday" },
  { value: "monthly", label: "Monthly", tip: "The calendar month" },
];
const REPORT_HINTS = { xlsx: "Easy to read, one sheet per section", csv: "For other software", pdf: "For printing and sharing" };
const RATING_NAMES = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew behaviour", safety: "Safety" };
const KPI_NAMES = [
  ["validSubmissions", "Valid submissions"],
  ["newRequirements", "Completed surveys"],
  ["currentRequirements", "Current active requirements"],
  ["updatesAndCorrections", "Updates / corrections"],
  ["withdrawals", "Withdrawals"],
  ["issueReports", "Issue reports"],
  ["openIssues", "Open issues"],
];

const query = (params) => new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== "")).toString();
const periodText = (range) => (range.from === range.to ? day(range.from, true) : `${day(range.from)} – ${day(range.to, true)}`);
const Arrow = () => <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />;
// "7 commuters asked · 1 overcrowding complaint" and "Bus was late 3 · Overcrowding 2", as on the Overview
const busText = (r) => [r.asked > 0 && plural(r.asked, "commuter asked", "commuters asked"), r.overcrowding > 0 && plural(r.overcrowding, "overcrowding complaint", "overcrowding complaints")].filter(Boolean).join(" · ");
const reasonName = (category) => (category ? categoryLabel(category) : "Reason not given");
const reasonsText = (reasons) => reasons.map((x) => `${reasonName(x.category)} ${number(x.count)}`).join(" · ");
const Count = ({ n, unit }) => (
  <span className="block text-right text-sm font-semibold tabular-nums">
    {number(n)} {unit && <span className="text-xs font-normal text-muted-foreground">{unit}</span>}
  </span>
);

// Where each part of the report leads: the records of the same period
const linksFor = (range) => ({
  answers: (params) => `/requirements?${query({ ...params, from: range.from, to: range.to })}`,
  issues: (params) => `/issues?${query({ ...params, range: "custom", from: range.from, to: range.to })}`,
});

const ReportsTab = ({ data: initialLog }) => {
  const navigate = useNavigate();
  const { can } = useAuth();
  const [period, setPeriod] = useState("weekly");
  const [date, setDate] = useState(todayIst());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [log, setLog] = useState(initialLog);
  const [downloading, setDownloading] = useState(false);
  const [sheet, setSheet] = useState(null); // "report" | "log"

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    getDashboardReportApi({ period, date })
      .then((res) => current && setReport(res.data.data))
      .catch((err) => current && setError(err.response ? getErrorMessage(err, "Could not load the report.") : "Could not reach the server."))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [period, date]);

  const download = async (format) => {
    setDownloading(true);
    try {
      const res = await downloadDashboardReportApi({ period, date }, format);
      saveFile(res.data, `report-${period}-${report.range.from}${report.range.from === report.range.to ? "" : `-to-${report.range.to}`}.${format}`);
      getDashboardDownloadLogApi().then((r) => setLog(r.data.data)).catch(() => {});
    } catch (err) {
      if (err.response) toast.error(await downloadErrorMessage(err, "Could not download the report."));
    } finally {
      setDownloading(false);
    }
  };

  const periodName = PERIODS.find((p) => p.value === period).label;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Report" className="flex rounded-lg border border-input bg-card p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              title={p.tip}
              aria-pressed={period === p.value}
              onClick={() => setPeriod(p.value)}
              className={`cursor-pointer rounded-md px-3 py-1 text-sm ${period === p.value ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <input
          type="date"
          aria-label="Any day in the period"
          title="Any day in the period"
          className="h-8 rounded-lg border border-input bg-card px-2 text-sm"
          value={date}
          max={todayIst()}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
        {can(PERMISSIONS.EXPORT_CREATE) && (
          <div className="ml-auto">
            <ExportMenu onExport={download} loading={downloading} disabled={!report} label="Download" variant="default" hints={REPORT_HINTS} />
          </div>
        )}
      </div>

      {loading && !report ? (
        <CustomLoader />
      ) : error && !report ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : report ? (
        <div className={`flex flex-col gap-3 ${loading ? "opacity-60 transition-opacity" : ""}`}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              icon={CalendarRange}
              tone={report.complete ? "green" : "orange"}
              title={`${periodName} report`}
              value={periodText(report.range)}
              note={report.complete ? "Complete" : "So far: the period has not ended"}
              tip={`Made ${formatIst(report.generatedAt)}. Click to see the whole report.`}
              onOpen={() => setSheet("report")}
            />
            <KpiCard
              icon={Inbox}
              tone="blue"
              title="Valid submissions"
              value={report.kpis.validSubmissions}
              note={`${number(report.kpis.newRequirements)} surveys · ${number(report.kpis.issueReports)} complaints`}
              tip="Completed surveys, updates, corrections and complaints in this period (withdrawals are counted on their own). Click to see the whole report."
              onOpen={() => setSheet("report")}
            />
            <KpiCard
              icon={CircleAlert}
              tone={report.issues.open ? "red" : "green"}
              title="Still open"
              value={report.issues.open}
              note={`of ${plural(report.issues.total, "complaint", "complaints")}`}
              tip="Complaints of this period that are not closed yet. Click to open them."
              onOpen={() => navigate(linksFor(report.range).issues({ tab: "open" }))}
            />
            <KpiCard
              icon={Download}
              tone="slate"
              title="Downloads"
              value={log.length}
              note={log[0] ? `Last ${formatIst(log[0].at)}` : "None yet"}
              tip="Every download is logged before the file is made. Admins see everyone's, officers their own (the latest 20)."
              onOpen={() => setSheet("log")}
            />
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Panel title="In this report" tip={`${periodName} report, ${periodText(report.range)}: the top of each part. View all shows the whole report, as in the file.`} onAll={() => setSheet("report")}>
              <ReportRows report={report} navigate={navigate} />
            </Panel>
            <Panel title="Download log" tip="Every download from the portal (reports, requirements, complaints, query results, audit log): who, when and what. The latest 20." onAll={() => setSheet("log")} allCount={log.length}>
              {log.length === 0 ? (
                <Empty text="Nothing downloaded yet." />
              ) : (
                log.slice(0, 6).map((e, i) => (
                  <Row
                    key={`${e.at}-${i}`}
                    title={<><strong>{e.userName ?? "—"}</strong> · {e.actionLabel}</>}
                    sub={e.detail}
                    right={<span className="block text-right text-xs text-muted-foreground tabular-nums">{formatIst(e.at)}</span>}
                    tip={`${formatIst(e.at)} · ${e.userName ?? "—"} · ${e.actionLabel}${e.detail ? ` · ${e.detail}` : ""}`}
                    onClick={() => setSheet("log")}
                  />
                ))
              )}
            </Panel>
          </div>
        </div>
      ) : null}

      {report && <ReportSheet open={sheet === "report"} onClose={() => setSheet(null)} report={report} periodName={periodName} />}
      <LogSheet open={sheet === "log"} onClose={() => setSheet(null)} log={log} canSeeAudit={can(PERMISSIONS.AUDIT_VIEW)} />
    </div>
  );
};

// The top of each part, one row each, every row opening its records
const ReportRows = ({ report, navigate }) => {
  const link = linksFor(report.range);
  const bus = report.routes.moreBuses.rows[0];
  const most = report.routes.mostComplaints.rows[0];
  const pair = report.topPairs[0];
  const route = report.topRoutes[0];
  const place = report.topPlaces[0];
  const rated = report.ratings.filter((r) => r.average != null);
  const lowest = rated.length ? rated.reduce((a, b) => (b.average < a.average ? b : a)) : null;
  const reason = report.issues.topCategories[0];
  const rows = [
    bus && {
      title: <><span className="text-muted-foreground">More buses asked:</span> <strong>{bus.route}</strong></>,
      sub: busText(bus),
      right: <Count n={bus.total} />,
      tip: `Route ${bus.route}${ends(bus) ? ` (${ends(bus)})` : ""}: ${busText(bus)}. The top route, as on the Overview. Click to open them.`,
      to: bus.asked > 0 ? link.answers({ route: bus.route, improvement: "more_frequency" }) : link.issues({ route: bus.route, category: "overcrowding" }),
    },
    most && {
      title: <><span className="text-muted-foreground">Most complaints:</span> <strong>{most.route}</strong></>,
      sub: reasonsText(most.reasons),
      right: <Count n={most.count} unit="complaints" />,
      tip: `Route ${most.route}${ends(most) ? ` (${ends(most)})` : ""}: ${most.count} complaints (${reasonsText(most.reasons)}). Click to open them.`,
      to: link.issues({ route: most.route }),
    },
    pair && {
      title: <><span className="text-muted-foreground">Busiest journey:</span> {pair.origin ?? "Not given"} → {pair.destination ?? "Not given"}</>,
      right: <Count n={pair.count} unit="commuters" />,
      tip: `${pair.count} commuters asked for this journey (${pair.share}%). Click to open them.`,
      to: link.answers({ origin: pair.originValue, destination: pair.destinationValue }),
    },
    route && {
      title: <><span className="text-muted-foreground">Route chosen most:</span> <strong>{route.route}</strong></>,
      sub: ends(route) || "Not in DTC's route list",
      right: <Count n={route.count} unit="commuters" />,
      tip: `Route ${route.route}: chosen by ${route.count} commuters. Click to open them.`,
      to: link.answers({ route: route.route }),
    },
    place && {
      title: <><span className="text-muted-foreground">Place chosen most:</span> {place.name}</>,
      right: <Count n={place.total} unit="times" />,
      tip: `${place.name}: chosen ${place.total} times as a start or an end. Click to open their answers.`,
      to: link.answers({ stop: place.value }),
    },
    lowest && {
      title: <><span className="text-muted-foreground">Lowest rating:</span> {RATING_NAMES[lowest.category]}</>,
      sub: `${plural(lowest.rated, "commuter", "commuters")} rated`,
      right: <Count n={lowest.average} unit="of 5" />,
      tip: `${RATING_NAMES[lowest.category]}: ${lowest.average} of 5 from ${lowest.rated} commuters. Click to see the answers by stars.`,
      to: link.answers({ groupBy: lowest.category }),
    },
    reason && {
      title: <><span className="text-muted-foreground">Top complaint:</span> {reason.category ? categoryLabel(reason.category) : "No category"}</>,
      right: <Count n={reason.count} unit="complaints" />,
      tip: "Click to open these complaints.",
      to: link.issues({ category: reason.category ?? undefined }),
    },
    {
      title: <span className="text-muted-foreground">Waiting in Review queue</span>,
      sub: `${plural(report.dataQuality.routesNotInMaster, "route", "routes")} not in DTC's list`,
      right: <Count n={report.dataQuality.waitingForReview} unit="answers" />,
      tip: "Answers of this period that did not match DTC's list. Click to map them.",
      to: "/review",
    },
  ].filter(Boolean);
  if (rows.length === 1 && report.kpis.validSubmissions === 0) return <Empty text="Nothing came in this period." />;
  return rows.map((r, i) => <Row key={i} title={r.title} sub={r.sub} right={r.right} tip={r.tip} onClick={() => navigate(r.to)} />);
};

const SheetPart = ({ title, children }) => (
  <section className="rounded-lg border border-input px-3 py-2.5">
    <h3 className="mb-1 text-sm font-semibold">{title}</h3>
    <ul className="flex flex-col gap-1 text-sm">{children}</ul>
  </section>
);
const Line = ({ name, value, to, linkText }) => (
  <li className="flex items-baseline justify-between gap-3">
    <span className="min-w-0 truncate">{name}</span>
    <span className="flex shrink-0 items-baseline gap-3 tabular-nums">
      {value != null && <strong>{value}</strong>}
      {to && (
        <Link to={to} className={LINK}>
          {linkText} <Arrow />
        </Link>
      )}
    </span>
  </li>
);
const None = () => <li className="text-muted-foreground">None in this period.</li>;

// "View all": the whole report, the same parts as the file, each line opening its records
const ReportSheet = ({ open, onClose, report, periodName }) => {
  const link = linksFor(report.range);
  const { issues } = report;
  const { moreBuses, mostComplaints } = report.routes;
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
        <SheetHeader className="border-b border-input/60 pr-12">
          <SheetTitle className="text-base font-semibold">
            {periodName} report · {periodText(report.range)}
          </SheetTitle>
          <SheetDescription>{report.complete ? "Complete period" : "So far: the period has not ended"} · made {formatIst(report.generatedAt)}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
          <SheetPart title="Key figures">
            {KPI_NAMES.map(([key, name]) => (
              <Line key={key} name={name} value={number(report.kpis[key])} />
            ))}
          </SheetPart>
          <SheetPart title="Routes where commuters ask for more buses">
            {moreBuses.rows.length === 0 ? <None /> : moreBuses.rows.map((r) => (
              <li key={r.route} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate" title={ends(r)}>
                  <strong>{r.route}</strong> <span className="text-xs text-muted-foreground">{ends(r) || "Not in DTC's list"}</span>
                </span>
                <span className="flex shrink-0 gap-3">
                  {r.asked > 0 && <Link to={link.answers({ route: r.route, improvement: "more_frequency" })} className={LINK}>{number(r.asked)} asked <Arrow /></Link>}
                  {r.overcrowding > 0 && <Link to={link.issues({ route: r.route, category: "overcrowding" })} className={LINK}>{number(r.overcrowding)} overcrowding <Arrow /></Link>}
                </span>
              </li>
            ))}
          </SheetPart>
          <SheetPart title="Routes with most complaints">
            {mostComplaints.rows.length === 0 ? <None /> : mostComplaints.rows.map((r) => (
              <li key={r.route} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate" title={`${ends(r)} · ${reasonsText(r.reasons)}`}>
                  <strong>{r.route}</strong> <span className="text-xs text-muted-foreground">{reasonsText(r.reasons)}</span>
                </span>
                <Link to={link.issues({ route: r.route })} className={`shrink-0 ${LINK}`}>{plural(r.count, "complaint", "complaints")} <Arrow /></Link>
              </li>
            ))}
          </SheetPart>
          <SheetPart title="Busiest journeys">
            {report.topPairs.length === 0 ? <None /> : report.topPairs.map((p, i) => (
              <Line key={i} name={`${p.origin ?? "Not given"} → ${p.destination ?? "Not given"}`} to={link.answers({ origin: p.originValue, destination: p.destinationValue })} linkText={`${number(p.count)} commuters`} />
            ))}
          </SheetPart>
          <SheetPart title="Routes chosen">
            {report.topRoutes.length === 0 ? <None /> : report.topRoutes.map((r) => (
              <li key={r.route} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate" title={ends(r)}>
                  <strong>{r.route}</strong> <span className="text-xs text-muted-foreground">{ends(r) || "Not in DTC's list"} · punctuality {r.punctuality ?? "not rated"}</span>
                </span>
                <Link to={link.answers({ route: r.route })} className={`shrink-0 ${LINK}`}>{number(r.count)} commuters <Arrow /></Link>
              </li>
            ))}
          </SheetPart>
          <SheetPart title="Stops and places chosen">
            {report.topPlaces.length === 0 ? <None /> : report.topPlaces.map((p) => (
              <Line key={p.value} name={p.name} to={link.answers({ stop: p.value })} linkText={`${number(p.total)} times`} />
            ))}
          </SheetPart>
          <SheetPart title="Ratings (out of 5)">
            {report.ratings.map((r) => (
              <Line key={r.category} name={`${RATING_NAMES[r.category]}: ${r.average ?? "not rated"}`} to={r.rated ? link.answers({ groupBy: r.category }) : null} linkText={`${number(r.rated)} rated`} />
            ))}
          </SheetPart>
          <SheetPart title="Complaints">
            <Line name="Complaints" to={link.issues({})} linkText={number(issues.total)} />
            <Line name="Still open" to={link.issues({ tab: "open" })} linkText={number(issues.open)} />
            <Line name="Median handling time" value={issues.medianHandlingHours == null ? "None handled yet" : formatHours(issues.medianHandlingHours)} />
            {issues.topCategories.map((c) => (
              <Line key={c.category ?? "none"} name={c.category ? categoryLabel(c.category) : "No category"} to={link.issues({ category: c.category ?? undefined })} linkText={number(c.count)} />
            ))}
          </SheetPart>
          <SheetPart title="Data quality">
            <Line name="Waiting in Review queue" to="/review" linkText={number(report.dataQuality.waitingForReview)} />
            <Line name="Routes not in DTC's list" to="/review?category=route" linkText={number(report.dataQuality.routesNotInMaster)} />
          </SheetPart>
        </div>
      </SheetContent>
    </Sheet>
  );
};

// "View all": the latest 20 downloads; an admin can open the full export history in the audit log
const LogSheet = ({ open, onClose, log, canSeeAudit }) => (
  <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
      <SheetHeader className="border-b border-input/60 pr-12">
        <SheetTitle className="text-base font-semibold">Download log</SheetTitle>
        <SheetDescription>{canSeeAudit ? "Everyone's latest 20 downloads" : "Your latest 20 downloads"}</SheetDescription>
      </SheetHeader>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-4">
        {log.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Nothing downloaded yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-input/60">
            {log.map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate"><strong>{e.userName ?? "—"}</strong> · {e.actionLabel}</span>
                  {e.detail && <span className="block truncate text-xs text-muted-foreground">{e.detail}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatIst(e.at)}</span>
              </li>
            ))}
          </ul>
        )}
        {canSeeAudit && (
          <Link to="/admin/audit-log?category=export&period=" className={`self-end ${LINK}`}>
            All exports in Audit log <Arrow />
          </Link>
        )}
      </div>
    </SheetContent>
  </Sheet>
);

export default ReportsTab;
