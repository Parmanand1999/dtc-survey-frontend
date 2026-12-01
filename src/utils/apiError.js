// Reads the backend error format: { success: false, error: { code, message, details? } }

// Message to show the user. Falls back when the server sent nothing usable (network error etc.).
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
  error?.response?.data?.error?.message || fallback;

// Machine-readable code, e.g. "INVALID_CREDENTIALS", "ACCOUNT_LOCKED". null if there is none.
export const getErrorCode = (error) => error?.response?.data?.error?.code ?? null;

// Field errors for VALIDATION_ERROR (422), useful for showing errors under form inputs.
export const getErrorDetails = (error) => error?.response?.data?.error?.details ?? [];
