import { getData } from "./apiServices";
import axiosInstance from "@/lib/axiosInstance";

// Query-based analysis (RFP 7). Admin and officer; mobile numbers come masked.

// { dataset?: "requirements" | "issues", tab?, search?, language?, sourceTag?, needsReview?,
//   origin?, destination?, stop?, route?, timeBand?, frequency?, mode?, paymentPreference?, ageGroup?, gender?,
//   occupation?, purpose?, improvement?, connectivity?, busUse?, travelDays?, groupBy?, from?, to?, page, limit }
//   -> { total, summary: [{ value, label, count, share }] | null, requirements }, meta: { page, limit, total }
export const runQueryApi = (params) => getData("/query/analysis", params);

// The values that really appear in the saved requirements, for the filter boxes:
//   { routes, frequencies, modes, connectivity, busUse, travelDays, ... : [{ value, count }], origins, destinations: [{ id, name, count }] }
export const getQueryOptionsApi = () => getData("/query/options");

// One page of stops or routes for a long filter box (search + infinite scroll), commonest first:
//   field: "origin" | "destination" | "stop" | "route"
//   -> data: [{ value, label, count }], meta: { page, limit, total, hasNextPage }
export const getQueryFilterValuesApi = (params) => getData("/query/filter-values", params);

// The same filters as the analysis (no page, no limit) -> CSV text of every matching record, with the summary
// first when groupBy is given. Needs the export permission. The export itself is written to the audit log.
// format: "xlsx" | "csv" | "pdf" (PDF: the newest 500 records). The file comes back as a Blob.
// A long list (all time: lakhs of records) takes more than the usual 15 seconds to make, so the download waits up to 10 minutes
export const exportQueryApi = (params, format) => axiosInstance.get("/query/export", { params: { ...params, format }, responseType: "blob", timeout: 10 * 60 * 1000 });

// Every survey question with all its answer codes and labels (the same list RannCX gets):
//   { version, language, questions: [{ field, question, multiple, options: [{ code, label }] }] }
export const getAnswerOptionsApi = () => getData("/query/answer-options");
