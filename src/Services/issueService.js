import { getData, patchData, postData } from "./apiServices";
import axiosInstance from "@/lib/axiosInstance";

// Bus and route issues reported by citizens through the WhatsApp survey. Admin and officer can read them
// and change the status; mobile numbers come masked. Only an admin can reveal one.

// { page, limit, tab?, search?, category?, route?, needsReview?, from?, to? } -> { issues }, meta: { page, limit, total }
// tab: "all" | "open" (new + under review) | "new" | "under_review" | "actioned" | "closed"
export const listIssuesApi = (params) => getData("/issues", params);

// issueId like "ISS-2026-K7M3Q9XA" -> { issue }
export const getIssueApi = (issueId) => getData(`/issues/${issueId}`);

// { from?, to? } (days, YYYY-MM-DD; the last 30 days without them)
// -> { period, total, byStatus, open, openNow, oldestOpen: { issueId, createdAt, hours } | null, medianHandlingHours, handledCount }
export const getIssueSummaryApi = (params) => getData("/issues/summary", params);

// -> { categories: [{ category, count }], routes: [{ route, count }], withoutRoute }
export const getIssueFilterOptionsApi = () => getData("/issues/filters");

// One page of route numbers for the Route box (search + infinite scroll), most used first:
//   { field: "route", search?, page, limit } -> data: [{ value, label, count }], meta: { page, limit, total, hasNextPage }
export const getIssueFilterValuesApi = (params) => getData("/issues/filter-values", params);

// status: "new" | "under_review" | "actioned" | "closed"; note: why (required, up to 500 characters)
// -> { issue } (the updated issue). 409 when it already has that status.
export const updateIssueStatusApi = (issueId, status, note) => patchData(`/issues/${issueId}/status`, { status, note });

// Admin only. The server writes an audit entry, then returns { phone } (the full number).
export const revealIssuePhoneApi = (issueId, reason) => postData(`/issues/${issueId}/reveal-phone`, { reason });

// The same tab, search and filters as the list (no page, no limit) -> CSV text of every matching issue.
// Needs the export permission. The export itself is written to the audit log.
// format: "xlsx" | "csv" | "pdf" (PDF: the newest 500 issues). The file comes back as a Blob.
// All time can be many records: the download waits up to 10 minutes, not the usual 15 seconds
export const exportIssuesApi = (params, format) => axiosInstance.get("/issues/export", { params: { ...params, format }, responseType: "blob", timeout: 10 * 60 * 1000 });
