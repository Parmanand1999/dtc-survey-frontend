import { Link } from "react-router-dom";
import { formatDate, formatIst } from "@/utils/formatDate";
import { STATUS_CHIP, labelFor } from "@/features/Requirements/requirementLabels";
import { ISSUE_STATUS, categoryLabel, handlingLabel } from "@/features/Issues/issueLabels";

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

// ---------- Master data tables (Master data page) ----------

const MASTER_STATUS = {
  active: { label: "Active", className: "bg-success text-success-foreground" },
  inactive: { label: "Inactive", className: "bg-secondary text-secondary-foreground" },
};
const PLACE_TYPE_LABELS = { stop: "Bus stop", locality: "Locality" };
const DIRECTION_LABELS = { up: "Up", down: "Down", circular: "Circular" };

// "from 01-04-2024", "to 31-03-2024", both, or a dash when no date is set
const effectiveText = ({ effectiveFrom, effectiveTo }) =>
  [effectiveFrom && `from ${formatDate(effectiveFrom)}`, effectiveTo && `to ${formatDate(effectiveTo)}`]
    .filter(Boolean)
    .join(" ") || "—";

const idColumn = (key, header) => ({
  accessorKey: key,
  header,
  cell: ({ row }) => <span className="whitespace-nowrap font-mono text-xs">{row.original[key]}</span>,
});

const masterColumns = [
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const chip = MASTER_STATUS[row.original.status];
      return (
        <span className={`whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold ${chip?.className ?? ""}`}>
          {chip?.label ?? row.original.status}
        </span>
      );
    },
  },
  {
    id: "effective",
    header: "In force",
    cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{effectiveText(row.original)}</span>,
  },
];

export const placeColumns = [
  idColumn("placeId", "ID"),
  { accessorKey: "type", header: "Type", cell: ({ row }) => PLACE_TYPE_LABELS[row.original.type] ?? row.original.type },
  { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="font-semibold">{row.original.name}</span> },
  { accessorKey: "nameHi", header: "Hindi name", cell: ({ row }) => <span lang="hi">{row.original.nameHi ?? "—"}</span> },
  {
    accessorKey: "aliases",
    header: "Other names",
    cell: ({ row }) => <span className="block max-w-60 whitespace-normal">{row.original.aliases.join(", ") || "—"}</span>,
  },
  ...masterColumns,
];

export const routeColumns = [
  idColumn("routeId", "ID"),
  {
    accessorKey: "routeNumber",
    header: "Route",
    cell: ({ row }) => (
      <span className="whitespace-nowrap font-semibold">
        {row.original.routeNumber}
        {row.original.variant && <span className="font-normal text-muted-foreground"> · {row.original.variant}</span>}
      </span>
    ),
  },
  { accessorKey: "direction", header: "Direction", cell: ({ row }) => DIRECTION_LABELS[row.original.direction] },
  {
    accessorKey: "stops",
    header: "Stops in order",
    cell: ({ row }) => (
      <span className="block min-w-60 max-w-xl whitespace-normal">
        {row.original.stops.map((stop) => stop.name ?? stop.placeId).join(" → ")}
      </span>
    ),
  },
  ...masterColumns,
];

// ---------- Requirements table (Requirements page) ----------

// The name the citizen saw. A stop picked from the list is saved with its name; if a record has only the ID, the ID is shown.
const placeText = (place) => place?.text || place?.id || "Not given";

// Where a stop is not in the master data, a small mark tells the officer DTC still has to review it.
const placeCell = (place) => (
  <span className="block max-w-48 whitespace-normal">
    {placeText(place)}
    {(place?.text || place?.id) && !place.matched && (
      <span className="ml-1 rounded bg-warning px-1 text-[10px] font-semibold text-warning-foreground">unmatched</span>
    )}
  </span>
);

// Bus for the journey as a coloured chip: direct (green), change buses (amber), no bus (red)
const BUS_CHIP = {
  direct: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  change_bus: "bg-amber-50 text-amber-800 ring-amber-200",
  no_direct: "bg-amber-50 text-amber-800 ring-amber-200",
  change_needed: "bg-amber-50 text-amber-800 ring-amber-200",
  no_bus: "bg-red-50 text-red-700 ring-red-200",
};

// One end of the journey. A place not in the master data gets an orange note under it, so the officer
// sees at once which rows DTC still has to map (RFP 5).
const journeyEnd = (place, arrow = false) => {
  const unmatched = (place?.text || place?.id) && !place.matched;
  return (
    <span className="block">
      {arrow && <span aria-hidden="true" className="mr-1 text-muted-foreground">→</span>}
      <span className={place?.text || place?.id ? "" : "text-muted-foreground"}>{placeText(place)}</span>
      {unmatched && <span className="block text-[11px] font-medium text-chart-5">Not in the master data yet</span>}
    </span>
  );
};

