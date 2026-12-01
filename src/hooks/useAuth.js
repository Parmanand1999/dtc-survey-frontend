import useAuthStore from "@/store/useAuthStore";
import { APP_CONFIG } from "@/config/appConfig";

// Who is logged in, and what may they do.
//   const { user, can } = useAuth();
//   if (can(PERMISSIONS.USERS_MANAGE)) { ...show the button... }
const useAuth = () => {
  const user = useAuthStore((state) => state.user);
  const permissions = useAuthStore((state) => state.permissions);

  const isAuthenticated = APP_CONFIG.bypassAuth || Boolean(user);

  // true if the user has this permission. No permission given = allowed for every logged-in user.
  const can = (permission) =>
    APP_CONFIG.bypassAuth ||
    !APP_CONFIG.enableRBAC ||
    !permission ||
    permissions.includes(permission);

  return { user, isAuthenticated, can };
};

export default useAuth;
