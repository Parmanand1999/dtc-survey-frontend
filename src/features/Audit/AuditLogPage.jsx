import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import DataTable from "@/components/common/TableComponents/DataTable";
import ExportMenu from "@/components/common/ExportMenu";
import { DateField } from "@/components/common/ListFilters";
import { downloadErrorMessage, saveFile } from "@/utils/downloadFile";
import { exportAuditLogsApi, listAuditLogsApi } from "@/Services/auditService";
import { listUsersApi } from "@/Services/userService";
import { getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { exactCount } from "@/utils/formatNumber";

const CATEGORIES = [
  { value: "", label: "All actions" },
  { value: "sign_in", label: "Sign-in" },
  { value: "export", label: "Export" },
  { value: "user_changes", label: "User changes" },
  { value: "settings", label: "Settings" },
  { value: "incidents", label: "Incidents" },
  { value: "tickets", label: "Tickets" },
  { value: "requirements", label: "Requirements" },
  { value: "issues", label: "Issues" },
  { value: "query", label: "Query analysis" },
];

const PERIODS = [
  { value: "1", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "", label: "All dates" },
  { value: "custom", label: "Custom range" },
];

// "YYYY-MM-DD" of the Indian calendar day `daysAgo` days back (the backend filters by Indian days).
const istDay = (daysAgo) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(Date.now() - daysAgo * 86400000);

const columns = [
  { accessorKey: "at", header: "When", cell: ({ row }) => formatIst(row.original.at) },
  {
    accessorKey: "userName",
    header: "User",
    cell: ({ row }) => row.original.userName ?? row.original.userEmail ?? "—",
  },
  {
    accessorKey: "actionLabel",
    header: "Action",
    cell: ({ row }) => <span className="font-semibold">{row.original.actionLabel}</span>,
  },
  { accessorKey: "record", header: "Record", cell: ({ row }) => row.original.record ?? "—" },
  {
    accessorKey: "ip",
    header: "IP",
    cell: ({ row }) => <span className="font-mono text-xs">{row.original.ip ?? "—"}</span>,
  },
];

const FilterSelect = ({ label, value, onChange, options }) => (
  <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
    {label}
    <select
      className="h-9 min-w-40 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

const AuditLogPage = () => {
  const [userId, setUserId] = useState("");
  // Opened from the dashboard download log as ?category=export&period= (all dates)
  const [params] = useSearchParams();
  const [category, setCategory] = useState(() => (CATEGORIES.some((c) => c.value === params.get("category")) ? params.get("category") : ""));
  const [period, setPeriod] = useState(() => (PERIODS.some((p) => p.value === params.get("period")) ? params.get("period") : "7"));
  const [custom, setCustom] = useState({ from: "", to: "" }); // the days of "Custom range"
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ pageIndex: 1, pageSize: 20 });
  const [result, setResult] = useState({ key: null, entries: [], total: 0 });
  const [exporting, setExporting] = useState(false);

  const filters = {
    userId: userId || undefined,
    category: category || undefined,
    from: period === "custom" ? custom.from || undefined : period ? istDay(Number(period) - 1) : undefined,
    to: period === "custom" ? custom.to || undefined : undefined,
  };

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({ page: pagination.pageIndex, limit: pagination.pageSize, ...filters });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    listAuditLogsApi(JSON.parse(requestKey))
      .then((res) => {
        if (!ignore) setResult({ key: requestKey, entries: res.data.data.entries, total: res.data.meta.total });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the audit log."));
        setResult({ key: requestKey, entries: [], total: 0 });
      });

    return () => {
      ignore = true;
    };
  }, [requestKey]);

  // Names for the "User" filter (the first 100 officers).
  useEffect(() => {
    listUsersApi({ limit: 100 })
      .then((res) => setUsers(res.data.data.users))
      .catch(() => {}); // the log itself still works without this filter
  }, []);

  // Changing a filter goes back to page 1.
  const change = (setter) => (value) => {
    setter(value);
    setPagination((p) => ({ ...p, pageIndex: 1 }));
  };

  const changeDay = change((day) => setCustom((c) => ({ ...c, ...day })));

  const onExport = async (format) => {
    setExporting(true);
    try {
      const res = await exportAuditLogsApi(filters, format);
      saveFile(res.data, `audit-log-${istDay(0)}.${format}`);
      setPagination((p) => ({ ...p, pageIndex: 1 }));
      setResult((r) => ({ ...r, key: null }));
      const list = await listAuditLogsApi(JSON.parse(requestKey)); // show the new "exported" entry
      setResult({ key: requestKey, entries: list.data.data.entries, total: list.data.meta.total });
    } catch (error) {
      if (error.response) toast.error(await downloadErrorMessage(error, "Could not export the audit log."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">
            Audit log{" "}
            {result.key === requestKey && (
              <span className="text-sm font-medium text-muted-foreground">
                {exactCount(result.total)} {result.total === 1 ? "entry" : "entries"}
              </span>
            )}
          </h2>
          <p className="text-xs text-muted-foreground">Read-only. Entries cannot be edited or deleted.</p>
        </div>
        <ExportMenu formats={["xlsx", "csv"]} onExport={onExport} loading={exporting} label="Export log" />
      </div>

      <div className="flex flex-wrap gap-3">
        <FilterSelect
          label="User"
          value={userId}
          onChange={change(setUserId)}
          options={[{ value: "", label: "All users" }, ...users.map((u) => ({ value: u.userId, label: u.name }))]}
        />
        <FilterSelect label="Action" value={category} onChange={change(setCategory)} options={CATEGORIES} />
        <FilterSelect label="Dates" value={period} onChange={change(setPeriod)} options={PERIODS} />
        {period === "custom" && (
          <>
            <DateField label="From" value={custom.from} max={custom.to || undefined} onChange={(from) => changeDay({ from })} />
            <DateField label="To" value={custom.to} min={custom.from || undefined} onChange={(to) => changeDay({ to })} />
          </>
        )}
      </div>

      <DataTable
        columns={columns}
        data={result.entries}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={pagination}
        setPagination={setPagination}
      />
    </div>
  );
};

export default AuditLogPage;
