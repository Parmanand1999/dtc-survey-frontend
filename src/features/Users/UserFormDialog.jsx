import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import CustomButton from "@/components/common/Buttons/CustomButton";
import ConfirmationModal from "@/components/common/ConfirmationModal";
import { ROLES, ROLE_OPTIONS } from "@/constants/roles";
import { createUserApi, updateUserApi } from "@/Services/userService";
import { getErrorCode, getErrorDetails, getErrorMessage } from "@/utils/apiError";
import { buildUserSchema } from "./userSchemas";

const Field = ({ id, label, error, children }) => (
  <div className="space-y-1">
    <label htmlFor={id} className="block text-xs font-semibold text-muted-foreground">
      {label}
    </label>
    {children}
    {error && <p className="text-xs font-medium text-destructive">{error.message}</p>}
  </div>
);

// Only send what has a value: the backend rejects empty strings.
const withoutEmpty = (data) => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== ""));

// Add (user = null) or edit an officer account.
const UserFormDialog = ({ user, isSelf, onClose, onSaved }) => {
  const isEdit = Boolean(user);
  const [saving, setSaving] = useState(false);
  const schema = useMemo(() => buildUserSchema(user), [user]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      mobile: user?.mobile ?? "",
      role: user?.role ?? ROLES.OFFICER,
      department: user?.department ?? "",
      designation: user?.designation ?? "",
    },
  });

  // A role change is asked about first. { email, role, ...rest } waits here until the admin agrees.
  const [pendingRoleChange, setPendingRoleChange] = useState(null);
  const roleLabel = (value) => ROLE_OPTIONS.find((option) => option.value === value)?.label ?? value;

  const onSubmit = (data) => {
    if (isEdit && !isSelf && data.role !== user.role) {
      setPendingRoleChange(data);
      return;
    }
    return save(data);
  };

  const save = async ({ email, role, ...rest }) => {
    setSaving(true);
    try {
      if (isEdit) {
        // An admin cannot change their own role, so it is not sent for their own account.
        await updateUserApi(user.userId, withoutEmpty(isSelf ? rest : { ...rest, role }));
        toast.success("Account updated.");
      } else {
        const res = await createUserApi(withoutEmpty({ ...rest, email, role }));
        if (res.data.data.inviteSent) toast.success("Account created. The invitation email has been sent.");
        else toast.warning("Account created, but the invitation email could not be sent. Use \"Resend invite\".");
      }
      onSaved();
    } catch (error) {
      const code = getErrorCode(error);
      const details = getErrorDetails(error);
      if (code === "EMAIL_ALREADY_EXISTS") {
        setError("email", { message: getErrorMessage(error) });
      } else if (code === "VALIDATION_ERROR" && details.length) {
        details.forEach(({ field, message }) => setError(field, { message }));
      } else if (error.response) {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setSaving(false);
      setPendingRoleChange(null);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit officer" : "Add officer"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-3 sm:grid-cols-2">
          <Field id="name" label="Name" error={errors.name}>
            <Input id="name" {...register("name")} />
          </Field>
          <Field id="email" label={isEdit ? "Email (cannot be changed)" : "Email"} error={errors.email}>
            <Input id="email" type="email" readOnly={isEdit} className={isEdit ? "bg-muted" : ""} {...register("email")} />
          </Field>
          <Field id="mobile" label="Mobile" error={errors.mobile}>
            <Input id="mobile" type="tel" inputMode="numeric" maxLength={10} {...register("mobile")} />
          </Field>
          <Field id="role" label={isSelf ? "Role (you cannot change your own)" : "Role"} error={errors.role}>
            <select
              id="role"
              disabled={isSelf}
              className="h-8 w-full rounded-lg border border-input bg-card px-2 text-sm disabled:opacity-60"
              {...register("role")}
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="department" label="Department (optional)" error={errors.department}>
            <Input id="department" {...register("department")} />
          </Field>
          <Field id="designation" label="Designation (optional)" error={errors.designation}>
            <Input id="designation" {...register("designation")} />
          </Field>

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <CustomButton variant="outline" onClick={onClose}>
              Cancel
            </CustomButton>
            <CustomButton type="submit" loading={saving}>
              {isEdit ? "Save changes" : "Create account"}
            </CustomButton>
          </div>
        </form>

        <ConfirmationModal
          openConfirmModal={Boolean(pendingRoleChange)}
          handleConfirmation={() => save(pendingRoleChange)}
          handleCancel={() => !saving && setPendingRoleChange(null)}
          loading={saving}
          type="warning"
          buttonText="Change role"
          fullDescTex={
            pendingRoleChange
              ? `Change ${user.name} from ${roleLabel(user.role)} to ${roleLabel(pendingRoleChange.role)}? The new permissions apply on their next request.`
              : ""
          }
          confButtonCassName="bg-primary"
        />
      </DialogContent>
    </Dialog>
  );
};

export default UserFormDialog;
