import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPasswordApi } from "@/Services/authService";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";
import AuthLayout, { AuthField, AuthSubmitButton } from "./AuthLayout";
import { NEW_PASSWORD_HINT, newPasswordSchema } from "./authSchemas";

const schema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm the password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const linkClass = "text-white hover:text-[#FFE8A3] transition-colors font-medium hover:underline";

// Step 2 of "forgot password": the user opened the emailed link /reset-password?token=...
const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(false);
  // No token in the URL, or the backend said the link is wrong/expired/already used.
  const [linkInvalid, setLinkInvalid] = useState(!token);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async ({ newPassword }) => {
    setLoading(true);
    try {
      await resetPasswordApi({ token, newPassword });
      toast.success("Your password has been changed. Please log in with the new password.");
      navigate("/login", { replace: true });
    } catch (error) {
      if (getErrorCode(error) === "INVALID_RESET_TOKEN") {
        setLinkInvalid(true);
      } else if (error.response) {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  };

  if (linkInvalid) {
    return (
      <AuthLayout title="Link expired">
        <div className="space-y-4 text-center text-sm text-blue-50">
          <p>This reset link is invalid, has expired or was already used.</p>
          <Link to="/forgot-password" className={`${linkClass} block text-xs`}>
            Get a new reset link
          </Link>
          <Link to="/login" className={`${linkClass} block text-xs`}>
            Back to login
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Set new password" subtitle={`Choose a password: ${NEW_PASSWORD_HINT}`}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <AuthField
          id="newPassword"
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.newPassword}
          {...register("newPassword")}
        />
        <AuthField
          id="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          {...register("confirmPassword")}
        />
        <AuthSubmitButton loading={loading}>Set password</AuthSubmitButton>
        <div className="text-center text-xs">
          <Link to="/login" className={linkClass}>
            Back to login
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};

export default ResetPassword;
