import { getData } from "./apiServices";

// The audit log. Needs the "audit:view" permission (admin). Read-only: there is nothing to edit or delete.

// { page, limit, userId?, category?, from?, to? } -> { entries }, meta: { page, limit, total }
export const listAuditLogsApi = (params) => getData("/audit-logs", params);

// Same filters -> CSV text of all matching rows. The export itself is written to the log.
export const exportAuditLogsApi = (params) => getData("/audit-logs/export", params);
