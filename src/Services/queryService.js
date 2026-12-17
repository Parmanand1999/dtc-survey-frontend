import { getData } from "./apiServices";
import axiosInstance from "@/lib/axiosInstance";

// Query-based analysis (RFP 7). Admin and officer; mobile numbers come masked.

// { dataset?: "requirements" | "issues", tab?, search?, language?, sourceTag?, needsReview?,
//   origin?, destination?, stop?, route?, timeBand?, frequency?, mode?, paymentPreference?, ageGroup?, gender?,
//   occupation?, purpose?, improvement?, groupBy?, from?, to?, page, limit }
//   -> { total, summary: [{ value, label, count, share }] | null, requirements }, meta: { page, limit, total }
export const runQueryApi = (params) => getData("/query/analysis", params);

// The values that really appear in the saved requirements, for the filter boxes:
//   { routes, frequencies, modes, ... : [{ value, count }], origins, destinations: [{ id, name, count }] }
export const getQueryOptionsApi = () => getData("/query/options");

// The same filters as the analysis (no page, no limit) -> CSV text of every matching record, with the summary
// first when groupBy is given. Needs the export permission. The export itself is written to the audit log.
// format: "xlsx" | "csv" | "pdf" (PDF: the newest 500 records). The file comes back as a Blob.
export const exportQueryApi = (params, format) => axiosInstance.get("/query/export", { params: { ...params, format }, responseType: "blob" });

// Every survey question with all its answer codes and labels (the same list RannCX gets):
//   { version, language, questions: [{ field, question, multiple, options: [{ code, label }] }] }
export const getAnswerOptionsApi = () => getData("/query/answer-options");
