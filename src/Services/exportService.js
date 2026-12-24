import axiosInstance from "@/lib/axiosInstance";

// The complete data export (admin only): a ZIP of CSV files with everything the portal holds for some dates (at most a year).
// The server writes the export to the audit log before it sends the file. Returns the file as a Blob.
// A year of records takes a few minutes to make, so this call does not stop after the usual 15 seconds.
const EXPORT_TIMEOUT = 20 * 60 * 1000;
export const downloadCompleteExportApi = ({ from, to }) =>
  axiosInstance.get("/exports/complete", { params: { from, to }, responseType: "blob", timeout: EXPORT_TIMEOUT });
