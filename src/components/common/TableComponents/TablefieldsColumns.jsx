import { formatDate, formatIst } from "@/utils/formatDate";

// All table column definitions live here. A page imports a getXColumns() function and passes it
// to DataTable; the page itself never writes a `columns` array.

// ---------- Officers table (Users page) ----------

export const USER_STATUS = {
  active: { label: "Active", className: "bg-success text-success-foreground" },
  invited: { label: "Invited", className: "bg-info text-info-foreground" },
  locked: { label: "Locked", className: "bg-warning text-warning-foreground" },
  disabled: { label: "Disabled", className: "bg-secondary text-secondary-foreground" },
};

// Button text for each row action. The page decides what each action does.
export const USER_ACTION_LABELS = {
  disable: "Disable",
  enable: "Enable",
  unlock: "Unlock",
  resend: "Resend invite",
};

// Which row actions make sense for this user. Nobody can disable their own account.
export const userActionsFor = (user, selfId) => {
  const list = [];
  if (user.status === "invited") list.push("resend");
  if (user.status === "locked") list.push("unlock");
  if (user.status === "disabled") list.push("enable");
  else if (user.userId !== selfId) list.push("disable");
  return list;
};

// onEdit(user) opens the edit form. onAction(type, user) asks for confirmation of a row action.
export const getUserColumns = ({ selfId, onEdit, onAction }) => [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => <span className="font-semibold">{row.original.name}</span>,
  },
  { accessorKey: "email", header: "Email" },
  {
    accessorKey: "mobile",
    header: "Mobile",
    cell: ({ row }) => row.original.mobile ?? "—",
  },
  {
    accessorKey: "role",
    header: "Role",
    cell: ({ row }) => <span className="capitalize">{row.original.role}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const chip = USER_STATUS[row.original.status];
      return (
        <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${chip?.className ?? ""}`}>
          {chip?.label ?? row.original.status}
        </span>
      );
    },
  },
  {
    accessorKey: "lastLoginAt",
    header: "Last sign-in",
    cell: ({ row }) =>
      row.original.lastLoginAt ? formatDate(row.original.lastLoginAt, "d MMM yyyy, h:mm a") : "Never",
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <div className="flex gap-3 whitespace-nowrap text-xs font-semibold text-primary">
        <button type="button" className="cursor-pointer hover:underline" onClick={() => onEdit(row.original)}>
          Edit
        </button>
        {userActionsFor(row.original, selfId).map((type) => (
          <button
            key={type}
            type="button"
            className="cursor-pointer hover:underline"
            onClick={() => onAction(type, row.original)}
          >
            {USER_ACTION_LABELS[type]}
          </button>
        ))}
      </div>
    ),
  },
];

// ---------- Incident log table (Settings > Incident log) ----------

export const INCIDENT_STATUS = {
  open: { label: "Open", className: "bg-warning text-warning-foreground" },
  closed: { label: "Closed", className: "bg-success text-success-foreground" },
};

// onEdit(incident) opens the edit form. There is no delete: incidents are never removed.
export const getIncidentColumns = ({ onEdit }) => [
  {
    accessorKey: "startedAt",
    header: "Started",
    cell: ({ row }) => <span className="whitespace-nowrap">{formatIst(row.original.startedAt)}</span>,
  },
  {
    accessorKey: "typeLabel",
    header: "Type",
    cell: ({ row }) => <span className="whitespace-nowrap font-semibold">{row.original.typeLabel}</span>,
  },
  {
    accessorKey: "description",
    header: "What happened",
    cell: ({ row }) => <span className="block max-w-72 whitespace-normal">{row.original.description}</span>,
  },
  {
    accessorKey: "notifiedAt",
    header: "DTC notified",
    cell: ({ row }) =>
      row.original.notifiedAt ? (
        <span className="whitespace-nowrap">{formatIst(row.original.notifiedAt)}</span>
      ) : (
        "Not yet"
      ),
  },
  {
    accessorKey: "rootCause",
    header: "Root cause",
    cell: ({ row }) => (
      <span className="block max-w-72 whitespace-normal">{row.original.rootCause ?? "—"}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const chip = INCIDENT_STATUS[row.original.status];
      return (
        <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${chip?.className ?? ""}`}>
          {chip?.label ?? row.original.status}
        </span>
      );
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <button
        type="button"
        className="cursor-pointer text-xs font-semibold text-primary hover:underline"
        onClick={() => onEdit(row.original)}
      >
        Edit
      </button>
    ),
  },
];

