import { Navigate, Outlet } from "react-router-dom";
import useAuth from "@/hooks/useAuth";

// Wraps routes that need a permission:
//   { element: <PermissionGuard permission={PERMISSIONS.USERS_MANAGE} />, children: [...] }
// Without the permission the user goes to /unauthorized. (The backend checks it again on every API call.)
const PermissionGuard = ({ permission }) => {
  const { can } = useAuth();

  return can(permission) ? <Outlet /> : <Navigate to="/unauthorized" replace />;
};

export default PermissionGuard;