// `search` is the page's query string, so "back" from the detail page restores the same list.
// Few, compact columns, so the table fits the screen without scrolling sideways when there are many records.
export const getRequirementColumns = ({ search }) => [
  {
    accessorKey: "requirementId",
    header: "Requirement",
    cell: ({ row }) => (
      <span className="flex flex-col">
        <Link
          to={`/requirements/${row.original.requirementId}`}
          state={{ from: `/requirements${search}` }}
          className="whitespace-nowrap font-mono text-xs font-semibold text-primary hover:underline"
        >
          {row.original.requirementId}
        </Link>
        <span className="text-[11px] text-muted-foreground">{labelFor("language", row.original.language)}</span>
      </span>
    ),
  },
  {
    id: "journey",
    header: "Origin → Destination",
    cell: ({ row }) => (
      <span className="flex min-w-56 max-w-72 flex-col gap-0.5 whitespace-normal leading-snug">
        {journeyEnd(row.original.origin)}
        {journeyEnd(row.original.destination, true)}
      </span>
    ),
  },
  {
    id: "time",
    header: "Travel time",
    cell: ({ row }) => (
      <span className="flex flex-col whitespace-nowrap leading-snug">
        <span title="Morning">{row.original.morningBand ? labelFor("band", row.original.morningBand) : "—"}</span>
        <span className="text-muted-foreground" title="Evening">{row.original.eveningBand ? labelFor("band", row.original.eveningBand) : "—"}</span>
      </span>
    ),
  },
  {
    accessorKey: "journeyFrequency",
    header: "Frequency",
    cell: ({ row }) => <span className="block max-w-24 whitespace-normal leading-snug">{row.original.journeyFrequency ? labelFor("journeyFrequency", row.original.journeyFrequency) : "—"}</span>,
  },
  {
    accessorKey: "connectivity",
    header: "Bus for the journey",
    cell: ({ row }) =>
      row.original.connectivity ? (
        <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${BUS_CHIP[row.original.connectivity] ?? "bg-muted text-foreground ring-input"}`}>
          {labelFor("connectivity", row.original.connectivity)}
        </span>
      ) : (
        <span className="text-muted-foreground">Not given</span>
      ),
  },
  {
    accessorKey: "phone",
    header: "Mobile",
    cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{row.original.phone}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span className="flex flex-col items-start gap-1">
        <span className="flex items-center gap-1.5">
          <span className={`rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_CHIP[row.original.status] ?? ""}`}>
            {labelFor("status", row.original.status)}
          </span>
          <span className="text-xs font-semibold text-muted-foreground" title="Version">v{row.original.version}</span>
        </span>
        {row.original.needsReview && (
          <span className="rounded-md bg-warning px-2 py-0.5 text-[11px] font-semibold text-warning-foreground">Needs review</span>
        )}
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Received",
    cell: ({ row }) => {
      // Indian time, split into the day and the time: "18 Dec 2026" / "10:23 am"
      const shown = formatIst(row.original.createdAt);
      const cut = shown.lastIndexOf(", ");
      return (
        <span className="flex flex-col whitespace-nowrap leading-snug">
          <span>{cut > 0 ? shown.slice(0, cut) : shown}</span>
          <span className="text-xs text-muted-foreground">{cut > 0 ? shown.slice(cut + 2) : ""}</span>
        </span>
      );
    },
  },
];

// ---------- Issues table (Issues page) ----------

// `search` is the page's query string, so "back" from the detail page restores the same list.
export const getIssueColumns = ({ search }) => [
  {
    accessorKey: "issueId",
    header: "Issue ID",
    cell: ({ row }) => (
      <Link
        to={`/issues/${row.original.issueId}`}
        state={{ from: `/issues${search}` }}
        className="whitespace-nowrap font-mono text-xs font-semibold text-primary hover:underline"
      >
        {row.original.issueId}
      </Link>
    ),
  },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ row }) => <span className="font-semibold">{categoryLabel(row.original.category)}</span>,
  },
  { accessorKey: "routeNumber", header: "Route", cell: ({ row }) => row.original.routeNumber ?? "—" },
  { id: "place", header: "Place", cell: ({ row }) => (row.original.place.text || row.original.place.id ? placeCell(row.original.place) : "—") },
  { accessorKey: "busNumber", header: "Bus number", cell: ({ row }) => row.original.busNumber ?? "—" },
  {
    accessorKey: "phone",
    header: "Mobile",
    cell: ({ row }) => <span className="whitespace-nowrap">{row.original.phone}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span className="flex flex-col items-start gap-1">
        <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${ISSUE_STATUS[row.original.status]?.className ?? ""}`}>
          {ISSUE_STATUS[row.original.status]?.label ?? row.original.status}
        </span>
        {row.original.needsReview && (
          <span className="rounded-lg bg-warning px-2 py-0.5 text-[11px] font-semibold text-warning-foreground">
            Needs review
          </span>
        )}
      </span>
    ),
  },
  {
    id: "handling",
    header: "Handling time",
    cell: ({ row }) => <span className="whitespace-nowrap">{handlingLabel(row.original)}</span>,
  },
  {
    accessorKey: "createdAt",
    header: "Received",
    cell: ({ row }) => <span className="whitespace-nowrap">{formatIst(row.original.createdAt)}</span>,
  },
];
