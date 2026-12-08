import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { createTicketApi, updateTicketApi } from "@/Services/ticketService";
import { getErrorCode, getErrorDetails, getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";
import { toIstInput } from "./incidentSchemas";
import {
  TICKET_SEVERITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
  buildTicketChanges,
  newTicketSchema,
  ticketUpdateSchema,
} from "./ticketSchemas";

const selectClass = "h-8 w-full rounded-lg border border-input bg-card px-2 text-sm";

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

const Options = ({ list }) =>
  list.map((option) => (
    <option key={option.value} value={option.value}>
      {option.label}
    </option>
  ));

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

// Server errors: a message for a field goes under that field, anything else goes in a toast.
const showServerError = (error, setError) => {
  const details = getErrorDetails(error);
  if (getErrorCode(error) === "VALIDATION_ERROR" && details.length) {
    details.forEach(({ field, message }) => (field ? setError(field, { message }) : toast.error(message)));
  } else if (error.response) {
    toast.error(getErrorMessage(error));
  }
};

const RaiseForm = ({ onClose, onSaved }) => {
  const [saving, setSaving] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(newTicketSchema),
    defaultValues: { severity: "normal", subject: "" },
  });

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const res = await createTicketApi(values);
      toast.success(`Ticket ${res.data.data.ticket.ticketNo} raised.`);
      onSaved();
    } catch (error) {
      showServerError(error, setError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3">
      <Field id="severity" label="Severity" error={errors.severity}>
        <select id="severity" className={selectClass} {...register("severity")}>
          <Options list={TICKET_SEVERITY_OPTIONS} />
        </select>
      </Field>
      <Field id="subject" label="Subject" error={errors.subject}>
        <Input id="subject" maxLength={200} {...register("subject")} />
      </Field>
      <Buttons onClose={onClose} saving={saving} label="Raise ticket" />
    </form>
  );
};

const UpdateForm = ({ ticket, onClose, onSaved }) => {
  const [saving, setSaving] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(ticketUpdateSchema(ticket.raisedAt)),
    defaultValues: { acknowledgedAt: toIstInput(ticket.acknowledgedAt), status: ticket.status },
  });

  const onSubmit = async (values) => {
    const changes = buildTicketChanges(values, ticket);
    if (Object.keys(changes).length === 0) {
      onClose(); // nothing was changed, so there is nothing to save
      return;
    }

    setSaving(true);
    try {
      await updateTicketApi(ticket.ticketId, changes);
      toast.success(`Ticket ${ticket.ticketNo} updated.`);
      onSaved();
    } catch (error) {
      showServerError(error, setError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3">
      {/* Read only: severity and subject cannot be changed after a ticket is raised */}
      <div className="rounded-lg bg-muted p-3 text-sm">
        <p className="font-semibold">{ticket.subject}</p>
        <p className="text-xs text-muted-foreground">
          {ticket.severityLabel} · raised {formatIst(ticket.raisedAt)}
        </p>
      </div>
      <Field
        id="acknowledgedAt"
        label="Acknowledged (Indian time)"
        hint="Leave empty if it has not been acknowledged yet."
        error={errors.acknowledgedAt}
      >
        <Input
          id="acknowledgedAt"
          type="datetime-local"
          min={toIstInput(ticket.raisedAt)}
          max={toIstInput(new Date().toISOString())}
          {...register("acknowledgedAt")}
        />
      </Field>
      <Field id="status" label="Status" error={errors.status}>
        <select id="status" className={selectClass} {...register("status")}>
          <Options list={TICKET_STATUS_OPTIONS} />
        </select>
      </Field>
      <Buttons onClose={onClose} saving={saving} label="Save changes" />
    </form>
  );
};

// Raise a new ticket (ticket = null) or update one.
const TicketFormDialog = ({ ticket, onClose, onSaved }) => (
  <Dialog open onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{ticket ? `Update ${ticket.ticketNo}` : "Raise a ticket"}</DialogTitle>
      </DialogHeader>
      {ticket ? (
        <UpdateForm ticket={ticket} onClose={onClose} onSaved={onSaved} />
      ) : (
        <RaiseForm onClose={onClose} onSaved={onSaved} />
      )}
    </DialogContent>
  </Dialog>
);

export default TicketFormDialog;
