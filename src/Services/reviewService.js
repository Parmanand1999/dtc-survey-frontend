import { getData } from "./apiServices";

// The review queue: requirements and issues saved with a stop or route that could not be matched to the
// master data (RFP 5.7). Admin and officer (review:manage). No mobile number comes with these rows.

// { page, limit, kind?: "requirement" | "issue", reason?, from?, to? }
//   -> { queue: [{ kind, code, language, reasons, unmatched: [{ field, text }], createdAt }],
//        counts: { requirement, issue } }, meta: { page, limit, total }
// `counts` ignore `kind`, so the tabs can show their numbers whichever tab is open.
export const listReviewQueueApi = (params) => getData("/review", params);
