import { NavLink, Outlet } from "react-router-dom";
import useAuth from "@/hooks/useAuth";
import { PERMISSIONS } from "@/constants/permissions";

// The "Admin" menu page and its tabs (as in the prototype).
// Complete data export is added here when it is built.
const TABS = [
  { to: "/admin/officers", label: "Officers", permission: PERMISSIONS.USERS_MANAGE },
  { to: "/admin/roles", label: "Roles", permission: PERMISSIONS.USERS_MANAGE },
  { to: "/admin/audit-log", label: "Audit log", permission: PERMISSIONS.AUDIT_VIEW },
  { to: "/admin/complete-export", label: "Complete data export", permission: PERMISSIONS.AUDIT_VIEW },
];

const AdminLayout = () => {
  const { can } = useAuth();

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
        {TABS.filter((tab) => can(tab.permission)).map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `rounded-full border px-4 py-2 text-sm font-semibold ${
                isActive ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-foreground"
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
};

export default AdminLayout;
