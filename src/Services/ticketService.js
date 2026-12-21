import axiosInstance from "@/lib/axiosInstance";
import { getData, patchData, postData } from "./apiServices";

// Support tickets (RFP 9). Every call needs the "settings:manage" permission (admin).
// There is no delete call: tickets are never removed.

// { page, limit, status?, severity? } -> { tickets, tabCounts: { all, open, in_progress, resolved } }, meta: { page, limit, total }
// Each ticket has acknowledgement: "on_time" | "late" | "waiting" (4 working hours).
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

// Monthly service report (RFP 9). { month?: "2026-12" } (IST calendar month; left out: this month, figures so far)
// -> { month, range, complete, supportHours, acknowledgeTargetHours, tickets: { raised, onTime, late, waiting, onTimeShare,
//      averageHoursToAcknowledge, averageHoursToResolve, resolvedInMonth, openAtMonthEnd, bySeverity, lateTickets, list },
//      incidents: { total, open, closed, notNotified, withoutRootCause, byType, list } }
export const getServiceReportApi = (params) => getData("/tickets/service-report", params);

// The same report as a file (format "xlsx" | "csv" | "pdf"), as a Blob. The server writes the download to the audit log first.
export const downloadServiceReportApi = (params, format) =>
  axiosInstance.get("/tickets/service-report/download", { params: { ...params, format }, responseType: "blob" });
