import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { acceptInviteApi, getInviteApi } from "@/Services/authService";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";
import AuthLayout, { AuthField, AuthSubmitButton } from "./AuthLayout";
import { NEW_PASSWORD_HINT, newPasswordSchema } from "./authSchemas";
import { showAuthError } from "./authErrors";

const schema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm the password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const linkClass = "text-white hover:text-[#FFE8A3] transition-colors font-medium hover:underline";

const Message = ({ title, children }) => (
  <AuthLayout title={title}>
    <div className="space-y-4 text-center text-sm text-blue-50">
      {children}
      <Link to="/login" className={`${linkClass} block text-xs`}>
        Back to login
      </Link>
    </div>
  </AuthLayout>
);

// The officer opened the invitation email: /activate?token=...
const Activate = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [invite, setInvite] = useState(null); // { name, email } once the link is confirmed
  const [invalid, setInvalid] = useState(!token);
  const [loadError, setLoadError] = useState(null); // could not check the link (network, too many requests)
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (!token) return undefined;
    let ignore = false; // the page was left before the answer came

    getInviteApi(token)
      .then((res) => {
        if (!ignore) setInvite(res.data.data);
      })
      .catch((error) => {
        if (ignore) return;
        if (getErrorCode(error) === "INVALID_INVITE_TOKEN") setInvalid(true);
        else setLoadError(getErrorMessage(error, "Could not check the link. Please reload the page."));
      });

    return () => {
      ignore = true;
    };
  }, [token]);

  const onSubmit = async ({ password }) => {
    setLoading(true);
    try {
      await acceptInviteApi({ token, password });
      toast.success("Your account is active. Please log in.");
      navigate("/login", { replace: true });
    } catch (error) {
      if (getErrorCode(error) === "INVALID_INVITE_TOKEN") setInvalid(true);
      else showAuthError(error);
    } finally {
      setLoading(false);
    }
  };

  if (invalid) {
    return (
      <Message title="Link expired">
        <p>This invitation link is invalid, has expired or was already used.</p>
        <p>Ask your administrator to send a new invitation.</p>
      </Message>
    );
  }

  if (loadError) {
    return (
      <Message title="Please try again">
        <p role="alert">{loadError}</p>
      </Message>
    );
  }

  if (!invite) {
    return (
      <AuthLayout title="Please wait">
        <p className="text-center text-sm text-blue-50">Checking your invitation...</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Activate account" subtitle={`Welcome ${invite.name}. Set a password for ${invite.email}`}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <AuthField
          id="password"
          label={`Password (${NEW_PASSWORD_HINT})`}
          type="password"
          autoComplete="new-password"
          error={errors.password}
          {...register("password")}
        />
        <AuthField
          id="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          {...register("confirmPassword")}
        />
        <AuthSubmitButton loading={loading}>Activate account</AuthSubmitButton>
      </form>
    </AuthLayout>
  );
};

export default Activate;
