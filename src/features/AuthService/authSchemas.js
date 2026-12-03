import { z } from "zod";

// Same rules as the backend (auth.validation.js), so most mistakes are caught before any API call.
// Used by login, activate, forgot/reset/change password and the officers form.

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(1, "Password is required")
  .min(7, "Password must be more than 6 characters")
  .max(128, "Password must be at most 128 characters");
