import { z } from "zod";
import { fromIstInput, toIstInput } from "./incidentSchemas";

// Same rules as the backend (tickets.validation.js).

export const TICKET_SEVERITY_OPTIONS = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
];

export const TICKET_STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
];

const SUBJECT_MAX = 200;

// ---------- Raise a ticket ----------

export const newTicketSchema = z.object({
  severity: z.enum(TICKET_SEVERITY_OPTIONS.map((option) => option.value)),
  subject: z
    .string()
    .trim()
    .min(1, "Subject is required")
    .max(SUBJECT_MAX, `Subject can have at most ${SUBJECT_MAX} characters`),
});

// ---------- Update a ticket ----------

// A function, because one rule needs this ticket's raised time. Times are the Indian-time text of
// <input type="datetime-local">, "2026-12-08T11:20": to the minute, so they compare as plain text.
export const ticketUpdateSchema = (raisedAt) =>
  z.object({
    acknowledgedAt: z
      .string()
      .refine((value) => value === "" || new Date(fromIstInput(value)) <= new Date(), "Acknowledged time cannot be in the future")
      .refine((value) => value === "" || value >= toIstInput(raisedAt), "Acknowledged time cannot be before the raised time"),
    status: z.enum(TICKET_STATUS_OPTIONS.map((option) => option.value)),
  });

// Only what changed, because the API takes a partial change. {} means nothing to save.
export const buildTicketChanges = (values, ticket) => {
  const changes = {};
  if (values.acknowledgedAt !== toIstInput(ticket.acknowledgedAt)) {
    changes.acknowledgedAt = values.acknowledgedAt ? fromIstInput(values.acknowledgedAt) : null; // null removes it
  }
  if (values.status !== ticket.status) changes.status = values.status;
  return changes;
};
