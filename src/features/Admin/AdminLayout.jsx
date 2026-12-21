import { NavLink, Outlet, useLocation } from "react-router-dom";
import useAuth from "@/hooks/useAuth";
import { PERMISSIONS } from "@/constants/permissions";

// The "Admin" menu page and its tabs (as in the prototype).
// Complete data export is added here when it is built.
// note: one line under the tabs that says what the open tab is for
const TABS = [
  { to: "/admin/officers", label: "Officers", permission: PERMISSIONS.USERS_MANAGE, note: "Who can sign in to the portal." },
  { to: "/admin/roles", label: "Roles", permission: PERMISSIONS.USERS_MANAGE, note: "What an admin and an officer are allowed to do." },
  { to: "/admin/audit-log", label: "Audit log", permission: PERMISSIONS.AUDIT_VIEW, note: "Who did what, and when. Nothing here can be changed." },
  { to: "/admin/complete-export", label: "Complete data export", permission: PERMISSIONS.AUDIT_VIEW, note: "All the data in one download, for DTC." },
];

const AdminLayout = () => {
  const { can } = useAuth();
  const { pathname } = useLocation();
  const openTab = TABS.find((tab) => pathname.startsWith(tab.to));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <nav aria-label="Admin sections" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl bg-muted p-1">
          {TABS.filter((tab) => can(tab.permission)).map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex h-8 items-center rounded-lg px-3 text-[13px] font-semibold transition-colors ${
                  isActive ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
        <p className="text-xs text-muted-foreground">{openTab?.note}</p>
      </div>
      <Outlet />
    </div>
  );
};

export default AdminLayout;
