import { getData, postData } from "./apiServices";

// ---------- Login (2 steps) ----------

// Step 1: { email, password } -> { loginSessionId, expiresInSeconds, resendAfterSeconds }.
// No cookies yet: the backend emails a 6-digit code.
export const loginWithEmail = (data) => postData("/auth/login", data);

// Step 2: { loginSessionId, otp } -> { user }. Now both tokens come as httpOnly cookies.
export const verifyLoginOtpApi = (data) => postData("/auth/login/verify-otp", data);

// { loginSessionId } -> a new code (allowed after 60 seconds, 3 times per login).
export const resendLoginOtpApi = (data) => postData("/auth/login/resend-otp", data);

// ---------- Invitation (the admin creates the account, the officer sets the password) ----------

// Is the link still good? -> { name, email }. Does not use the link up.
export const getInviteApi = (token) => getData(`/auth/invite/${encodeURIComponent(token)}`);

// { token, password } -> account activated. The link works once.
export const acceptInviteApi = (data) => postData("/auth/invite/accept", data);

// ---------- Session ----------

// Who is logged in and what may they do: { user, permissions }
export const getMeApi = () => getData("/auth/me");

// Ends this browser's session on the server and clears both cookies. Works even if the access token expired.
export const logoutApi = () => postData("/auth/logout");

// Ends the session on EVERY device of this user (needs a valid login).
export const logoutAllApi = () => postData("/auth/logout-all");

// ---------- Password ----------

// { email } -> always the same answer; if the account exists, an email with a reset link is sent
// (link: <frontend>/reset-password?token=..., valid 30 minutes, works once).
export const forgotPasswordApi = (data) => postData("/auth/forgot-password", data);

// { token, newPassword } -> password changed, every session ended (log in again).
export const resetPasswordApi = (data) => postData("/auth/reset-password", data);

// { currentPassword, newPassword } -> password changed, every session ended, including this one.
export const changePasswordApi = (data) => postData("/auth/change-password", data);
