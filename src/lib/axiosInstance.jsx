import useAuthStore from "@/store/useAuthStore";
import axios from "axios";
import { toast } from "react-toastify";
import { getErrorCode } from "@/utils/apiError";
import { markRefreshed } from "@/utils/sessionActivity";

// The "/api/v1" prefix lives only here, so service files just write "/auth/login".
const BASE_URL = `${import.meta.env.VITE_API_BASE_URL}/api/v1`;
const TIMEOUT = Number(import.meta.env.VITE_TIMEOUT) || 15000;
// A free ngrok address answers a browser with a warning page instead of the API, unless this header is sent
const NGROK_HEADERS = BASE_URL.includes(".ngrok") ? { "ngrok-skip-browser-warning": "true" } : {};

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT,
  // Sends the httpOnly accessToken / refreshToken cookies with every request.
  // That is all the auth the web app needs: no token in JS, no Authorization header.
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...NGROK_HEADERS,
  },
});

// ---------- Refresh ----------

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// POST /auth/refresh with plain axios (not axiosInstance), so its own 401 can never start another refresh.
// The browser sends the refresh cookie and stores the new cookies by itself.
const callRefresh = () => axios.post(`${BASE_URL}/auth/refresh`, null, { withCredentials: true, headers: NGROK_HEADERS });

// Backend rule: if two refreshes race (e.g. two tabs), one gets INVALID_REFRESH_TOKEN although the
// session is fine. Wait 1 second (the winner's new cookie arrives) and try once more.
async function refreshSession() {
  try {
    await callRefresh();
  } catch (error) {
    if (getErrorCode(error) !== "INVALID_REFRESH_TOKEN") throw error;
    await wait(1000);
    await callRefresh();
  }
  markRefreshed();
}

// Only ONE refresh at a time: if 3 requests expire together, all 3 wait for the same refresh.
let refreshing = null;
function refreshOnce() {
  if (!refreshing) {
    refreshing = refreshSession().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

// Called while the officer is active, so the backend does not end the session as idle.
export async function keepSessionAlive() {
  markRefreshed(); // set first, so the next tick does not start a second try
  try {
    await refreshOnce();
  } catch (error) {
    if (error.response?.status === 401) endSession(); // network problems are retried later
  }
}

// Session is over: forget the user. ProtectedLayout then shows the login page by itself.
function endSession() {
  if (!useAuthStore.getState().user) return; // already logged out, nothing to say
  useAuthStore.getState().logout();
  toast.info("Your session has ended. Please log in again.", { toastId: "session-ended" });
}

// ---------- Response interceptor ----------
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    // 1. No answer from the server
    if (!navigator.onLine) {
      toast.error("You are offline. Please check your internet connection.");
      return Promise.reject(error);
    }
    if (error.code === "ECONNABORTED") {
      toast.error("The server is taking too long to respond. Please try again.");
      return Promise.reject(error);
    }
    if (!error.response) {
      toast.error("Unable to reach the server. Please try again later.");
      return Promise.reject(error);
    }

    const code = getErrorCode(error);
    const original = error.config;

    // 2. Access token expired: refresh, then repeat the same request once.
    if (code === "TOKEN_EXPIRED" && !original._retry) {
      original._retry = true;
      try {
        await refreshOnce();
        return axiosInstance(original);
      } catch (refreshError) {
        if (refreshError.response) endSession(); // server said no -> log out (network error -> stay)
        return Promise.reject(refreshError);
      }
    }

    // 3. Not logged in any more (logged out, disabled, password changed...): refresh won't help.
    if (code === "UNAUTHORIZED" || code === "INVALID_TOKEN") {
      endSession();
    }

    // 4. Everything else (wrong password, 422, 403...) is handled by the screen.
    return Promise.reject(error);
  }
);

export default axiosInstance;
