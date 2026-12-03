import { NavMain } from "@/components/layout/NavMain";
import { NavUser } from "@/components/layout/NavUser";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { SIDEBAR_NAV_GROUPS } from "@/constants/routes.jsx";
import { APP_CONFIG } from "@/config/appConfig";

export function AppSidebar({ ...props }) {
  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-sidebar-border"
      {...props}
    >
      {/* Text logo until a real DTC logo image is available */}
      <SidebarHeader className="h-16 px-3 border-b border-sidebar-border flex items-center justify-center">
        <div className="flex flex-col items-center justify-center w-full h-full">
          <span className="text-xl font-black text-sidebar-primary leading-none">
            {APP_CONFIG.appShortName}
          </span>
          {/* Full name is hidden when the sidebar is collapsed to icons */}
          <span className="text-[9px] font-bold text-sidebar-foreground tracking-wider uppercase group-data-[collapsible=icon]:hidden">
            {APP_CONFIG.appName}
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        <NavMain groups={SIDEBAR_NAV_GROUPS} />
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        {/* NavUser reads the logged-in user from the store itself */}
        <NavUser />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
