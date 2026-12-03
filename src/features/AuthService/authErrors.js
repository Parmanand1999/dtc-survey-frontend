import { toast } from "react-toastify";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";

// Turns a failed auth call into a user-friendly toast, based on the backend error code.
export const showAuthError = (error, fallback = "Something went wrong. Please try again.") => {
  switch (getErrorCode(error)) {
    case "ACCOUNT_LOCKED":
      toast.error("Too many wrong attempts. Your account is locked for 30 minutes, or ask an admin to unlock it.");
      break;
    case "TOO_MANY_REQUESTS": {
      // Retry-After is in seconds (the backend exposes this header via CORS).
      const seconds = Number(error.response?.headers?.["retry-after"]);
      toast.error(
        seconds
          ? `Too many attempts. Please try again in ${Math.ceil(seconds / 60)} minute(s).`
          : "Too many attempts. Please try again later.",
      );
      break;
    }
    default:
      // The backend message says why (wrong password, account disabled, email could not be sent...).
      // No toast when there was no server answer: axiosInstance already showed a network toast.
      if (error.response) toast.error(getErrorMessage(error, fallback));
  }
};
