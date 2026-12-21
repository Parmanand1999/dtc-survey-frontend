import { useState } from "react";
import { toast } from "react-toastify";
import { Download } from "lucide-react";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { downloadCompleteExportApi } from "@/Services/exportService";
import { getErrorMessage } from "@/utils/apiError";

const FILES = [
  ["Travel requirements", "every version, also old and withdrawn ones"],
  ["Issues", "every complaint"],
  ["Issue status history", "who changed a status, why and when"],
  ["Review decisions", "answers that could not be matched"],
  ["Original answers", "what commuters answered, in Hindi or English"],
  ["Audit log", "who did what and when"],
  ["Incidents and tickets", "the incident log and support tickets"],
  ["Privacy notices", "every approved version, English and Hindi"],
  ["Deletion records", "what old data was deleted, and who approved"],
  ["Officers and roles", "who can sign in and what each role can do"],
  ["Settings", "how long records are kept"],
];

// With a file download, an error comes back as a Blob: read the message out of it
async function messageFrom(error) {
  const data = error.response?.data;
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text())?.error?.message ?? null;
    } catch {
      return null;
    }
  }
  return getErrorMessage(error, null);
}

// "Admin > Complete data export" (RFP 6g, 8h): everything in an open format, for DTC at any time and at the end of the contract.
const CompleteExportPage = () => {
  const [exporting, setExporting] = useState(false);
  const [doneFile, setDoneFile] = useState("");

  const onExport = async () => {
    setExporting(true);
    setDoneFile("");
    try {
      const res = await downloadCompleteExportApi();
      const name = `dtc-complete-export-${new Date().toISOString().slice(0, 10)}.zip`;
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/zip" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);
      setDoneFile(name);
    } catch (error) {
      if (error.response) toast.error((await messageFrom(error)) ?? "Could not make the complete export.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">
          Complete data export <span className="text-sm font-semibold text-muted-foreground">one ZIP of CSV files</span>
        </h2>
        <CustomButton onClick={onExport} loading={exporting}>
          <Download className="h-4 w-4" /> Start complete export
        </CustomButton>
      </div>

      {doneFile && (
        <div role="status" className="rounded-lg bg-success px-3 py-2 text-sm text-success-foreground">
          {doneFile} was downloaded. The export is recorded in the audit log.
        </div>
      )}

      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {FILES.map(([name, what]) => (
          <li key={name} className="rounded-xl border border-input bg-card px-3 py-2.5 shadow-xs">
            <span className="block text-sm font-semibold">{name}</span>
            <span className="block text-xs text-muted-foreground">{what}</span>
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted-foreground">
        Mobile numbers stay hidden. What commuters wrote in their own words is included. Times are in UTC. A README file lists the
        counts.
      </p>
    </div>
  );
};

export default CompleteExportPage;
