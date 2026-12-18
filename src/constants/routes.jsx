import { ClipboardList, FileText, LayoutDashboard, ListChecks, MessageSquareWarning, LifeBuoy, MapPin, Settings, ShieldCheck, TriangleAlert, Users } from "lucide-react";
import { PERMISSIONS } from "./permissions";

// Sidebar menu. Each item shows only if the user has its `permission` (no permission = everyone).
// DTC module items (Requirements, Review...) get added as each module is built.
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
      {
        title: "Requirements",
        url: "/requirements",
        icon: ClipboardList,
        permission: PERMISSIONS.REQUIREMENTS_VIEW,
      },
      {
        title: "Review queue",
        url: "/review",
        icon: ListChecks,
        permission: PERMISSIONS.REVIEW_MANAGE,
      },
      {
        title: "Issues",
        url: "/issues",
        icon: MessageSquareWarning,
        permission: PERMISSIONS.REVIEW_MANAGE,
      },
      {
        title: "Master data",
        url: "/master-data",
        icon: MapPin,
        permission: PERMISSIONS.DASHBOARD_VIEW,
      },
      {
        title: "Admin",
        url: "/admin",
        icon: Users,
        permission: PERMISSIONS.USERS_MANAGE,
      },
      {
        title: "Settings",
        url: "/settings",
        icon: Settings,
        permission: PERMISSIONS.SETTINGS_MANAGE,
      },
    ],
  },
  {
    groupLabel: "COMPLIANCE AND SUPPORT",
    items: [
      {
        title: "Incident log",
        url: "/incidents",
        icon: TriangleAlert,
        permission: PERMISSIONS.SETTINGS_MANAGE,
      },
      {
        title: "Support",
        url: "/support",
        icon: LifeBuoy,
        permission: PERMISSIONS.SETTINGS_MANAGE,
      },
      {
        title: "Service report",
        url: "/service-report",
        icon: FileText,
        permission: PERMISSIONS.SETTINGS_MANAGE,
      },
      {
        title: "Privacy notice",
        url: "/privacy-notice",
        icon: ShieldCheck,
        permission: PERMISSIONS.SETTINGS_MANAGE,
      },
    ],
  },
];

export const SIDEBAR_NAV_ITEMS = SIDEBAR_NAV_GROUPS.flatMap((group) => group.items);
