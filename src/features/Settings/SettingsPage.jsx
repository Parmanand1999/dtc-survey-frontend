import { useState } from "react";
import GeneralSettings from "./GeneralSettings";
import RetentionPanel from "./RetentionPanel";

// The Settings screen (admin only): things that are set once and change how the portal behaves.
// Incident log, Support and Privacy notice have their own pages (menu group "Compliance and support").
const TABS = [
  { id: "general", label: "General", note: "When the dashboard warns that the master data is old.", Panel: GeneralSettings },
  { id: "retention", label: "Retention and deletion", note: "How long data is kept. The portal never deletes anything by itself.", Panel: RetentionPanel },
];

const SettingsPage = () => {
  const [active, setActive] = useState(TABS[0].id);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <div role="tablist" aria-label="Settings sections" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl bg-muted p-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`settings-tab-${tab.id}`}
              aria-selected={active === tab.id}
              aria-controls={`settings-panel-${tab.id}`}
              onClick={() => setActive(tab.id)}
              className={`flex h-8 cursor-pointer items-center rounded-lg px-3 text-[13px] font-semibold transition-colors ${
                active === tab.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{TABS.find((tab) => tab.id === active).note} Every change is written to the audit log.</p>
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
