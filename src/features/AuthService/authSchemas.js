import { z } from "zod";

// Same rules as the backend (auth.validation.js), so most mistakes are caught before any API call.
// Used by login, activate, forgot/reset/change password and the officers form.

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid email address");

// Login: any password of the allowed length, so one set before the stronger rule still works.
export const passwordSchema = z
  .string()
  .min(1, "Password is required")
  .min(7, "Password must be more than 6 characters")
  .max(128, "Password must be at most 128 characters");

// Setting a password (activate, reset, change) also needs four kinds of character, like the backend.
export const NEW_PASSWORD_HINT = "7 or more characters, with A-Z, a-z, 0-9 and a symbol";
const PASSWORD_KINDS = [
  [/[A-Z]/, "a capital letter"],
  [/[a-z]/, "a small letter"],
  [/\d/, "a number"],
  [/[^A-Za-z0-9]/, "a special character"],
];
export const newPasswordSchema = passwordSchema.superRefine((value, ctx) => {
  const missing = PASSWORD_KINDS.filter(([pattern]) => !pattern.test(value)).map(([, name]) => name);
  if (missing.length) ctx.addIssue({ code: "custom", message: `Password must have ${missing.join(", ")}` });
});
