import { LayoutDashboard } from "lucide-react";
import { ROLES } from "./roles";

// Sidebar menu. DTC module items (Users, Requirements, Review...) get added as each module is built.
export const SIDEBAR_NAV_GROUPS = [
  {
    groupLabel: "MAIN MENU",
    items: [
      {
        title: "Dashboard",
        url: "/",
        icon: LayoutDashboard,
        roles: [ROLES.User, ROLES.SUPER_ADMIN],
      },
    ],
  },
];

export const SIDEBAR_NAV_ITEMS = SIDEBAR_NAV_GROUPS.flatMap((group) => group.items);