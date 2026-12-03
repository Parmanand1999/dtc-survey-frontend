// Same role names as the backend. Use them only to SHOW or PICK a role (e.g. the officers form).
// To decide what a user may do, check a permission instead (constants/permissions.js).
export const ROLES = {
  ADMIN: "admin",
  OFFICER: "officer",
};

export const ROLE_OPTIONS = [
  { value: ROLES.OFFICER, label: "Officer" },
  { value: ROLES.ADMIN, label: "Admin" },
];
