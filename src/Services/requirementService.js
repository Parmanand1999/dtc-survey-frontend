import { getData, postData } from "./apiServices";

// Travel requirements sent by citizens through the WhatsApp survey. Admin and officer can read them;
// mobile numbers come masked. Only an admin can reveal one.

// { page, limit, tab?, search?, language?, sourceTag?, needsReview?, from?, to? }
//   -> { requirements }, meta: { page, limit, total }
export const listRequirementsApi = (params) => getData("/requirements", params);

// requirementId like "REQ-2026-K7M3Q9XA" -> { requirement } (latest version, with the list of all versions)
export const getRequirementApi = (requirementId) => getData(`/requirements/${requirementId}`);

// Admin only. The server writes an audit entry, then returns { phone } (the full number).
export const revealRequirementPhoneApi = (requirementId, reason) => postData(`/requirements/${requirementId}/reveal-phone`, { reason });

// Admin only: what RannCX originally sent (phone numbers masked). The reason is saved in the audit log.
export const getRawPayloadApi = (requirementId, reason, version) => postData(`/requirements/${requirementId}/raw-payload`, { reason, version });
