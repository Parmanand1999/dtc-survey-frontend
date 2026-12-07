// Same names as the backend (src/config/permissions.js). GET /auth/me returns the user's list.
// Routes, menu items and buttons check a PERMISSION, never a role name: if the backend gives a role
// more or fewer permissions, the frontend needs no change.
export const PERMISSIONS = Object.freeze({
  DASHBOARD_VIEW: "dashboard:view",
  REQUIREMENTS_VIEW: "requirements:view", // records with personal data masked
  REQUIREMENTS_VIEW_PII: "requirements:view_pii", // records with full personal data
  REVIEW_MANAGE: "review:manage",
  QUERY_USE: "query:use",
  EXPORT_CREATE: "export:create",
  USERS_MANAGE: "users:manage",
  MASTERDATA_MANAGE: "masterdata:manage",
  AUDIT_VIEW: "audit:view",
  SETTINGS_MANAGE: "settings:manage",
});
