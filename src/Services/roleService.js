import { getData } from "./apiServices";

// Roles and permissions. Admin only ("users:manage"). Read-only: roles are set in code.

// -> { permissions: [{ key, label }], roles: [{ key, label, permissions: [key] }] }
export const listRolesApi = () => getData("/roles");
