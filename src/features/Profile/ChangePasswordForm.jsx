import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { Input } from "@/components/ui/input";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { changePasswordApi } from "@/Services/authService";
import useAuthStore from "@/store/useAuthStore";
import { NEW_PASSWORD_HINT, newPasswordSchema } from "@/features/AuthService/authSchemas";
import { showAuthError } from "@/features/AuthService/authErrors";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";

const schema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm the password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const FIELDS = [
  { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { name: "newPassword", label: `New password (${NEW_PASSWORD_HINT})`, autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" },
];

const ChangePasswordForm = () => {
  const logout = useAuthStore((state) => state.logout);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async ({ currentPassword, newPassword }) => {
    setLoading(true);
    try {
      await changePasswordApi({ currentPassword, newPassword });
      toast.success("Password changed. Please log in again.");
      logout(); // the backend ended every session; ProtectedLayout now shows the login page
    } catch (error) {
      if (getErrorCode(error) === "INVALID_CURRENT_PASSWORD") {
        setError("currentPassword", { message: getErrorMessage(error) });
      } else {
        showAuthError(error);
      }
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-sm space-y-3">
      {FIELDS.map(({ name, label, autoComplete }) => (
        <div key={name} className="space-y-1">
          <label htmlFor={name} className="block text-xs font-semibold text-muted-foreground">
            {label}
          </label>
          <Input id={name} type="password" autoComplete={autoComplete} {...register(name)} />
          {errors[name] && <p className="text-xs font-medium text-destructive">{errors[name].message}</p>}
        </div>
      ))}
      <p className="text-xs text-muted-foreground">After the change you are signed out on every device.</p>
      <CustomButton type="submit" loading={loading}>
        Change password
      </CustomButton>
    </form>
  );
};

export default ChangePasswordForm;
