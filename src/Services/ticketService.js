import { getData, patchData, postData } from "./apiServices";

// Support tickets (RFP 9). Every call needs the "settings:manage" permission (admin).
// There is no delete call: tickets are never removed.

// { page, limit, status?, severity? } -> { tickets }, meta: { page, limit, total }
// status: "open" | "in_progress" | "resolved". severity: "critical" | "high" | "normal".
// Newest ticket first.
export const listTicketsApi = (params) => getData("/tickets", params);

// { severity, subject } -> { ticket }
// The server sets the ticket number (TKT-0001), the raised time and status "open".
export const createTicketApi = (data) => postData("/tickets", data);

// { acknowledgedAt?, status? } (at least one) -> { ticket }
// acknowledgedAt is an ISO date-time WITH a zone, e.g. "2026-12-08T11:20:00+05:30"; null removes it.
// resolvedAt is filled by the server when status becomes "resolved".
export const updateTicketApi = (ticketId, data) => patchData(`/tickets/${ticketId}`, data);
