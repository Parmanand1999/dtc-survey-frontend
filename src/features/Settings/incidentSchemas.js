import { z } from "zod";

// Same rules as the backend (incidents.validation.js).

export const INCIDENT_TYPE_OPTIONS = [
  { value: "outage", label: "Service outage" },
  { value: "unauthorised_access", label: "Unauthorised access" },
  { value: "data_breach", label: "Data breach" },
  { value: "other", label: "Other incident" },
];

export const INCIDENT_STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

const TEXT_MAX = 2000;

// ---------- Times: the form works in Indian time (UTC+5:30, no daylight saving) ----------

const IST_OFFSET_MS = 330 * 60 * 1000;

// "2026-11-23T20:40:00.000Z" (from the API) -> "2026-11-24T02:10" (what <input type="datetime-local"> holds)
export const toIstInput = (iso) =>
  iso ? new Date(new Date(iso).getTime() + IST_OFFSET_MS).toISOString().slice(0, 16) : "";

// "2026-11-24T02:10" -> "2026-11-24T02:10:00+05:30" (what the API wants: a time WITH a zone)
export const fromIstInput = (value) => `${value}:00+05:30`;

const isFuture = (value) => new Date(fromIstInput(value)) > new Date();

// ---------- The form's rules ----------

export const incidentSchema = z
  .object({
    startedAt: z
      .string()
      .min(1, "Start time is required")
      .refine((value) => !isFuture(value), "Start time cannot be in the future"),
    type: z.enum(INCIDENT_TYPE_OPTIONS.map((option) => option.value)),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(TEXT_MAX, `Description can have at most ${TEXT_MAX} characters`),
    notifiedAt: z.string().refine((value) => value === "" || !isFuture(value), "DTC notified time cannot be in the future"),
    rootCause: z.string().trim().max(TEXT_MAX, `Root cause can have at most ${TEXT_MAX} characters`),
    status: z.enum(INCIDENT_STATUS_OPTIONS.map((option) => option.value)),
  })
  .superRefine((data, ctx) => {
    if (data.notifiedAt && new Date(fromIstInput(data.notifiedAt)) < new Date(fromIstInput(data.startedAt))) {
      ctx.addIssue({ code: "custom", path: ["notifiedAt"], message: "DTC notified time cannot be before the start time" });
    }
    if (data.status === "closed" && !data.rootCause) {
      ctx.addIssue({ code: "custom", path: ["rootCause"], message: "Root cause is required to close an incident" });
    }
  });

// What to send to the API. `values` is the checked form, `incident` is null when recording a new one.
// Adding: every filled field. Editing: only what changed (the API takes a partial change).
export const buildIncidentPayload = (values, incident) => {
  const startedAt = fromIstInput(values.startedAt);
  const notifiedAt = values.notifiedAt ? fromIstInput(values.notifiedAt) : null;

  if (!incident) {
    return {
      startedAt,
      type: values.type,
      description: values.description,
      status: values.status,
      ...(notifiedAt && { notifiedAt }),
      ...(values.rootCause && { rootCause: values.rootCause }),
    };
  }

  // Times are compared as the form shows them (to the minute), so an untouched time is never re-sent
  const changes = {};
  if (values.startedAt !== toIstInput(incident.startedAt)) changes.startedAt = startedAt;
  if (values.type !== incident.type) changes.type = values.type;
  if (values.description !== incident.description) changes.description = values.description;
  if (values.notifiedAt !== toIstInput(incident.notifiedAt)) changes.notifiedAt = notifiedAt; // null clears it
  if (values.rootCause !== (incident.rootCause ?? "")) changes.rootCause = values.rootCause; // "" clears it
  if (values.status !== incident.status) changes.status = values.status;
  return changes;
};
