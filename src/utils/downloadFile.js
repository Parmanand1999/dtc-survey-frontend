import { getErrorMessage } from "@/utils/apiError";

// The file formats a download can have (RFP 7: Excel/CSV/PDF). Each screen offers the ones its API allows.
export const FILE_FORMATS = {
  xlsx: { label: "Excel", hint: "Readable words, every record" },
  csv: { label: "CSV", hint: "Saved codes, for other systems" },
  pdf: { label: "PDF", hint: "For printing, the newest 500" },
};

// Saves a file the API sent (asked for with responseType "blob")
export function saveFile(data, fileName) {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

// With a file download an error also comes back as a Blob: read the message out of it
export async function downloadErrorMessage(error, fallback) {
  const data = error.response?.data;
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text())?.error?.message ?? fallback;
    } catch {
      return fallback;
    }
  }
  return getErrorMessage(error, fallback);
}
