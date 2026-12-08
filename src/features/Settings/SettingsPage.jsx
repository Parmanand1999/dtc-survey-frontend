import { useState } from "react";
import ReportsSettings from "./ReportsSettings";
import RetentionPanel from "./RetentionPanel";

// The Settings screen (admin only): things that are set once and change how the portal behaves.
// Incident log, Support and Privacy notice have their own pages (menu group "Compliance and support").
const TABS = [
  { id: "reports", label: "Reports and general", Panel: ReportsSettings },
  { id: "retention", label: "Retention and deletion", Panel: RetentionPanel },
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
