import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Plus } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { getTicketColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { listTicketsApi } from "@/Services/ticketService";
import { getErrorMessage } from "@/utils/apiError";
import TicketFormDialog from "./TicketFormDialog";
import { TICKET_SEVERITY_OPTIONS, TICKET_STATUS_OPTIONS } from "./ticketSchemas";

const FilterSelect = ({ label, allLabel, value, onChange, options }) => (
  <label className="flex w-fit flex-col gap-1 text-xs font-semibold text-muted-foreground">
    {label}
    <select
      className="h-9 min-w-40 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

// "Support" menu page, admin only (RFP 9.1, 9.2, 9.4).
// Newest first. Tickets can be raised and updated, never deleted.
const SupportTickets = () => {
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [pagination, setPagination] = useState({ pageIndex: 1, pageSize: 10 });
  const [result, setResult] = useState({ key: null, tickets: [], total: 0 });
  const [version, setVersion] = useState(0); // +1 = load the list again (after a save)
  // null = form closed, { ticket: null } = raise a new ticket, { ticket } = update that one.
  const [editor, setEditor] = useState(null);

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({
    page: pagination.pageIndex,
    limit: pagination.pageSize,
    status: status || undefined,
    severity: severity || undefined,
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    listTicketsApi(JSON.parse(requestKey))
      .then((res) => {
        if (!ignore) setResult({ key: requestKey, tickets: res.data.data.tickets, total: res.data.meta.total });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the support tickets."));
        setResult({ key: requestKey, tickets: [], total: 0 });
      });

    return () => {
      ignore = true;
    };
  }, [requestKey, version]);

  const columns = useMemo(() => getTicketColumns({ onEdit: (ticket) => setEditor({ ticket }) }), []);

  // Changing a filter goes back to page 1.
  const change = (setter) => (value) => {
    setter(value);
    setPagination((p) => ({ ...p, pageIndex: 1 }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Support tickets</h2>
          <p className="max-w-xl text-xs text-muted-foreground">
            Support is Monday to Saturday, 9 AM to 6 PM. Each request is acknowledged within 4 working hours. Times are
            Indian time. Monthly figures are on the{" "}
            <Link to="/service-report" className="font-semibold text-primary underline-offset-2 hover:underline">
              Service report
            </Link>{" "}
            page.
          </p>
        </div>
        <CustomButton onClick={() => setEditor({ ticket: null })}>
          <Plus className="h-4 w-4" /> Raise a ticket
        </CustomButton>
      </div>

      <div className="flex flex-wrap gap-3">
        <FilterSelect
          label="Status"
          allLabel="All statuses"
          value={status}
          onChange={change(setStatus)}
          options={TICKET_STATUS_OPTIONS}
        />
        <FilterSelect
          label="Severity"
          allLabel="All severities"
          value={severity}
          onChange={change(setSeverity)}
          options={TICKET_SEVERITY_OPTIONS}
        />
      </div>

      <DataTable
        columns={columns}
        data={result.tickets}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={pagination}
        setPagination={setPagination}
      />

      {editor && (
        <TicketFormDialog
          ticket={editor.ticket}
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

export default SupportTickets;
