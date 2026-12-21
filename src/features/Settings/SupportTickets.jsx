import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Plus } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { getTicketColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { listTicketsApi } from "@/Services/ticketService";
import { getErrorMessage } from "@/utils/apiError";
import { FilterSelect } from "@/components/common/ListFilters";
import { formatCount } from "@/utils/formatNumber";
import TicketFormDialog from "./TicketFormDialog";
import { TICKET_SEVERITY_OPTIONS, TICKET_STATUS_OPTIONS } from "./ticketSchemas";

const TABS = [{ value: "", key: "all", label: "All" }, ...TICKET_STATUS_OPTIONS.map((option) => ({ ...option, key: option.value }))];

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
        if (!ignore) setResult({ key: requestKey, tickets: res.data.data.tickets, total: res.data.meta.total, tabCounts: res.data.data.tabCounts });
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

  const counts = result.tabCounts;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">
          Support tickets{" "}
          <span className="text-sm font-semibold text-muted-foreground tabular-nums" aria-live="polite">
            {counts ? `${formatCount(counts.all)} ${counts.all === 1 ? "ticket" : "tickets"}` : "Loading…"}
          </span>
        </h2>
        <CustomButton onClick={() => setEditor({ ticket: null })}>
          <Plus className="h-4 w-4" /> Raise a ticket
        </CustomButton>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Ticket lists" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl bg-muted p-1">
            {TABS.map((tab) => {
              const on = status === tab.value;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => change(setStatus)(tab.value)}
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
          <FilterSelect hideLabel label="Severity" value={severity} options={TICKET_SEVERITY_OPTIONS} onChange={change(setSeverity)} />
        </div>
        <p className="text-xs text-muted-foreground">
          Mon–Sat, 9 AM–6 PM. A ticket should be acknowledged within 4 working hours. Monthly figures:{" "}
          <Link to="/service-report" className="font-semibold text-primary underline-offset-2 hover:underline">
            Service report
          </Link>
        </p>
      </div>

      <DataTable
        columns={columns}
        data={result.tickets}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={pagination}
        setPagination={setPagination}
        maxHeight="max(420px, calc(100vh - 330px))"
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
