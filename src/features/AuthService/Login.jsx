import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { useNavigate, Link } from "react-router-dom";
import { getMeApi, loginWithEmail } from "@/Services/authService";
import useAuthStore from "@/store/useAuthStore";
import { getErrorCode, getErrorDetails, getErrorMessage } from "@/utils/apiError";
import AuthLayout, { AuthField, AuthSubmitButton } from "./AuthLayout";
import { emailSchema, passwordSchema } from "./authSchemas";

const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

// Turns a failed login into a user-friendly toast, based on the backend error code.
const showLoginError = (error) => {
  switch (getErrorCode(error)) {
    case "ACCOUNT_LOCKED":
      toast.error("Too many wrong attempts. Your account is locked for 30 minutes, or ask an admin to unlock it.");
      break;
    case "TOO_MANY_REQUESTS": {
      // Retry-After is in seconds (the backend exposes this header via CORS).
      const seconds = Number(error.response?.headers?.["retry-after"]);
      toast.error(
        seconds
          ? `Too many login attempts. Please try again in ${Math.ceil(seconds / 60)} minute(s).`
          : "Too many login attempts. Please try again later."
      );
      break;
    }
    default:
      // INVALID_CREDENTIALS, ACCOUNT_NOT_ACTIVE (message says why: pending approval, disabled...) etc.
      // No toast when there was no server answer: axiosInstance already showed a network toast.
      if (error.response) toast.error(getErrorMessage(error, "Login failed. Please try again."));
  }
};

const Login = () => {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      // 1. Login: the backend sets the token cookies.
      await loginWithEmail(formData);
      // 2. Who am I + what may I do: { user, permissions } (the menu and routes need the permissions).
      const me = await getMeApi();
      const { user, permissions } = me.data.data;

      login({ user, permissions });
      toast.success(`Welcome, ${user.name}!`);
      navigate("/", { replace: true });
    } catch (error) {
      // 422: put each backend field error under its input instead of a toast.
      const details = getErrorDetails(error);
      if (getErrorCode(error) === "VALIDATION_ERROR" && details.length) {
        details.forEach(({ field, message }) => setError(field, { message }));
      } else {
        showLoginError(error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome" subtitle="Please enter your login details">
      {/* noValidate: let Zod show the messages instead of the browser's own popups */}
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
      </form>
    </AuthLayout>
  );
};

export default Login;