// ---------- Support ticket table (Settings > Support) ----------

export const TICKET_STATUS = {
  open: { label: "Open", className: "bg-warning text-warning-foreground" },
  in_progress: { label: "In progress", className: "bg-info text-info-foreground" },
  resolved: { label: "Resolved", className: "bg-success text-success-foreground" },
};

// A date in Indian time on one line, or `empty` when there is none yet
const istCell = (value, empty) => (value ? <span className="whitespace-nowrap">{formatIst(value)}</span> : empty);

// onEdit(ticket) opens the update form. There is no delete: tickets are never removed.
export const getTicketColumns = ({ onEdit }) => [
  {
    accessorKey: "ticketNo",
    header: "Ticket",
    cell: ({ row }) => <span className="whitespace-nowrap font-mono text-xs">{row.original.ticketNo}</span>,
  },
  {
    accessorKey: "raisedAt",
    header: "Raised",
    cell: ({ row }) => istCell(row.original.raisedAt, "—"),
  },
  {
    accessorKey: "severity",
    header: "Severity",
    cell: ({ row }) => (
      <span className={row.original.severity === "critical" ? "font-semibold text-destructive" : ""}>
        {row.original.severityLabel}
      </span>
    ),
  },
  {
    accessorKey: "subject",
    header: "Subject",
    cell: ({ row }) => <span className="block max-w-80 whitespace-normal">{row.original.subject}</span>,
  },
  {
    accessorKey: "acknowledgedAt",
    header: "Acknowledged",
    cell: ({ row }) => istCell(row.original.acknowledgedAt, "Not yet"),
  },
  {
    accessorKey: "resolvedAt",
    header: "Resolved",
    cell: ({ row }) => istCell(row.original.resolvedAt, "—"),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const chip = TICKET_STATUS[row.original.status];
      return (
        <span className={`whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold ${chip?.className ?? ""}`}>
          {chip?.label ?? row.original.status}
        </span>
      );
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <button
        type="button"
        className="cursor-pointer text-xs font-semibold text-primary hover:underline"
        onClick={() => onEdit(row.original)}
      >
        Edit
      </button>
    ),
  },
];

// ---------- Retention and deletion tables (Settings > Retention and deletion) ----------
// Both are history: there is no edit or delete.

// onView(notice) shows the full text. `currentId` marks the version in use.
export const getPrivacyNoticeColumns = ({ onView, currentId }) => [
  {
    accessorKey: "version",
    header: "Version",
    cell: ({ row }) => (
      <span className="whitespace-nowrap font-semibold">
        {row.original.version}
        {row.original.noticeId === currentId && (
          <span className="ml-2 rounded-lg bg-success px-2 py-1 text-xs text-success-foreground">In use</span>
        )}
      </span>
    ),
  },
  {
    accessorKey: "approvedAt",
    header: "Approved on",
    cell: ({ row }) => istCell(row.original.approvedAt, "—"),
  },
  { accessorKey: "approvedByName", header: "Approved by", cell: ({ row }) => row.original.approvedByName },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <button
        type="button"
        className="cursor-pointer text-xs font-semibold text-primary hover:underline"
        onClick={() => onView(row.original)}
      >
        View text
      </button>
    ),
  },
];

export const deletionRunColumns = [
  { accessorKey: "ranAt", header: "Deleted on", cell: ({ row }) => istCell(row.original.ranAt, "—") },
  {
    accessorKey: "scope",
    header: "What was deleted",
    cell: ({ row }) => <span className="block max-w-80 whitespace-normal">{row.original.scope}</span>,
  },
  { accessorKey: "recordCount", header: "Records", cell: ({ row }) => row.original.recordCount },
  { accessorKey: "certificateNo", header: "Certificate", cell: ({ row }) => row.original.certificateNo ?? "—" },
  { accessorKey: "approvedByName", header: "Approved by", cell: ({ row }) => row.original.approvedByName },
];
