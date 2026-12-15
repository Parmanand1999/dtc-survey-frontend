import axiosInstance from "@/lib/axiosInstance";

// The complete data export (admin only): a ZIP of CSV files with everything the portal holds.
// The server writes the export to the audit log before it sends the file. Returns the file as a Blob.
export const downloadCompleteExportApi = () => axiosInstance.get("/exports/complete", { responseType: "blob" });
