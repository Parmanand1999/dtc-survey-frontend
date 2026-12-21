import { useEffect, useState } from "react";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Link, Outlet, useLocation } from "react-router-dom";
import useAuthStore from "@/store/useAuthStore";
import { getMeApi } from "@/Services/authService";
import { SIDEBAR_NAV_ITEMS } from "@/constants/routes";
import { APP_CONFIG } from "@/config/appConfig";
import IdleTimeout from "@/features/Session/IdleTimeout";
import { loadAnswerOptions } from "@/features/Requirements/answerOptions";
import { registerAnswerLabels } from "@/features/Requirements/requirementLabels";
import { registerCategoryLabels } from "@/features/Issues/issueLabels";

// Header title = the sidebar item for this page (same name in the menu and the header).
// "/users/123" also matches the "/users" item. Pages that are not in the menu are listed here.
const OTHER_PAGE_TITLES = { "/profile": "My Profile" };

const getPageTitle = (pathname) => {
  const item = SIDEBAR_NAV_ITEMS.find(
    (i) => i.url === pathname || (i.url !== "/" && pathname.startsWith(`${i.url}/`)),
  );
  return item?.title ?? OTHER_PAGE_TITLES[pathname] ?? APP_CONFIG.appName;
};

export default function MainLayout() {
  const { pathname } = useLocation();
  const user = useAuthStore((state) => state.user);
  const login = useAuthStore((state) => state.login);

  // Every time the app opens (also after a reload): get a fresh user + permissions,
  // so a role change by an admin applies at once. If the session is dead, the 401 from
  // this call sends the user to the login page (see axiosInstance), so a stale user never stays.
  useEffect(() => {
    getMeApi()
      .then((res) => login(res.data.data))
      .catch(() => {}); // errors are already handled by axiosInstance
  }, [login]);

  // The answer labels are needed before a page is drawn
  const [labelsReady, setLabelsReady] = useState(false);
  useEffect(() => {
    loadAnswerOptions().then((questions) => {
      registerAnswerLabels(questions);
      registerCategoryLabels(questions);
      setLabelsReady(true);
    });
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-[#f8fafc] text-slate-800 font-sans">
      {!APP_CONFIG.bypassAuth && <IdleTimeout />}
      <SidebarProvider>
        <AppSidebar />

        <main className="flex flex-1 flex-col overflow-hidden bg-[#f8fafc]">
          <header className="h-16 shrink-0 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between shadow-2xs z-10">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-slate-600 hover:text-slate-900" />
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {getPageTitle(pathname)}
              </h1>
            </div>

            {/* First letter of the user's name; opens My Profile */}
            <Link
              to="/profile"
              aria-label="My profile"
              title={`${user?.name ?? ""} · My profile`}
              className="w-9 h-9 rounded-full bg-[#818cf8] text-white font-bold flex items-center justify-center text-sm shadow-xs hover:ring-2 hover:ring-[#818cf8]/40 focus-visible:ring-2 focus-visible:ring-[#818cf8]"
            >
              {user?.name?.charAt(0).toUpperCase()}
            </Link>
          </header>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-4 bg-[#f8fafc]">
            {labelsReady && <Outlet />}
          </div>
        </main>
      </SidebarProvider>
    </div>
  );
}
