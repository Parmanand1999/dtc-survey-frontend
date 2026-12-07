import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getSettingsApi, updateSettingsApi } from "@/Services/settingsService";
import { getErrorDetails, getErrorMessage } from "@/utils/apiError";

// The three periodic reports (RFP 7.12). The weekday and day of month are fixed by the system.
const REPORTS = [
  { key: "daily", label: "Daily", when: "Every day" },
  { key: "weekly", label: "Weekly", when: "Every Monday" },
  { key: "monthly", label: "Monthly", when: "1st of every month" },
];
const FORMATS = [
  { value: "pdf", label: "PDF" },
  { value: "excel", label: "Excel" },
];

// Server values -> what the form fields hold (everything is text, recipients are one comma-separated line).
const toForm = (data) => ({
  staleAfterDays: String(data.staleAfterDays),
  reports: Object.fromEntries(
    REPORTS.map(({ key }) => {
      const r = data.reports[key];
      return [key, { enabled: r.enabled, time: r.time, format: r.format, recipients: r.recipients.join(", ") }];
    }),
  ),
});

// "A@x.com, b@x.com ; a@x.com" -> ["a@x.com", "b@x.com"] (same cleaning as the server)
const parseRecipients = (text) => [
  ...new Set(
    text
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ),
];

// Compares the form with the last saved values and returns only what changed (the PATCH body).
const buildChanges = (saved, form) => {
  const changes = {};
  if (String(saved.staleAfterDays) !== form.staleAfterDays) changes.staleAfterDays = Number(form.staleAfterDays);

  const reports = {};
  for (const { key } of REPORTS) {
    const was = saved.reports[key];
    const now = form.reports[key];
    const diff = {};
    if (was.enabled !== now.enabled) diff.enabled = now.enabled;
    if (was.time !== now.time) diff.time = now.time;
    if (was.format !== now.format) diff.format = now.format;
    const list = parseRecipients(now.recipients);
    if (was.recipients.join(",") !== list.join(",")) diff.recipients = list;
    if (Object.keys(diff).length) reports[key] = diff;
  }
  if (Object.keys(reports).length) changes.reports = reports;

  return changes;
};

// "Reports and general" part of the prototype's Settings screen. Admin only.
// The other tabs (retention, incident log, support) are added when those features are built.
const SettingsPage = () => {
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saved, setSaved] = useState(null); // last values from the server
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState("");

  useEffect(() => {
    let ignore = false;

    getSettingsApi()
      .then((res) => {
        if (ignore) return;
        setSaved(res.data.data);
        setForm(toForm(res.data.data));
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

  if (loadFailed || !saved || !form) {
    return <p className="text-sm text-destructive">The settings could not be loaded. Please refresh the page.</p>;
  }

  const setReport = (key, patch) =>
    setForm((f) => ({ ...f, reports: { ...f.reports, [key]: { ...f.reports[key], ...patch } } }));

  const changes = buildChanges(saved, form);
  const hasChanges = Object.keys(changes).length > 0;

  const onSubmit = async (event) => {
    event.preventDefault();
    setFieldError("");

    const days = Number(form.staleAfterDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      setFieldError("Enter a whole number of days from 1 to 365.");
      return;
    }
    if (REPORTS.some(({ key }) => !form.reports[key].time)) {
      toast.error("Set a time for every report.");
      return;
    }
    if (!hasChanges) return;

    setSaving(true);
    try {
      const res = await updateSettingsApi(changes);
      setSaved(res.data.data);
      setForm(toForm(res.data.data));
      toast.success("Settings saved and recorded in the audit log.");
    } catch (error) {
      // 422: show the first field message (e.g. "Recipient must be a valid e-mail address")
      const first = getErrorDetails(error)[0]?.message;
      toast.error(first || getErrorMessage(error, "Could not save the settings."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Settings</h2>
        <p className="text-xs text-muted-foreground">Admin only. Every change here is written to the audit log.</p>
      </div>

      <section className="rounded-xl border bg-card" aria-labelledby="reports-heading">
        <div className="border-b px-4 py-3">
          <h3 id="reports-heading" className="text-sm font-semibold">
            Periodic report schedule
          </h3>
          <p className="text-xs text-muted-foreground">Daily, weekly and monthly reports (RFP 7.12).</p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Report</TableHead>
              <TableHead>When</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Format</TableHead>
              <TableHead>Send to (optional)</TableHead>
              <TableHead className="text-center">On</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {REPORTS.map(({ key, label, when }) => {
              const r = form.reports[key];
              return (
                <TableRow key={key}>
                  <TableCell className="font-semibold">{label}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{when}</TableCell>
                  <TableCell>
                    <Input
                      type="time"
                      aria-label={`${label} report time`}
                      value={r.time}
                      onChange={(e) => setReport(key, { time: e.target.value })}
                      disabled={saving}
                      className="w-32"
                    />
                  </TableCell>
                  <TableCell>
                    <select
                      aria-label={`${label} report format`}
                      value={r.format}
                      onChange={(e) => setReport(key, { format: e.target.value })}
                      disabled={saving}
                      className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {FORMATS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="text"
                      aria-label={`${label} report recipients`}
                      placeholder="name@example.com, other@example.com"
                      value={r.recipients}
                      onChange={(e) => setReport(key, { recipients: e.target.value })}
                      disabled={saving}
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <input
                      type="checkbox"
                      aria-label={`${label} report on`}
                      checked={r.enabled}
                      onChange={(e) => setReport(key, { enabled: e.target.checked })}
                      disabled={saving}
                      className="h-4 w-4"
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>

      <section className="flex max-w-xl flex-col gap-4 rounded-xl border bg-card p-4" aria-labelledby="general-heading">
        <h3 id="general-heading" className="text-sm font-semibold">
          General
        </h3>

        <div className="flex flex-col gap-1">
          <label htmlFor="staleAfterDays" className="text-sm font-semibold">
            Master data is stale after (days)
          </label>
          <p className="text-xs text-muted-foreground">
            The dashboard shows a stale-data warning after this many days. Allowed: 1 to 365.
          </p>
          <Input
            id="staleAfterDays"
            type="number"
            min={1}
            max={365}
            step={1}
            value={form.staleAfterDays}
            onChange={(e) => setForm((f) => ({ ...f, staleAfterDays: e.target.value }))}
            disabled={saving}
            className="w-32"
          />
          {fieldError && <p className="text-xs text-destructive">{fieldError}</p>}
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Sign out after inactivity (minutes)</span>
          <p className="text-xs text-muted-foreground">Set by the system. Shown for information only.</p>
          <p className="text-sm">{saved.sessionIdleMinutes}</p>
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving || !hasChanges}>
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
};

export default SettingsPage;
