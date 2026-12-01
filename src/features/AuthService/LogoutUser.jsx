import useAuthStore from "@/store/useAuthStore";
import { logoutApi, logoutAllApi } from "@/Services/authService";

// Log out of this browser.
// 1. The API ends the session on the server and clears the cookies.
// 2. Clearing the user in the store is enough for the UI: ProtectedLayout then shows the login page.
// If the API fails (e.g. offline) we still log out locally; axiosInstance has already shown a toast.
export const logoutUser = async () => {
  try {
    await logoutApi();
  } catch {
    // nothing to do: still log out below
  }
  useAuthStore.getState().logout();
};

// Log out of every device (other browsers, phones). Same pattern.
export const logoutAllDevices = async () => {
  try {
    await logoutAllApi();
  } catch {
    // nothing to do: still log out below
  }
  useAuthStore.getState().logout();
};
