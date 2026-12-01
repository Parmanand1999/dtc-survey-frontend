import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { Eye, EyeOff } from "lucide-react";
import { getMeApi, loginWithEmail } from "@/Services/authService";
import useAuthStore from "@/store/useAuthStore";
import { toast } from "react-toastify";
import { useNavigate, Link } from "react-router-dom";
import { APP_CONFIG } from "@/config/appConfig";
import { getErrorCode, getErrorDetails, getErrorMessage } from "@/utils/apiError";

// Same rules as the backend (auth.validation.js), so most mistakes are caught before any API call.
const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(7, "Password must be more than 6 characters")
    .max(128, "Password must be at most 128 characters"),
});

// Turns a failed login into a user-friendly toast, based on the backend error code.
const showLoginError = (error) => {
  switch (getErrorCode(error)) {
    case "ACCOUNT_LOCKED":
      toast.error("Too many wrong attempts. Your account is locked for 30 minutes, or ask an admin to unlock it.");
      break;
    case "TOO_MANY_REQUESTS": {
      // Retry-After is in seconds. The browser can read it only if the backend exposes it via CORS.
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
  const [showPassword, setShowPassword] = useState(false);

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
    <div className="min-h-screen w-full flex flex-col lg:flex-row font-sans bg-[#f8fafc] text-slate-800 selection:bg-blue-200">

      {/* LEFT SIDE: brand panel (large screens only) */}
      <div className="hidden lg:flex lg:w-[50%] bg-[#3456A7] text-white p-6 sm:p-10 lg:px-24 pt-10 lg:pt-12 pb-10 flex-col justify-center relative overflow-hidden shrink-0">
        <div className="max-w-lg mx-auto lg:mx-0 z-10 space-y-5">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-[35px] font-semibold tracking-tight text-[#67e8f9] leading-tight pb-3">
              {APP_CONFIG.appName}
            </h1>
            <div className="h-1 w-24 bg-[#38bdf8] rounded-full mt-1" />
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xl sm:text-2xl lg:text-[30px] font-normal text-white leading-snug">
              Officer Portal
            </h2>
            <p className="text-xs lg:text-[13px] text-blue-100/90 leading-relaxed font-normal max-w-md">
              Review citizen survey responses, track issues and act on what passengers need.
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: sign-in card */}
      <div className="flex-1 bg-[#f8fafc] p-4 sm:p-8 flex flex-col items-center justify-between min-h-screen overflow-y-auto">

        {/* Text logo until a real DTC logo image is available */}
        <div className="pt-2 pb-4 flex flex-col items-center">
          <span className="text-3xl font-black tracking-tight text-[#3456A7] leading-none">
            {APP_CONFIG.appShortName}
          </span>
          <span className="text-[10px] font-black text-[#3456A7] uppercase tracking-wider mt-0.5">
            {APP_CONFIG.appName}
          </span>
        </div>

        <div className="w-full max-w-sm bg-[#3456A7] rounded-2xl p-6 sm:p-8 shadow-2xl text-white my-auto border border-blue-400/20">
          <div className="text-center mb-6">
            <h2 className="text-xl sm:text-2xl font-bold tracking-wider text-white uppercase">
              WELCOME
            </h2>
            <p className="text-xs text-blue-100/90 mt-1 font-normal">
              Please enter your login details
            </p>
          </div>

          {/* noValidate: let Zod show the messages instead of the browser's own popups */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">

            <div className="space-y-1">
              <label htmlFor="email" className="text-xs font-semibold text-white block">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                {...register("email")}
                className="h-8 w-full rounded-md bg-white text-slate-900 text-sm focus:border-[#FFE8A3] focus:ring-2 focus:ring-[#FFE8A3]/50 border-none px-3 shadow-inner placeholder:text-slate-400"
              />
              {errors.email && (
                <p className="text-[#FFE8A3] text-xs mt-0.5 font-medium">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="password" className="text-xs font-semibold text-white block">
                Password
              </label>
              <div className="relative flex items-center">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  {...register("password")}
                  className="h-8 w-full rounded-md bg-white text-slate-900 text-sm focus:border-[#FFE8A3] focus:ring-2 focus:ring-[#FFE8A3]/50 border-none pl-3 pr-10 shadow-inner placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[#FFE8A3] text-xs mt-0.5 font-medium">{errors.password.message}</p>
              )}
            </div>

            <div className="flex justify-end text-xs pt-1">
              <Link
                to="/forgot-password"
                className="text-white hover:text-[#FFE8A3] transition-colors font-medium hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <CustomButton
              type="submit"
              loading={loading}
              disabled={loading}
              className="w-full h-10.5 bg-[#FFE8A3] hover:bg-[#ffd970] text-[#0d1738] font-bold rounded-full shadow-md transition-all active:scale-[0.98] text-sm flex items-center justify-center mt-3 cursor-pointer border-none"
            >
              Sign In
            </CustomButton>
          </form>
        </div>

        <div className="text-center text-[11px] text-slate-500 font-normal max-w-xs sm:max-w-sm mt-4 mb-2 leading-relaxed">
          Delhi Transport Corporation &middot; Authorised officers only
        </div>
      </div>
    </div>
  );
};

export default Login;
