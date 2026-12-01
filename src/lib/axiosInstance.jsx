import useAuthStore from "@/store/useAuthStore";
import axios from "axios";
import { toast } from "react-toastify";

// The "/api/v1" prefix lives only here, so service files just write "/auth/login".
const BASE_URL = `${import.meta.env.VITE_API_BASE_URL}/api/v1`;
const TIMEOUT = Number(import.meta.env.VITE_TIMEOUT) || 15000;

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT,
  // Lets the browser send/receive the httpOnly refresh-token cookie on cross-origin calls.
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Request: attach the access token (kept in memory/store, never in a cookie).
axiosInstance.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response: only problems where the server gave no answer are shown here.
// Errors WITH an answer ({ success:false, error:{code,message} }) are handled by each screen
// via utils/apiError.js. The 401 -> /auth/refresh logic is added in Step 2.
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!navigator.onLine) {
      toast.error("You are offline. Please check your internet connection.");
    } else if (error.code === "ECONNABORTED") {
      toast.error("The server is taking too long to respond. Please try again.");
    } else if (!error.response) {
      toast.error("Unable to reach the server. Please try again later.");
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
