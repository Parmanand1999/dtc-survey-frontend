import { useState } from "react";
import IncidentLog from "./IncidentLog";
import ReportsSettings from "./ReportsSettings";

// The Settings screen (admin only). Tabs follow the prototype; Retention and deletion and
// Support and service reports are added here when those features are built.
const TABS = [
  { id: "reports", label: "Reports and general", Panel: ReportsSettings },
  { id: "incidents", label: "Incident log", Panel: IncidentLog },
];

const SettingsPage = () => {
  const [active, setActive] = useState(TABS[0].id);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Settings</h2>
        <p className="text-xs text-muted-foreground">Admin only. Every change here is written to the audit log.</p>
      </div>

      <div role="tablist" aria-label="Settings sections" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`settings-tab-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls={`settings-panel-${tab.id}`}
            onClick={() => setActive(tab.id)}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${
              active === tab.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Every tab stays mounted and is only hidden, so a half-filled form is not lost when you switch tabs. */}
      {TABS.map(({ id, Panel }) => (
        <div
          key={id}
          role="tabpanel"
          id={`settings-panel-${id}`}
          aria-labelledby={`settings-tab-${id}`}
          hidden={active !== id}
        >
          <Panel />
        </div>
      ))}
    </div>
  );
};

export default SettingsPage;
