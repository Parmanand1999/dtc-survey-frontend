import { create } from "zustand";
import { persist } from "zustand/middleware";

// Logged-in user + access token.
// The refresh token is NOT here: the backend keeps it in an httpOnly cookie that JS cannot read.
// TEMPORARY (Step 1): persist saves accessToken in localStorage so a page reload keeps you logged in.
// Step 2 moves the token to memory only and restores it on reload via POST /auth/refresh.
const useAuthStore = create(
  persist(
    (set) => ({
      user: null, // { userId, name, email, mobile, department, designation, role, status, lastLoginAt }
      accessToken: null,

      // Same shape as the login response data: { user, accessToken }
      login: ({ user, accessToken }) => set({ user, accessToken }),

      logout: () => set({ user: null, accessToken: null }),
    }),
    {
      name: "auth-storage",
    },
  ),
);

export default useAuthStore;
