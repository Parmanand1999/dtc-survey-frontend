import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSettingsApi, updateSettingsApi } from "@/Services/settingsService";
import { getErrorMessage } from "@/utils/apiError";

// The "General" tab of the Settings screen (the tab bar and heading are in SettingsPage).
// Only the stale-data limit lives here (RFP 5.8). Daily, weekly and monthly reports are made on the Dashboard, in its Reports tab.
const GeneralSettings = () => {
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saved, setSaved] = useState(null); // last value from the server
  const [days, setDays] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState("");

  useEffect(() => {
    let ignore = false;

    getSettingsApi()
      .then((res) => {
        if (ignore) return;
        setSaved(res.data.data.staleAfterDays);
        setDays(String(res.data.data.staleAfterDays));
        setLoading(false);
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the settings."));
        setLoadFailed(true);
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading settings…</p>;
  }

  if (loadFailed || saved === null) {
    return <p className="text-sm text-destructive">The settings could not be loaded. Please refresh the page.</p>;
  }

  const hasChanges = String(saved) !== days;

  const onSubmit = async (event) => {
    event.preventDefault();
    setFieldError("");

    const value = Number(days);
    if (!Number.isInteger(value) || value < 1 || value > 365) {
      setFieldError("Enter a whole number of days from 1 to 365.");
      return;
    }
    if (!hasChanges) return;

    setSaving(true);
    try {
      const res = await updateSettingsApi({ staleAfterDays: value });
      setSaved(res.data.data.staleAfterDays);
      setDays(String(res.data.data.staleAfterDays));
      toast.success("Settings saved and recorded in the audit log.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save the settings."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <section className="flex max-w-xl flex-col gap-4 rounded-xl border bg-card p-4" aria-labelledby="general-heading">
        <h3 id="general-heading" className="text-sm font-semibold">
          General
        </h3>

        <div className="flex flex-col gap-1">
          <label htmlFor="staleAfterDays" className="text-sm font-semibold">
            Master data is stale after (days)
          </label>
          <p className="text-xs text-muted-foreground">
            The Data quality tab of the Dashboard shows a warning when no stop or route was added or changed for this many
            days. Allowed: 1 to 365.
          </p>
          <Input
            id="staleAfterDays"
            type="number"
            min={1}
            max={365}
            step={1}
            value={days}
            onChange={(e) => setDays(e.target.value)}
            disabled={saving}
            className="w-32"
          />
          {fieldError && <p className="text-xs text-destructive">{fieldError}</p>}
        </div>
      </section>

      <div className="flex max-w-xl justify-end">
        <Button type="submit" disabled={saving || !hasChanges}>
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
};

export default GeneralSettings;
