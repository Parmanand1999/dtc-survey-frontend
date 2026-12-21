import { getErrorMessage } from "@/utils/apiError";
import { exactCount } from "@/utils/formatNumber";

// The file formats a download can have (RFP 7: Excel/CSV/PDF). Each screen offers the ones its API allows.
export const FILE_FORMATS = {
  xlsx: { label: "Excel", hint: "All records, easy to read" },
  csv: { label: "CSV", hint: "All records, for other software" },
  pdf: { label: "PDF", hint: "For printing" },
};

const PDF_MAX_RECORDS = 500; // the API puts only the newest ones in a PDF

// The 500 limit is mentioned only when it matters: the list on screen has more records than a PDF holds.
// total: how many records the list has with its filters.
export function exportHints(total) {
  if (total == null || total <= PDF_MAX_RECORDS) return {};
  return { pdf: `Latest ${PDF_MAX_RECORDS} of ${exactCount(total)}, for printing` };
}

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
