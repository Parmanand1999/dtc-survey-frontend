import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Plus } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { getIncidentColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { listIncidentsApi } from "@/Services/incidentService";
import { getErrorMessage } from "@/utils/apiError";
import { formatCount } from "@/utils/formatNumber";
import IncidentFormDialog from "./IncidentFormDialog";

const TABS = [
  { id: "", key: "all", label: "All", note: "Every incident, newest first." },
  { id: "open", key: "open", label: "Open", note: "Still being worked on." },
  { id: "closed", key: "closed", label: "Closed", note: "Finished, with the root cause written." },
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
        if (!ignore) setResult({ key: requestKey, incidents: res.data.data.incidents, total: res.data.meta.total, tabCounts: res.data.data.tabCounts });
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

  const counts = result.tabCounts;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">
          Incident log{" "}
          <span className="text-sm font-semibold text-muted-foreground tabular-nums" aria-live="polite">
            {counts ? `${formatCount(counts.all)} ${counts.all === 1 ? "incident" : "incidents"}` : "Loading…"}
          </span>
        </h2>
        <CustomButton onClick={() => setEditor({ incident: null })}>
          <Plus className="h-4 w-4" /> Record incident
        </CustomButton>
      </div>

      <div className="flex flex-col gap-1.5">
        <div role="tablist" aria-label="Incident lists" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl bg-muted p-1">
          {TABS.map((tab) => {
            const on = status === tab.id;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => onStatusChange(tab.id)}
                className={`flex h-8 cursor-pointer items-center gap-2 rounded-lg px-3 text-[13px] font-semibold transition-colors ${
                  on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {counts && (
                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${on ? "bg-primary/10 text-primary" : "bg-card/70"}`}>
                    {formatCount(counts[tab.key])}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          {TABS.find((tab) => tab.id === status).note} Incidents can be edited, never deleted.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={result.incidents}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={pagination}
        setPagination={setPagination}
        maxHeight="max(420px, calc(100vh - 330px))"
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
