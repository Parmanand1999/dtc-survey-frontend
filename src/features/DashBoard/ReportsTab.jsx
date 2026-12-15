import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "react-toastify";
import CustomLoader from "@/components/common/CustomLoader";
import { DateField } from "@/components/common/ListFilters";
import useAuth from "@/hooks/useAuth";
import { PERMISSIONS } from "@/constants/permissions";
import { downloadDashboardReportApi, getDashboardDownloadLogApi, getDashboardReportApi } from "@/Services/dashboardService";
import { getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { categoryLabel, formatHours } from "@/features/Issues/issueLabels";
import { labelFor } from "@/features/Requirements/requirementLabels";
import { todayIst } from "./dashboardRange";

const number = (n) => n.toLocaleString("en-IN");
const PERIODS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly (Monday to Sunday)" },
  { value: "monthly", label: "Monthly" },
];

const KPI_LABELS = [
  ["validSubmissions", "Valid submissions"],
  ["newRequirements", "New requirements"],
  ["currentRequirements", "Current requirements"],
  ["updatesAndCorrections", "Updates and corrections"],
  ["withdrawals", "Withdrawals"],
  ["issueReports", "Issue reports"],
  ["openIssues", "Open issues"],
];

// With a file download an error comes back as a Blob: read the message out of it
async function messageFrom(error) {
  const data = error.response?.data;
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text())?.error?.message ?? null;
    } catch {
      return null;
    }
  }
  return getErrorMessage(error, null);
}

const Section = ({ title, children }) => (
  <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
    <h4 className="text-sm font-semibold text-muted-foreground">{title}</h4>
    {children}
  </div>
);

// Reports tab: a daily, weekly or monthly report made from the same numbers as the other tabs, a CSV download, and the download log.
// It has its own period, so the date range above does not apply here.
const ReportsTab = ({ data: initialLog }) => {
  const { can } = useAuth();
  const [period, setPeriod] = useState("weekly");
  const [date, setDate] = useState(todayIst());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [log, setLog] = useState(initialLog);
  const [downloading, setDownloading] = useState(false);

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

  const download = async () => {
    setDownloading(true);
    try {
      const res = await downloadDashboardReportApi({ period, date });
      const url = URL.createObjectURL(new Blob([res.data], { type: "text/csv" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `report-${period}-${report.range.from}${report.range.from === report.range.to ? "" : `-to-${report.range.to}`}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      getDashboardDownloadLogApi().then((r) => setLog(r.data.data)).catch(() => {});
    } catch (err) {
      if (err.response) toast.error((await messageFrom(err)) ?? "Could not download the report.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="flex flex-col gap-6 rounded-xl border border-input bg-card p-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Report
          <select className="h-9 min-w-52 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </label>
        <DateField label="Any day in the period" value={date} max={todayIst()} onChange={(v) => v && setDate(v)} />
        {can(PERMISSIONS.EXPORT_CREATE) && (
          <button
            type="button"
            onClick={download}
            disabled={downloading || !report}
            className="ml-auto inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> {downloading ? "Preparing..." : "Download CSV"}
          </button>
        )}
      </div>

      {loading && !report ? (
        <CustomLoader />
      ) : error && !report ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : report ? (
        <div className={`flex flex-col gap-5 ${loading ? "opacity-60 transition-opacity" : ""}`}>
          <div>
            <h2 className="text-base font-semibold">
              {PERIODS.find((p) => p.value === report.period)?.label.split(" ")[0]} report: {report.range.from === report.range.to ? report.range.from : `${report.range.from} to ${report.range.to}`}
            </h2>
            <p className="text-xs text-muted-foreground">
              {report.complete ? "Complete period." : "This period has not ended yet: the report is so far."} Made {formatIst(report.generatedAt)}.
            </p>
          </div>

          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))" }}>
            {KPI_LABELS.map(([key, label]) => (
              <div key={key} className="rounded-lg border border-input p-3">
                <p className="text-xs font-semibold text-muted-foreground">{label}</p>
                <p className="mt-1 text-xl font-bold">{number(report.kpis[key])}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <Section title="Busiest origin–destination pairs">
              {report.topPairs.length === 0 ? <p className="text-muted-foreground">None in this period.</p> : report.topPairs.map((p, i) => (
                <p key={i}>{p.origin} → {p.destination}: <span className="font-semibold">{number(p.count)}</span> ({p.share}%)</p>
              ))}
            </Section>
            <Section title="Most named routes">
              {report.topRoutes.length === 0 ? <p className="text-muted-foreground">None in this period.</p> : report.topRoutes.map((r) => (
                <p key={r.route}>Route {r.route}: <span className="font-semibold">{number(r.count)}</span> · punctuality {r.punctuality ?? "not rated"}</p>
              ))}
            </Section>
            <Section title="Most named stops and localities">
              {report.topPlaces.length === 0 ? <p className="text-muted-foreground">None in this period.</p> : report.topPlaces.map((p, i) => (
                <p key={i}>{p.name}: <span className="font-semibold">{number(p.total)}</span></p>
              ))}
            </Section>
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <Section title="Average ratings (out of 5)">
              {report.ratings.map((r) => (
                <p key={r.category}>{labelFor("rating", r.category)}: <span className="font-semibold">{r.average ?? "not rated"}</span> ({number(r.rated)} rated)</p>
              ))}
            </Section>
            <Section title="Issues">
              <p>Received: <span className="font-semibold">{number(report.issues.total)}</span> · open: <span className="font-semibold">{number(report.issues.open)}</span></p>
              <p>Median handling time: <span className="font-semibold">{report.issues.medianHandlingHours === null ? "none handled yet" : formatHours(report.issues.medianHandlingHours)}</span></p>
              {report.issues.topCategories.map((c) => (
                <p key={c.category ?? "none"}>{c.category ? categoryLabel(c.category) : "No category"}: <span className="font-semibold">{number(c.count)}</span></p>
              ))}
            </Section>
            <Section title="Data quality">
              <p>Waiting in the review queue: <span className="font-semibold">{number(report.dataQuality.waitingForReview)}</span></p>
              <p>Routes not in the master list: <span className="font-semibold">{number(report.dataQuality.routesNotInMaster)}</span></p>
            </Section>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Download log</h3>
        {log.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing has been downloaded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-input text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-semibold">When</th>
                  <th className="py-2 pr-3 font-semibold">Who</th>
                  <th className="py-2 pr-3 font-semibold">What</th>
                  <th className="py-2 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody>
                {log.map((e, i) => (
                  <tr key={`${e.at}-${i}`} className="border-b border-input/60">
                    <td className="py-2 pr-3 whitespace-nowrap">{formatIst(e.at)}</td>
                    <td className="py-2 pr-3">{e.userName ?? "—"}</td>
                    <td className="py-2 pr-3">{e.actionLabel}</td>
                    <td className="py-2 text-muted-foreground">{e.detail ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted-foreground">The latest 20 downloads. Admins see everyone's; officers see their own. The full history is in the audit log.</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default ReportsTab;
