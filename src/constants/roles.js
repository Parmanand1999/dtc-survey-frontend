// Same role names as the backend (config/permissions.js). Compared case-insensitively in useAuth.
export const ROLES = {
  ADMIN: "admin",
  OFFICER: "officer",
  VIEWER: "viewer",
};

export const ALL_ROLES = Object.values(ROLES);
