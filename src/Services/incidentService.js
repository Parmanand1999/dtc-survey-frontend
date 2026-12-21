import { getData, patchData, postData } from "./apiServices";

// Incident log (RFP 8.9). Every call needs the "settings:manage" permission (admin).
// There is no delete call: incidents are never removed.

// { page, limit, status? ("open" or "closed") } -> { incidents, tabCounts: { all, open, closed } }, meta: { page, limit, total }
// Newest incident first.
export const listIncidentsApi = (params) => getData("/incidents", params);

// { startedAt, type, description, notifiedAt?, rootCause?, status? } -> { incident }
// Times are ISO date-times WITH a zone, e.g. "2026-11-24T02:10:00+05:30", and not in the future.
export const createIncidentApi = (data) => postData("/incidents", data);

// Any of the same fields (at least one). notifiedAt: null or rootCause: "" clears the field.
// Closing needs a root cause. -> { incident }
export const updateIncidentApi = (incidentId, data) => patchData(`/incidents/${incidentId}`, data);
