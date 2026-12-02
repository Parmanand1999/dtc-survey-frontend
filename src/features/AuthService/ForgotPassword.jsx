import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { forgotPasswordApi } from "@/Services/authService";
import { getErrorMessage } from "@/utils/apiError";
import AuthLayout, { AuthField, AuthSubmitButton } from "./AuthLayout";
import { emailSchema } from "./authSchemas";

const schema = z.object({ email: emailSchema });

const backToLoginClass = "text-white hover:text-[#FFE8A3] transition-colors font-medium hover:underline";

// Step 1 of "forgot password": ask for the email. The backend emails a reset link
// (opens /reset-password?token=...). Its answer is the same whether the email exists or not,
// so this screen must not say "account not found".
const ForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState(null); // email the link was sent to -> show "check your email"

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async ({ email }) => {
    setLoading(true);
    try {
      await forgotPasswordApi({ email });
      setSentTo(email);
    } catch (error) {
      // e.g. 429 TOO_MANY_REQUESTS. No server answer -> axiosInstance already showed a toast.
      if (error.response) toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <AuthLayout title="Check your email">
        <div className="space-y-4 text-center text-sm text-blue-50">
          <p>
            If an account exists for <span className="font-semibold text-white">{sentTo}</span>, we have
            sent a link to reset your password.
          </p>
          <p className="text-xs text-blue-100/80">The link is valid for 30 minutes and can be used once.</p>
          <Link to="/login" className={`${backToLoginClass} block text-xs pt-2`}>
            Back to login
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot password" subtitle="Enter your email to get a reset link">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <AuthField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          error={errors.email}
          {...register("email")}
        />
        <AuthSubmitButton loading={loading}>Send reset link</AuthSubmitButton>
        <div className="text-center text-xs">
          <Link to="/login" className={backToLoginClass}>
            Back to login
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};

export default ForgotPassword;
