import { z } from "zod";
import { fromIstInput } from "./incidentSchemas";

// Same rules as the backend (settings.validation.js and retention.validation.js).

const MAX_DAYS = 3650;

// Number fields hold text in the form; "1.5", "" and "abc" are not whole numbers.
const wholeNumber = (message, min, max) =>
  z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max, message);

const requiredText = (label, max) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} can have at most ${max} characters`);

export const retentionSchema = z.object({
  surveyDays: wholeNumber(`Enter a whole number of days from 1 to ${MAX_DAYS}`, 1, MAX_DAYS),
  logDays: wholeNumber(`Enter a whole number of days from 1 to ${MAX_DAYS}`, 1, MAX_DAYS),
});

// Only what changed, for PATCH /settings. null means nothing to save.
export const buildRetentionChanges = (values, saved) => {
  const retention = {};
  for (const field of ["surveyDays", "logDays"]) {
    if (Number(values[field]) !== saved[field]) retention[field] = Number(values[field]);
  }
  return Object.keys(retention).length ? { retention } : null;
};

export const privacyNoticeSchema = z.object({
  version: requiredText("Version", 20),
  text: requiredText("English notice text", 5000),
  textHi: requiredText("Hindi notice text", 5000),
});

export const deletionRunSchema = z.object({
  ranAt: z
    .string()
    .min(1, "Deletion time is required")
    .refine((value) => value === "" || new Date(fromIstInput(value)) <= new Date(), "Deletion time cannot be in the future"),
  scope: requiredText("What was deleted", 500),
  recordCount: wholeNumber("Enter a whole number, 0 or more", 0, 1_000_000_000),
  certificateNo: z.string().trim().max(100, "Certificate number can have at most 100 characters"),
});

export const buildDeletionRun = (values) => ({
  ranAt: fromIstInput(values.ranAt),
  scope: values.scope,
  recordCount: Number(values.recordCount),
  ...(values.certificateNo && { certificateNo: values.certificateNo }),
});
