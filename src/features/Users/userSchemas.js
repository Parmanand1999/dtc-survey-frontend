import { z } from "zod";
import { emailSchema } from "@/features/AuthService/authSchemas";
import { ROLES } from "@/constants/roles";

// Same rules as the backend (user.validation.js).
const optionalText = (label) => z.string().trim().max(100, `${label} must be at most 100 characters`);

const MOBILE = /^[6-9]\d{9}$/;

// user = null when adding. When editing, email is not part of the form, and a field that already
// has a value cannot be emptied (the backend has no way to clear it).
export const buildUserSchema = (user) => {
  const keepIfSet = (schema, field, label) =>
    user?.[field] ? schema.refine((value) => value !== "", `${label} cannot be removed`) : schema;

  const mobileRequired = !user || Boolean(user.mobile);

  return z.object({
    name: z.string().trim().min(1, "Name is required").max(100, "Name must be at most 100 characters"),
    email: user ? z.string() : emailSchema,
    mobile: z
      .string()
      .trim()
      .refine((value) => (value === "" ? !mobileRequired : MOBILE.test(value)), "Enter a valid 10-digit Indian mobile number"),
    role: z.enum([ROLES.ADMIN, ROLES.OFFICER]),
    department: keepIfSet(optionalText("Department"), "department", "Department"),
    designation: keepIfSet(optionalText("Designation"), "designation", "Designation"),
  });
};
