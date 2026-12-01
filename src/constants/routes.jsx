import { LayoutDashboard } from "lucide-react";
import { PERMISSIONS } from "./permissions";

// Sidebar menu. Each item shows only if the user has its `permission` (no permission = everyone).
// DTC module items (Users, Requirements, Review...) get added as each module is built.
export const SIDEBAR_NAV_GROUPS = [
  {
    groupLabel: "MAIN MENU",
    items: [
      {
        title: "Dashboard",
        url: "/",
        icon: LayoutDashboard,
        permission: PERMISSIONS.DASHBOARD_VIEW,
      },
    ],
  },
];

export const SIDEBAR_NAV_ITEMS = SIDEBAR_NAV_GROUPS.flatMap((group) => group.items);
