import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { createIncidentApi, updateIncidentApi } from "@/Services/incidentService";
import { getErrorCode, getErrorDetails, getErrorMessage } from "@/utils/apiError";
import {
  INCIDENT_STATUS_OPTIONS,
  INCIDENT_TYPE_OPTIONS,
  buildIncidentPayload,
  incidentSchema,
  toIstInput,
} from "./incidentSchemas";

const selectClass = "h-8 w-full rounded-lg border border-input bg-card px-2 text-sm";

const Field = ({ id, label, hint, error, children, className = "" }) => (
  <div className={`space-y-1 ${className}`}>
    <label htmlFor={id} className="block text-xs font-semibold text-muted-foreground">
      {label}
    </label>
    {children}
    {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    {error && <p className="text-xs font-medium text-destructive">{error.message}</p>}
  </div>
);

// Record a new incident (incident = null) or edit one. Times are entered in Indian time.
const IncidentFormDialog = ({ incident, onClose, onSaved }) => {
  const isEdit = Boolean(incident);
  const [saving, setSaving] = useState(false);
  const latest = toIstInput(new Date().toISOString()); // the time pickers stop at "now"

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(incidentSchema),
    defaultValues: {
      startedAt: toIstInput(incident?.startedAt),
      type: incident?.type ?? "outage",
      description: incident?.description ?? "",
      notifiedAt: toIstInput(incident?.notifiedAt),
      rootCause: incident?.rootCause ?? "",
      status: incident?.status ?? "open",
    },
  });

  const onSubmit = async (values) => {
    const payload = buildIncidentPayload(values, incident);
    if (isEdit && Object.keys(payload).length === 0) {
      onClose(); // nothing was changed, so there is nothing to save
      return;
    }

    setSaving(true);
    try {
      if (isEdit) await updateIncidentApi(incident.incidentId, payload);
      else await createIncidentApi(payload);
      toast.success(isEdit ? "Incident updated." : "Incident recorded.");
      onSaved();
    } catch (error) {
      const details = getErrorDetails(error);
      if (getErrorCode(error) === "VALIDATION_ERROR" && details.length) {
        // A message for a field goes under that field; one for the whole form goes in a toast.
        details.forEach(({ field, message }) => (field ? setError(field, { message }) : toast.error(message)));
      } else if (error.response) {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit incident" : "Record incident"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3 sm:grid-cols-2">
          <Field id="startedAt" label="Started (Indian time)" error={errors.startedAt}>
            <Input id="startedAt" type="datetime-local" max={latest} {...register("startedAt")} />
          </Field>
          <Field id="type" label="Type" error={errors.type}>
            <select id="type" className={selectClass} {...register("type")}>
              {INCIDENT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="description" label="What happened" error={errors.description} className="sm:col-span-2">
            <Textarea id="description" rows={3} {...register("description")} />
          </Field>
          <Field
            id="notifiedAt"
            label="DTC notified (Indian time, optional)"
            hint="Leave empty if DTC has not been told yet."
            error={errors.notifiedAt}
          >
            <Input id="notifiedAt" type="datetime-local" max={latest} {...register("notifiedAt")} />
          </Field>
          <Field id="status" label="Status" error={errors.status}>
            <select id="status" className={selectClass} {...register("status")}>
              {INCIDENT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="rootCause"
            label="Root cause (optional)"
            hint="Required to close the incident."
            error={errors.rootCause}
            className="sm:col-span-2"
          >
            <Textarea id="rootCause" rows={3} {...register("rootCause")} />
          </Field>

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <CustomButton variant="outline" onClick={onClose}>
              Cancel
            </CustomButton>
            <CustomButton type="submit" loading={saving}>
              {isEdit ? "Save changes" : "Record incident"}
            </CustomButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default IncidentFormDialog;
