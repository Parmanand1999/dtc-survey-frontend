import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { Plus } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { Input } from "@/components/ui/input";
import { deletionRunColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { getSettingsApi, listDeletionRunsApi, updateSettingsApi } from "@/Services/settingsService";
import { getErrorDetails, getErrorMessage } from "@/utils/apiError";
import { formatCount } from "@/utils/formatNumber";
import { buildRetentionChanges, retentionSchema } from "./retentionSchemas";
import { DeletionRunDialog } from "./RetentionDialogs";
import { usePagedList } from "./usePagedList";

const PERIODS = [
  { name: "surveyDays", label: "Survey records (days)" },
  { name: "logDays", label: "Audit, export and incident logs (days)" },
];

const RetentionPeriods = () => {
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(retentionSchema), defaultValues: { surveyDays: "", logDays: "" } });

  // Puts the server's values in the form
  const show = (retention) => {
    setSaved(retention);
    reset({ surveyDays: String(retention.surveyDays), logDays: String(retention.logDays) });
  };

  useEffect(() => {
    let ignore = false;

    getSettingsApi()
      .then((res) => {
        if (ignore) return;
        const { retention } = res.data.data;
        setSaved(retention);
        reset({ surveyDays: String(retention.surveyDays), logDays: String(retention.logDays) });
      })
      .catch((error) => {
        if (!ignore && error.response) toast.error(getErrorMessage(error, "Could not load the retention periods."));
      });

    return () => {
      ignore = true;
    };
  }, [reset]);

  const onSubmit = async (values) => {
    const changes = buildRetentionChanges(values, saved);
    if (!changes) {
      show(saved); // e.g. "0365" typed for 365: nothing to save
      return;
    }

    setSaving(true);
    try {
      const res = await updateSettingsApi(changes);
      show(res.data.data.retention);
      toast.success("Retention period saved and recorded in the audit log.");
    } catch (error) {
      const details = getErrorDetails(error);
      if (details.length) {
        details.forEach(({ field, message }) => setError(field.replace("retention.", ""), { message }));
      } else if (error.response) {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-wrap items-start gap-4 rounded-xl border border-input bg-card p-4 shadow-xs">
      <h3 className="w-full text-sm font-semibold">Keep data for</h3>
      {PERIODS.map(({ name, label }) => (
        <div key={name} className="space-y-1">
          <label htmlFor={name} className="block text-xs font-semibold text-muted-foreground">
            {label}
          </label>
          <Input id={name} inputMode="numeric" className="h-9 w-32" disabled={!saved || saving} {...register(name)} />
          {errors[name] && <p className="text-xs font-medium text-destructive">{errors[name].message}</p>}
        </div>
      ))}
      <CustomButton type="submit" loading={saving} disabled={!saved || !isDirty} className="mt-5">
        Save
      </CustomButton>
    </form>
  );
};

// The "Retention and deletion" tab of the Settings screen (RFP 8.6, 8.8).
// The privacy notice has its own page (features/PrivacyNotice).
const RetentionPanel = () => {
  const runs = usePagedList(listDeletionRunsApi, "Could not load the deletion records.");
  const [adding, setAdding] = useState(false); // the "record a deletion" form

  return (
    <div className="flex flex-col gap-4">
      <RetentionPeriods />

      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold" title="Records of data that was deleted, with the certificate number. Times are Indian time.">
            Deletion records{" "}
            <span className="text-sm font-semibold text-muted-foreground tabular-nums">
              {runs.loading ? "Loading…" : `${formatCount(runs.total)} ${runs.total === 1 ? "record" : "records"}`}
            </span>
          </h3>
          <CustomButton onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Record deletion
          </CustomButton>
        </div>
        <DataTable
          columns={deletionRunColumns}
          data={runs.data?.runs ?? []}
          totalCount={runs.total}
          loading={runs.loading}
          pagination={runs.pagination}
          setPagination={runs.setPagination}
        />
      </section>

      {adding && (
        <DeletionRunDialog
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            runs.reload();
          }}
        />
      )}
    </div>
  );
};

export default RetentionPanel;
