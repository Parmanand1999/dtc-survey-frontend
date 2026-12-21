import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import ExportMenu from "@/components/common/ExportMenu";
import CustomLoader from "@/components/common/CustomLoader";
import { downloadServiceReportApi, getServiceReportApi } from "@/Services/ticketService";
import { downloadErrorMessage, saveFile } from "@/utils/downloadFile";
import { getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { todayIst } from "@/features/DashBoard/dashboardRange";

// A report is a short summary, so the record-list hints ("every record", "the newest 500") do not fit
const REPORT_HINTS = { xlsx: "Easy to read, one sheet per section", csv: "For other software", pdf: "For printing and sharing" };
const monthName = (month) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
const hoursText = (h, none) => (h === null || h === undefined ? none : `${h} h`);

const Card = ({ label, value, note, tone = "" }) => (
  <div className="rounded-lg border border-input p-3">
    <p className="text-xs font-semibold text-muted-foreground">{label}</p>
    <p className={`mt-1 text-xl font-bold ${tone}`}>{value}</p>
    {note && <p className="text-xs text-muted-foreground">{note}</p>}
  </div>
);

const Table = ({ head, rows, empty }) =>
  rows.length === 0 ? (
    <p className="text-sm text-muted-foreground">{empty}</p>
  ) : (
    <div className="max-h-[max(280px,calc(100vh-410px))] overflow-auto rounded-lg border border-input">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead className="sticky top-0 bg-muted">
          <tr className="text-left text-xs text-muted-foreground">
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i} className="border-t border-input first:border-t-0">
              {cells.map((c, j) => (
                <td key={j} className="px-3 py-2 align-top">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

const Two = ({ top, bottom, mono = false, bottomClass = "text-muted-foreground" }) => (
  <span className="block">
    <span className={`block ${mono ? "whitespace-nowrap font-mono text-xs font-semibold" : ""}`}>{top}</span>
    <span className={`block text-xs ${bottomClass}`}>{bottom}</span>
  </span>
);

const LateMark = () => (
  <span title="Not acknowledged within 4 working hours" className="rounded-lg bg-warning px-2 py-0.5 text-xs font-semibold text-warning-foreground">
    Late
  </span>
);

// "Service report" menu page, admin only (RFP 9.4): one month of support tickets (acknowledged within 4 working hours,
// time to resolve) and incidents (DTC notification time, root cause), in tabs, with a download.
const ServiceReport = () => {
  const thisMonth = todayIst().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [tab, setTab] = useState("tickets");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    getServiceReportApi({ month })
      .then((res) => current && setReport(res.data.data))
      .catch((err) => current && setError(err.response ? getErrorMessage(err, "Could not load the service report.") : "Could not reach the server."))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [month]);

  const download = async (format) => {
    setDownloading(true);
    try {
      const res = await downloadServiceReportApi({ month }, format);
      saveFile(res.data, `service-report-${month}.${format}`);
    } catch (err) {
      if (err.response) toast.error(await downloadErrorMessage(err, "Could not download the service report."));
    } finally {
      setDownloading(false);
    }
  };

  const t = report?.tickets;
  const inc = report?.incidents;
  // Late ones first, so they are seen without a second list; otherwise oldest first as the report sends them
  const tickets = t ? [...t.list].sort((a, b) => (b.acknowledgement === "late") - (a.acknowledgement === "late")) : [];
  const tabs = [
    { id: "tickets", label: "Tickets", count: t?.raised },
    { id: "severity", label: "By severity" },
    { id: "incidents", label: "Incidents", count: inc?.total },
  ];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h2 className="text-base font-semibold">
            Monthly service report
            {report && <span className="ml-2 text-sm font-medium text-muted-foreground">{monthName(report.month)}</span>}
          </h2>
          {report && !report.complete && <p className="text-xs text-muted-foreground">This month has not ended: figures so far.</p>}
        </div>
        <input
          type="month"
          aria-label="Month"
          className="h-9 rounded-lg border border-input bg-card px-2 text-sm text-foreground"
          value={month}
          max={thisMonth}
          onChange={(e) => e.target.value && e.target.value <= thisMonth && setMonth(e.target.value)}
        />
        <ExportMenu onExport={download} loading={downloading} disabled={!report} label="Download" variant="default" hints={REPORT_HINTS} />
      </div>

      {loading && !report ? (
        <CustomLoader />
      ) : error && !report ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : report ? (
        <div className={`flex flex-col gap-4 ${loading ? "opacity-60 transition-opacity" : ""}`}>
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
            <Card label="Tickets raised" value={t.raised} note={`${t.openAtMonthEnd} open at month end, with older ones`} />
            <Card
              label={`Acknowledged within ${report.acknowledgeTargetHours} h`}
              value={t.onTimeShare === null ? "—" : `${t.onTimeShare}%`}
              note={`${t.onTime} on time · ${t.late} late${t.waiting ? ` · ${t.waiting} waiting` : ""}`}
              tone={t.late ? "text-amber-700" : ""}
            />
            <Card
              label="Average time to resolve"
              value={hoursText(t.averageHoursToResolve, "—")}
              note={`Acknowledge: ${hoursText(t.averageHoursToAcknowledge, "—")} · working hours`}
            />
            <Card label="Incidents" value={inc.total} note={`${inc.open} open · ${inc.notNotified} not notified to DTC`} tone={inc.notNotified ? "text-amber-700" : ""} />
          </div>

          <div>
            <div role="tablist" aria-label="Report parts" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl bg-muted p-1">
              {tabs.map((item) => {
                const on = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setTab(item.id)}
                    className={`flex h-8 cursor-pointer items-center gap-2 rounded-lg px-3 text-[13px] font-semibold ${on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
                  >
                    {item.label}
                    {item.count !== undefined && (
                      <span className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${on ? "bg-primary/10 text-primary" : "bg-card/70"}`}>{item.count}</span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {tab === "incidents" ? "Time to tell DTC is in clock hours." : "Working hours: Monday to Saturday, 9 AM to 6 PM."}
            </p>
          </div>

          {tab === "tickets" && (
            <Table
              head={["Ticket", "Subject", "Acknowledged in", "Status", "Resolved in"]}
              rows={tickets.map((r) => [
                <Two key="n" mono top={r.ticketNo} bottom={formatIst(r.raisedAt)} />,
                <Two key="s" top={r.subject} bottom={r.severityLabel} bottomClass={r.severity === "critical" ? "font-semibold text-destructive" : "text-muted-foreground"} />,
                <span key="a" className="flex items-center gap-2 whitespace-nowrap">
                  {r.acknowledgedAt ? `${r.hoursToAcknowledge} h` : "Not yet"}
                  {r.acknowledgement === "late" && <LateMark />}
                </span>,
                r.statusLabel,
                hoursText(r.hoursToResolve, "—"),
              ])}
              empty="No tickets were raised this month."
            />
          )}

          {tab === "severity" && (
            <Table
              head={["Severity", "Raised", "On time", "Late", "Resolved", "Avg to acknowledge", "Avg to resolve"]}
              rows={t.bySeverity.map((s) => [s.label, s.raised, s.onTime, s.late, s.resolved, hoursText(s.averageHoursToAcknowledge, "—"), hoursText(s.averageHoursToResolve, "—")])}
              empty=""
            />
          )}

          {tab === "incidents" && (
            <Table
              head={["Incident", "What happened", "DTC notified", "Status"]}
              rows={inc.list.map((r) => [
                <Two key="i" top={r.typeLabel} bottom={formatIst(r.startedAt)} />,
                <Two key="w" top={r.description} bottom={`Root cause: ${r.rootCause ?? "not written"}`} />,
                r.notifiedAt ? (
                  <Two key="n" top={formatIst(r.notifiedAt)} bottom={`after ${r.hoursToNotify} h`} />
                ) : (
                  <span key="n" className="font-semibold text-amber-700">Not yet</span>
                ),
                r.status === "open" ? "Open" : "Closed",
              ])}
              empty="No incidents this month."
            />
          )}
        </div>
      ) : null}
    </section>
  );
};

export default ServiceReport;
