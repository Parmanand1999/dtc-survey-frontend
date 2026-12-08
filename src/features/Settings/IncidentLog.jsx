import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Plus } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { getIncidentColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { listIncidentsApi } from "@/Services/incidentService";
import { getErrorMessage } from "@/utils/apiError";
import IncidentFormDialog from "./IncidentFormDialog";

const STATUS_OPTIONS = [
  { value: "", label: "All incidents" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

// "Incident log" menu page, admin only (RFP 8.9): outages, unauthorised access, breaches.
// Newest first. Incidents can be recorded and edited, never deleted.
const IncidentLog = () => {
  const [status, setStatus] = useState("");
  const [pagination, setPagination] = useState({ pageIndex: 1, pageSize: 10 });
  const [result, setResult] = useState({ key: null, incidents: [], total: 0 });
  const [version, setVersion] = useState(0); // +1 = load the list again (after a save)
  // null = form closed, { incident: null } = record a new incident, { incident } = edit that one.
  const [editor, setEditor] = useState(null);

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({
    page: pagination.pageIndex,
    limit: pagination.pageSize,
    status: status || undefined,
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    listIncidentsApi(JSON.parse(requestKey))
      .then((res) => {
        if (!ignore) setResult({ key: requestKey, incidents: res.data.data.incidents, total: res.data.meta.total });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the incident log."));
        setResult({ key: requestKey, incidents: [], total: 0 });
      });

    return () => {
      ignore = true;
    };
  }, [requestKey, version]);

  const columns = useMemo(() => getIncidentColumns({ onEdit: (incident) => setEditor({ incident }) }), []);

  // Changing the filter goes back to page 1.
  const onStatusChange = (value) => {
    setStatus(value);
    setPagination((p) => ({ ...p, pageIndex: 1 }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Incident log</h2>
          <p className="max-w-xl text-xs text-muted-foreground">
            Suspected breaches, outages and unauthorised access, with the time DTC was told. Incidents can be edited but
            never deleted. Times are Indian time.
          </p>
        </div>
        <CustomButton onClick={() => setEditor({ incident: null })}>
          <Plus className="h-4 w-4" /> Record incident
        </CustomButton>
      </div>

      <label className="flex w-fit flex-col gap-1 text-xs font-semibold text-muted-foreground">
        Status
        <select
          className="h-9 min-w-40 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <DataTable
        columns={columns}
        data={result.incidents}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={pagination}
        setPagination={setPagination}
      />

      {editor && (
        <IncidentFormDialog
          incident={editor.incident}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
};

export default IncidentLog;
