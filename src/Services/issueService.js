import { getData, patchData, postData } from "./apiServices";

// Bus and route issues reported by citizens through the WhatsApp survey. Admin and officer can read them
// and change the status; mobile numbers come masked. Only an admin can reveal one.

// { page, limit, tab?, search?, category?, needsReview?, from?, to? } -> { issues }, meta: { page, limit, total }
export const listIssuesApi = (params) => getData("/issues", params);

// issueId like "ISS-2026-K7M3Q9XA" -> { issue }
export const getIssueApi = (issueId) => getData(`/issues/${issueId}`);

// status: "open" | "in_progress" | "resolved" -> { issue } (the updated issue). 409 when it already has that status.
export const updateIssueStatusApi = (issueId, status) => patchData(`/issues/${issueId}/status`, { status });

// Admin only. The server writes an audit entry, then returns { phone } (the full number).
export const revealIssuePhoneApi = (issueId) => postData(`/issues/${issueId}/reveal-phone`);
