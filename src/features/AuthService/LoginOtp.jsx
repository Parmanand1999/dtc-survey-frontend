import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { getMeApi, resendLoginOtpApi, verifyLoginOtpApi } from "@/Services/authService";
import useAuthStore from "@/store/useAuthStore";
import { getErrorCode } from "@/utils/apiError";
import { startSessionClock } from "@/utils/sessionActivity";
import AuthLayout, { AuthField, AuthSubmitButton } from "./AuthLayout";
import { showAuthError } from "./authErrors";

const schema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

const linkButtonClass =
  "text-white hover:text-[#FFE8A3] transition-colors font-medium hover:underline cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:no-underline disabled:hover:text-white";

// The backend gives times as "seconds from now"; we turn them into clock times to count down.
const toDeadlines = ({ expiresInSeconds, resendAfterSeconds }) => ({
  expiresAt: Date.now() + expiresInSeconds * 1000,
  resendAt: Date.now() + resendAfterSeconds * 1000,
});

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// Login, step 2: the 6-digit code from the email.
// challenge = answer of step 1. onBack = start again with email + password.
const LoginOtp = ({ email, challenge, onBack }) => {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [deadlines, setDeadlines] = useState(() => toDeadlines(challenge));
  const [now, setNow] = useState(() => Date.now());

  // Redraw every second so the countdowns move.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const secondsLeft = Math.max(0, Math.ceil((deadlines.expiresAt - now) / 1000));
  const resendWait = Math.max(0, Math.ceil((deadlines.resendAt - now) / 1000));

  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { otp: "" } });

  const onSubmit = async ({ otp }) => {
    setLoading(true);
    try {
      // 1. Check the code: the backend sets the token cookies.
      await verifyLoginOtpApi({ loginSessionId: challenge.loginSessionId, otp });
      // 2. Who am I + what may I do: { user, permissions } (the menu and routes need the permissions).
      const me = await getMeApi();
      const { user, permissions } = me.data.data;

      startSessionClock();
      login({ user, permissions });
      toast.success(`Welcome, ${user.name}!`);
      navigate("/", { replace: true });
    } catch (error) {
      if (getErrorCode(error) === "INVALID_OTP") {
        setError("otp", { message: "Wrong or expired code. Try again, or ask for a new code." });
      } else {
        showAuthError(error, "Login failed. Please try again.");
        if (getErrorCode(error) === "ACCOUNT_LOCKED") onBack();
      }
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    setResending(true);
    try {
      const res = await resendLoginOtpApi({ loginSessionId: challenge.loginSessionId });
      setDeadlines(toDeadlines(res.data.data));
      setNow(Date.now());
      resetField("otp");
      toast.success("A new code has been sent to your email.");
    } catch (error) {
      const code = getErrorCode(error);
      if (code === "INVALID_OTP") {
        // The login itself has expired: no new code is possible.
        toast.error("This login has expired. Please sign in again.");
        onBack();
      } else {
        showAuthError(error);
        if (code === "ACCOUNT_LOCKED" || code === "OTP_RESEND_LIMIT") onBack();
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout title="Verify it's you" subtitle={`Enter the 6-digit code sent to ${email}`}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <AuthField
          id="otp"
          label="Login code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="6-digit code"
          autoFocus
          error={errors.otp}
          {...register("otp")}
        />

        <p className="text-xs text-blue-100/90">
          {secondsLeft > 0 ? `Code expires in ${formatTime(secondsLeft)}` : "The code has expired. Ask for a new one."}
        </p>

        <AuthSubmitButton loading={loading}>Verify and sign in</AuthSubmitButton>

        <div className="flex justify-between text-xs">
          <button type="button" onClick={onBack} className={linkButtonClass}>
            Back to sign in
          </button>
          <button type="button" onClick={onResend} disabled={resending || resendWait > 0} className={linkButtonClass}>
            {resendWait > 0 ? `Resend code in ${resendWait}s` : "Resend code"}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
};

export default LoginOtp;
