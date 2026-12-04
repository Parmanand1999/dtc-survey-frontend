import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { loginWithEmail } from "@/Services/authService";
import { getErrorCode, getErrorDetails } from "@/utils/apiError";
import { clearSignedOutIdle, wasSignedOutIdle } from "@/utils/sessionActivity";
import { APP_CONFIG } from "@/config/appConfig";
import AuthLayout, { AuthField, AuthSubmitButton } from "./AuthLayout";
import { emailSchema, passwordSchema } from "./authSchemas";
import { showAuthError } from "./authErrors";
import LoginOtp from "./LoginOtp";

const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

// Login has two steps on this one page:
//   1. email + password -> the backend emails a code
//   2. <LoginOtp> checks the code and logs the user in
const Login = () => {
  const [loading, setLoading] = useState(false);
  const [step2, setStep2] = useState(null); // { email, challenge } once the password was accepted
  const [idleNotice, setIdleNotice] = useState(wasSignedOutIdle);

  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const res = await loginWithEmail(formData);
      resetField("password"); // do not keep the password while waiting for the code
      clearSignedOutIdle();
      setIdleNotice(false);
      setStep2({ email: formData.email, challenge: res.data.data });
    } catch (error) {
      // 422: put each backend field error under its input instead of a toast.
      const details = getErrorDetails(error);
      if (getErrorCode(error) === "VALIDATION_ERROR" && details.length) {
        details.forEach(({ field, message }) => setError(field, { message }));
      } else {
        showAuthError(error, "Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (step2) {
    return <LoginOtp email={step2.email} challenge={step2.challenge} onBack={() => setStep2(null)} />;
  }

  return (
    <AuthLayout title="Welcome" subtitle="Please enter your login details">
      {/* noValidate: let Zod show the messages instead of the browser's own popups */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {idleNotice && (
          <p role="status" className="rounded-md bg-warning px-3 py-2 text-xs text-warning-foreground">
            Your session ended after {APP_CONFIG.idleMinutes} minutes without activity. Please sign in again.
          </p>
        )}
        <AuthField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          error={errors.email}
          {...register("email")}
        />
        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter password"
          error={errors.password}
          {...register("password")}
        />

        <div className="flex justify-end text-xs pt-1">
          <Link
            to="/forgot-password"
            className="text-white hover:text-[#FFE8A3] transition-colors font-medium hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        <AuthSubmitButton loading={loading}>Sign In</AuthSubmitButton>
        <p className="text-center text-xs text-blue-100/90">Accounts are created by the DTC administrator.</p>
      </form>
    </AuthLayout>
  );
};

export default Login;
