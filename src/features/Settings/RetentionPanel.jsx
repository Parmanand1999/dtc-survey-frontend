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
import { buildRetentionChanges, retentionSchema } from "./retentionSchemas";
import { DeletionRunDialog } from "./RetentionDialogs";
import { usePagedList } from "./usePagedList";

const PERIODS = [
  { name: "surveyDays", label: "Survey records are kept for (days)" },
  { name: "logDays", label: "Audit, export and incident logs are kept for (days)" },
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
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <h3 className="text-sm font-semibold">Retention period</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {PERIODS.map(({ name, label }) => (
          <div key={name} className="space-y-1">
            <label htmlFor={name} className="block text-xs font-semibold text-muted-foreground">
              {label}
            </label>
            <Input id={name} inputMode="numeric" className="w-32" disabled={!saved || saving} {...register(name)} />
            {errors[name] && <p className="text-xs font-medium text-destructive">{errors[name].message}</p>}
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <CustomButton type="submit" loading={saving} disabled={!saved || !isDirty}>
          Save periods
        </CustomButton>
      </div>
    </form>
  );
};

// The "Retention and deletion" tab of the Settings screen (RFP 8.6, 8.8).
// The privacy notice has its own page (features/PrivacyNotice).
const RetentionPanel = () => {
  const runs = usePagedList(listDeletionRunsApi, "Could not load the deletion records.");
  const [adding, setAdding] = useState(false); // the "record a deletion" form

  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-2xl text-sm text-muted-foreground">
        What DTC has approved about keeping and removing data. The portal never deletes anything by itself.
      </p>

      <RetentionPeriods />

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">Deletion runs and certificates</h3>
            <p className="text-xs text-muted-foreground">Records of data that was deleted. Times are Indian time.</p>
          </div>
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
