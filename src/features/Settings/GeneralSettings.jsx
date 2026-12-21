import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSettingsApi, updateSettingsApi } from "@/Services/settingsService";
import { getDashboardDataQualityApi } from "@/Services/dashboardService";
import { formatDate } from "@/utils/formatDate";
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
  const [master, setMaster] = useState(null); // when the master data last changed, so the number can be judged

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

    getDashboardDataQualityApi()
      .then((res) => !ignore && setMaster(res.data.data.masterData))
      .catch(() => {}); // the setting still works without this line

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
    <form onSubmit={onSubmit} className="flex max-w-xl flex-col gap-2 rounded-xl border border-input bg-card p-4 shadow-xs">
      <label htmlFor="staleAfterDays" className="text-sm font-semibold">
        Warn when the master data is older than (days)
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id="staleAfterDays"
          type="number"
          min={1}
          max={365}
          step={1}
          value={days}
          onChange={(e) => setDays(e.target.value)}
          disabled={saving}
          className="h-9 w-28"
        />
        <Button type="submit" disabled={saving || !hasChanges}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
      {fieldError && <p className="text-xs text-destructive">{fieldError}</p>}
      {master?.lastChangedAt && (
        <p className="text-xs text-muted-foreground">
          Master data last changed on <strong className="text-foreground">{formatDate(master.lastChangedAt, "d MMM yyyy")}</strong> (
          {master.daysOld === 0 ? "today" : `${master.daysOld} ${master.daysOld === 1 ? "day" : "days"} ago`})
          {master.stale ? <span className="font-semibold text-amber-700"> · The warning is showing now</span> : null}
        </p>
      )}
    </form>
  );
};

export default GeneralSettings;
