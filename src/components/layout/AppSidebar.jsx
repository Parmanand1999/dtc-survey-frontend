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

const data = {
  user: {
    name: "Roadbuddy Admin",
    email: "admin@roadbuddy.com",
    avatar: "/avatars/shadcn.jpg",
  },
};

export function AppSidebar({ ...props }) {
  return (
    <Sidebar
      collapsible="icon"
      className="bg-white border-r border-slate-200/80 text-slate-700"
      {...props}
    >
      {/* Text logo until a real DTC logo image is available */}
      <SidebarHeader className="h-16 px-3 border-b border-slate-100 flex items-center justify-center">
        <div className="flex flex-col items-center justify-center w-full h-full">
          <span className="text-xl font-black text-[#3456A7] leading-none">
            {APP_CONFIG.appShortName}
          </span>
          {/* Full name is hidden when the sidebar is collapsed to icons */}
          <span className="text-[9px] font-bold text-[#3456A7] tracking-wider uppercase group-data-[collapsible=icon]:hidden">
            {APP_CONFIG.appName}
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        <NavMain groups={SIDEBAR_NAV_GROUPS} />
      </SidebarContent>

      <SidebarFooter className="border-t border-slate-100 p-2">
        <NavUser user={data.user} className="w-full" />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
