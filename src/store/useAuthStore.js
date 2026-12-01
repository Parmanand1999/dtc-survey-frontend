import { create } from "zustand";
import { persist } from "zustand/middleware";

// Logged-in user only. NO tokens here: the backend keeps both tokens in httpOnly cookies
// and the browser sends them by itself (axios withCredentials: true).
const useAuthStore = create(
  persist(
    (set) => ({
      user: null, // { userId, name, email, mobile, department, designation, role, status, lastLoginAt }

      login: ({ user }) => set({ user }),

      logout: () => set({ user: null }),
    }),
    {
      name: "auth-storage", // localStorage key, so a page reload keeps the user
    },
  ),
);

export default useAuthStore;
