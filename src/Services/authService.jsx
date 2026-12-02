import { getData, postData, putData } from "./apiServices";

// Login: { email, password } -> { user }. Both tokens come as httpOnly cookies.
export const loginWithEmail = (data) => postData("/auth/login", data);

// Who is logged in and what may they do: { user, permissions }
export const getMeApi = () => getData("/auth/me");

// Ends this browser's session on the server and clears both cookies. Works even if the access token expired.
export const logoutApi = () => postData("/auth/logout");

// Ends the session on EVERY device of this user (needs a valid login).
export const logoutAllApi = () => postData("/auth/logout-all");

// { email } -> always the same answer; if the account exists, an email with a reset link is sent
// (link: <frontend>/reset-password?token=..., valid 30 minutes, works once).
export const forgotPasswordApi = (data) => postData("/auth/forgot-password", data);

// { token, newPassword } -> password changed, every session ended (log in again).
export const resetPasswordApi = (data) => postData("/auth/reset-password", data);

// ---- Old template endpoints below: each one is rewritten in its own step (signup/verify = Step 6,
// profile = Step 5b). Do not use them for DTC until then. ----
export const verifyEmailApi = (token) =>
  getData(`/auth/verify-email?token=${token}`);
export const getProfileApi = () => getData("/userInfo/get");
export const addProfileApi = (data) => postData("/userInfo/add", data);
export const updateProfileApi = (data) => putData("/userInfo/update", data);
export const uploadFaceIndexApi = (formData) =>
  postData("/uploadFile/faceIndexes", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
