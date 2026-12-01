import { LayoutDashboard } from "lucide-react";
import useAuth from "@/hooks/useAuth";
import { APP_CONFIG } from "@/config/appConfig";

// Placeholder until the backend dashboard API exists: greets the user and shows their role.
const DashBoard = () => {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-6 p-6 w-full max-w-6xl mx-auto">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Welcome, {user?.name}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          You are signed in to {APP_CONFIG.appName} as{" "}
          <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
            {user?.role}
          </span>
        </p>
      </div>

      <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
        <LayoutDashboard className="mx-auto h-8 w-8 text-slate-300" />
        <p className="mt-3 text-sm font-medium text-slate-700">Dashboard numbers will appear here</p>
        <p className="mt-1 text-xs text-slate-500">They will be added once the dashboard API is ready.</p>
      </div>
    </div>
  );
};

export default DashBoard;
