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
const REPORT_HINTS = { xlsx: "Readable words, sheet per section", csv: "Saved codes, for other systems", pdf: "For printing and sharing" };
const ACK_LABELS = { on_time: "On time", late: "Late", waiting: "Within 4 hours so far" };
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
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="bg-muted/50 text-left text-xs text-muted-foreground">
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i} className="border-t border-input">
              {cells.map((c, j) => (
                <td key={j} className="px-3 py-2 align-top">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

// "Service report" menu page, admin only (RFP 9.4): one month of support tickets (acknowledged within 4 working hours,
// time to resolve) and incidents (DTC notification time, root cause), with a download.
const ServiceReport = () => {
  const thisMonth = todayIst().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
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

  return (
    <section className="flex flex-col gap-5 rounded-xl border border-input bg-card p-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <h2 className="text-base font-semibold">Monthly service report</h2>
          <p className="max-w-xl text-xs text-muted-foreground">
            Support tickets and incidents of one month, for DTC (RFP 9). Working hours count only Monday to Saturday, 9 AM
            to 6 PM (Indian time). Incident notification time is in clock hours.
          </p>
        </div>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Month
          <input
            type="month"
            className="h-9 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
            value={month}
            max={thisMonth}
            onChange={(e) => e.target.value && e.target.value <= thisMonth && setMonth(e.target.value)}
          />
        </label>
        <ExportMenu onExport={download} loading={downloading} disabled={!report} label="Download" variant="default" hints={REPORT_HINTS} />
      </div>

      {loading && !report ? (
        <CustomLoader />
      ) : error && !report ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : report ? (
        <div className={`flex flex-col gap-5 ${loading ? "opacity-60 transition-opacity" : ""}`}>
          <div>
            <h3 className="text-sm font-semibold">{monthName(report.month)}</h3>
            <p className="text-xs text-muted-foreground">
              {report.complete ? "Complete month." : "This month has not ended yet: figures so far."} Made {formatIst(report.generatedAt)}.
            </p>
          </div>

          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
            <Card label="Tickets raised" value={t.raised} />
            <Card
              label={`Acknowledged within ${report.acknowledgeTargetHours} h`}
              value={t.onTimeShare === null ? "—" : `${t.onTimeShare}%`}
              note={`${t.onTime} on time · ${t.late} late${t.waiting ? ` · ${t.waiting} waiting` : ""}`}
              tone={t.late ? "text-amber-700" : ""}
            />
            <Card label="Average time to acknowledge" value={hoursText(t.averageHoursToAcknowledge, "—")} note="Working hours" />
            <Card label="Average time to resolve" value={hoursText(t.averageHoursToResolve, "—")} note="Working hours" />
            <Card label="Resolved in the month" value={t.resolvedInMonth} note="Any raise date" />
            <Card label="Open at month end" value={t.openAtMonthEnd} note="Including older tickets" />
            <Card label="Incidents" value={inc.total} note={`${inc.open} open · ${inc.notNotified} not notified to DTC`} tone={inc.notNotified ? "text-amber-700" : ""} />
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="text-sm font-semibold text-muted-foreground">By severity</h4>
            <Table
              head={["Severity", "Raised", "On time", "Late", "Resolved", "Avg to acknowledge", "Avg to resolve"]}
              rows={t.bySeverity.map((s) => [s.label, s.raised, s.onTime, s.late, s.resolved, hoursText(s.averageHoursToAcknowledge, "—"), hoursText(s.averageHoursToResolve, "—")])}
              empty=""
            />
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="text-sm font-semibold text-muted-foreground">Late acknowledgements</h4>
            <Table
              head={["Ticket", "Subject", "Severity", "Raised", "Acknowledged", "Working hours"]}
              rows={t.lateTickets.map((r) => [
                <span key="n" className="font-mono">{r.ticketNo}</span>,
                r.subject,
                r.severityLabel,
                formatIst(r.raisedAt),
                r.acknowledgedAt ? formatIst(r.acknowledgedAt) : <span key="a" className="font-semibold text-amber-700">Not yet</span>,
                `${r.hoursToAcknowledge} h`,
              ])}
              empty="No late acknowledgements this month."
            />
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="text-sm font-semibold text-muted-foreground">Tickets raised this month</h4>
            <Table
              head={["Ticket", "Subject", "Severity", "Raised", "Acknowledgement", "Status", "Time to resolve"]}
              rows={t.list.map((r) => [
                <span key="n" className="font-mono">{r.ticketNo}</span>,
                r.subject,
                r.severityLabel,
                formatIst(r.raisedAt),
                `${ACK_LABELS[r.acknowledgement]} (${r.hoursToAcknowledge} h)`,
                r.statusLabel,
                hoursText(r.hoursToResolve, "Not resolved"),
              ])}
              empty="No tickets were raised this month."
            />
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="text-sm font-semibold text-muted-foreground">Incidents</h4>
            <Table
              head={["Started", "Type", "What happened", "DTC notified", "Root cause", "Status"]}
              rows={inc.list.map((r) => [
                formatIst(r.startedAt),
                r.typeLabel,
                r.description,
                r.notifiedAt ? `${formatIst(r.notifiedAt)} (${r.hoursToNotify} h)` : <span key="n" className="font-semibold text-amber-700">Not yet</span>,
                r.rootCause ?? <span key="r" className="text-muted-foreground">Not written</span>,
                r.status === "open" ? "Open" : "Closed",
              ])}
              empty="No incidents this month."
            />
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default ServiceReport;
