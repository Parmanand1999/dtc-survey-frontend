import { create } from "zustand";
import { persist } from "zustand/middleware";

// Logged-in user + what they may do. NO tokens here: the backend keeps both tokens in httpOnly
// cookies and the browser sends them by itself (axios withCredentials: true).
const useAuthStore = create(
  persist(
    (set) => ({
      user: null, // { userId, name, email, role }
      permissions: [], // e.g. ["dashboard:view", "users:manage"]

      // Called with the GET /auth/me answer: { user, permissions }.
      // This is saved in localStorage, so keep only what the layout needs (no mobile number etc.).
      login: ({ user, permissions }) =>
        set({
          user: { userId: user.userId, name: user.name, email: user.email, role: user.role },
          permissions,
        }),

      logout: () => set({ user: null, permissions: [] }),
    }),
    {
      name: "auth-storage", // localStorage key, so a page reload keeps the user
    },
  ),
);

export default useAuthStore;
