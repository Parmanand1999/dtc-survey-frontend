import { getData } from "./apiServices";

// Query-based analysis (RFP 7). Admin and officer; mobile numbers come masked.

// { dataset?: "requirements" | "issues", tab?, search?, language?, sourceTag?, needsReview?,
//   origin?, destination?, stop?, route?, timeBand?, frequency?, mode?, paymentPreference?, ageGroup?, gender?,
//   occupation?, purpose?, improvement?, groupBy?, from?, to?, page, limit }
//   -> { total, summary: [{ value, label, count, share }] | null, requirements }, meta: { page, limit, total }
export const runQueryApi = (params) => getData("/query/analysis", params);

// The values that really appear in the saved requirements, for the filter boxes:
//   { routes, frequencies, modes, ... : [{ value, count }], origins, destinations: [{ id, name, count }] }
export const getQueryOptionsApi = () => getData("/query/options");
