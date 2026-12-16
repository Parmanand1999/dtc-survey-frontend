import { getData, postData } from "./apiServices";

// Travel requirements sent by citizens through the WhatsApp survey. Admin and officer can read them;
// mobile numbers come masked. Only an admin can reveal one.

// { page, limit, tab?, search?, language?, sourceTag?, needsReview?, from?, to? }
//   -> { requirements }, meta: { page, limit, total }
export const listRequirementsApi = (params) => getData("/requirements", params);

// requirementId like "REQ-2026-K7M3Q9XA" -> { requirement }: one version in full (the newest unless `version` is given)
// and the list of every version. Each entry of requirement.versions:
//   { version, status, type: "new"|"update"|"correction", changeReason, createdAt, replaces, replacedBy: { version, type } | null,
//     changes: [{ field, from, to }], withdrawal: { at, reason } | null }
// An older version comes back read-only, with isLatest false.
export const getRequirementApi = (requirementId, version) => getData(`/requirements/${requirementId}`, version ? { version } : {});

// Admin only. The server writes an audit entry, then returns { phone } (the full number).
export const revealRequirementPhoneApi = (requirementId, reason) => postData(`/requirements/${requirementId}/reveal-phone`, { reason });

// Admin only: what RannCX originally sent (phone numbers masked). The reason is saved in the audit log.
export const getRawPayloadApi = (requirementId, reason, version) => postData(`/requirements/${requirementId}/raw-payload`, { reason, version });
