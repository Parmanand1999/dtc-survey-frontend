import { getData, putData } from "./apiServices";

// The review queue: answers saved with a stop or route that could not be matched to the master data
// (RFP 5.7). One item is one answer of one record. Admin and officer (review:manage). No mobile numbers.

// { page, limit, category?: "stop" | "route" | "unclear" }
//   -> { queue: [{ kind, code, reason, category, field, text, why, language, createdAt }],
//        counts: { stop, route, unclear } }, meta: { page, limit, total }
// `counts` ignore `category`, so every tab can show its number whichever tab is open.
export const listReviewQueueApi = (params) => getData("/review", params);

// kind "requirement" | "issue", code like "REQ-2026-K7M3Q9XA", reason like "origin_unmatched"
//   -> { text, suggestions: [{ id, name, meta, score }] }  up to 5 master data entries that look like the text.
// 409 when the answer was already decided.
export const getReviewSuggestionsApi = (kind, code, reason) => getData(`/review/${kind}/${code}/${reason}/suggestions`);

// body: { decision: "mapped", mappedId } or { decision: "cannot_map" }   mappedId = placeId (stop) or routeId (route)
//   -> { kind, code, reason, decision, mappedId, mappedName, recordDone }
// 409 when already decided, 422 when mappedId is not in the master data. The citizen's answer is never changed.
export const decideReviewApi = (kind, code, reason, body) => putData(`/review/${kind}/${code}/${reason}`, body);
