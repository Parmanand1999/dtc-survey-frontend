import { getData } from "./apiServices";
import axiosInstance from "@/lib/axiosInstance";

// The audit log. Needs the "audit:view" permission (admin). Read-only: there is nothing to edit or delete.

// { page, limit, userId?, category?, from?, to? } -> { entries }, meta: { page, limit, total }
export const listAuditLogsApi = (params) => getData("/audit-logs", params);

// Same filters -> CSV text of all matching rows. The export itself is written to the log.
// format: "xlsx" | "csv". The file comes back as a Blob.
export const exportAuditLogsApi = (params, format) => axiosInstance.get("/audit-logs/export", { params: { ...params, format }, responseType: "blob" });
