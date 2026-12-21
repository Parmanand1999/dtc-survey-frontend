import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { addPrivacyNoticeApi, recordDeletionRunApi } from "@/Services/settingsService";
import { getErrorDetails, getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { toIstInput } from "./incidentSchemas";
import { buildDeletionRun, deletionRunSchema, privacyNoticeSchema } from "./retentionSchemas";

const Field = ({ id, label, hint, error, children }) => (
  <div className="space-y-1">
    <label htmlFor={id} className="block text-xs font-semibold text-muted-foreground">
      {label}
    </label>
    {children}
    {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    {error && <p className="text-xs font-medium text-destructive">{error.message}</p>}
  </div>
);

const Shell = ({ title, onClose, children }) => (
  <Dialog open onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
);

// The same form behaviour for both dialogs: check, send, show errors under the fields.
const useSaveForm = ({ schema, defaultValues, send, success, onSaved }) => {
  const [saving, setSaving] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues });

  const submit = handleSubmit(async (values) => {
    setSaving(true);
    try {
      await send(values);
      toast.success(success);
      onSaved();
    } catch (error) {
      // A message for a field (also "this version already exists") goes under that field
      const details = getErrorDetails(error);
      if (details.length) {
        details.forEach(({ field, message }) => (field ? setError(field, { message }) : toast.error(message)));
      } else if (error.response) {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  });

  return { register, errors, submit, saving };
};

const Buttons = ({ onClose, saving, label }) => (
  <div className="flex justify-end gap-2 pt-2">
    <CustomButton variant="outline" onClick={onClose}>
      Cancel
    </CustomButton>
    <CustomButton type="submit" loading={saving}>
      {label}
    </CustomButton>
  </div>
);

// A new version starts from the text in use, so only the changed lines need typing
export const PrivacyNoticeDialog = ({ current, onClose, onSaved }) => {
  const { register, errors, submit, saving } = useSaveForm({
    schema: privacyNoticeSchema,
    defaultValues: { version: "", text: current?.text ?? "", textHi: current?.textHi ?? "" },
    send: addPrivacyNoticeApi,
    success: "Privacy notice version added.",
    onSaved,
  });

  return (
    <Shell title="Add privacy notice version" onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-3">
        <Field id="version" label="Version" hint="For example v1.0" error={errors.version}>
          <Input id="version" maxLength={20} {...register("version")} />
        </Field>
        <Field id="text" label="Notice and consent text in English" error={errors.text}>
          <Textarea id="text" rows={6} className="max-h-32" {...register("text")} />
        </Field>
        <Field
          id="textHi"
          label="Notice and consent text in Hindi"
          hint="Shown to citizens who choose Hindi on WhatsApp"
          error={errors.textHi}
        >
          <Textarea id="textHi" lang="hi" rows={6} className="max-h-32" {...register("textHi")} />
        </Field>
        <p className="text-xs text-muted-foreground">
          This version is in use as soon as you save, recorded as approved by you. It cannot be edited or removed later.
        </p>
        <Buttons onClose={onClose} saving={saving} label="Approve and save" />
      </form>
    </Shell>
  );
};

export const ViewNoticeDialog = ({ notice, onClose }) => (
  <Shell title={`Privacy notice ${notice.version}`} onClose={onClose}>
    <p className="text-xs text-muted-foreground">
      Approved by {notice.approvedByName} on {formatIst(notice.approvedAt)}
    </p>
    <div className="max-h-80 space-y-3 overflow-y-auto text-sm">
      <div>
        <p className="mb-1 text-xs font-semibold text-muted-foreground">English</p>
        <p className="whitespace-pre-wrap">{notice.text}</p>
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold text-muted-foreground">Hindi</p>
        {notice.textHi ? (
          <p lang="hi" className="whitespace-pre-wrap">
            {notice.textHi}
          </p>
        ) : (
          <p className="text-muted-foreground">Not added. This version was saved before Hindi text was kept, so citizens who choose Hindi see the English text.</p>
        )}
      </div>
    </div>
  </Shell>
);

export const DeletionRunDialog = ({ onClose, onSaved }) => {
  const { register, errors, submit, saving } = useSaveForm({
    schema: deletionRunSchema,
    defaultValues: { ranAt: "", scope: "", recordCount: "", certificateNo: "" },
    send: (values) => recordDeletionRunApi(buildDeletionRun(values)),
    success: "Deletion recorded.",
    onSaved,
  });

  return (
    <Shell title="Record a deletion" onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-3">
        <p className="text-xs text-muted-foreground">
          This only records a deletion that was already done. Nothing is deleted by the portal.
        </p>
        <Field id="ranAt" label="Deleted on (Indian time)" error={errors.ranAt}>
          <Input id="ranAt" type="datetime-local" max={toIstInput(new Date().toISOString())} {...register("ranAt")} />
        </Field>
        <Field id="scope" label="What was deleted" error={errors.scope}>
          <Textarea id="scope" rows={3} {...register("scope")} />
        </Field>
        <Field id="recordCount" label="Number of records" error={errors.recordCount}>
          <Input id="recordCount" inputMode="numeric" {...register("recordCount")} />
        </Field>
        <Field id="certificateNo" label="Certificate number (optional)" error={errors.certificateNo}>
          <Input id="certificateNo" maxLength={100} {...register("certificateNo")} />
        </Field>
        <Buttons onClose={onClose} saving={saving} label="Record deletion" />
      </form>
    </Shell>
  );
};
