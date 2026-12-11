import { getData, patchData } from "./apiServices";

// Roles and permissions. Admin only ("users:manage").

// -> { permissions: [{ key, label }], roles: [{ key, label, permissions: [key] }] }
export const listRolesApi = () => getData("/roles");

// Sends the FULL list the role should have from now on. Answer: the role table after the change.
// Error codes: ADMIN_PERMISSION_LOCKED (the admin role must keep "users:manage"), VALIDATION_ERROR.
export const updateRolePermissionsApi = (role, permissions) =>
  patchData(`/roles/${role}/permissions`, { permissions });
