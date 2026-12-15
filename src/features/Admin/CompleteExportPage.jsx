import { useState } from "react";
import { toast } from "react-toastify";
import { Download } from "lucide-react";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { downloadCompleteExportApi } from "@/Services/exportService";
import { getErrorMessage } from "@/utils/apiError";

const FILES = [
  ["requirements.csv", "every version of every travel requirement: current, superseded, corrected and withdrawn"],
  ["issues.csv", "every issue report"],
  ["issue_status_history.csv", "each status change of an issue, with who, why and when"],
  ["review_decisions.csv", "what officers decided about answers that could not be matched"],
  ["audit_log.csv", "who did what and when, including every export"],
  ["incidents.csv and tickets.csv", "the incident log and the support tickets"],
  ["README.txt", "what each file holds, and the counts"],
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
    <section className="flex max-w-3xl flex-col gap-3 rounded-xl border border-input bg-card p-5">
      <h2 className="text-base font-semibold">Complete data export</h2>
      <p className="text-sm">
        All submissions with every version, the issue reports and the logs, in an open format (CSV files in one ZIP),
        for DTC at any time and at the end of the contract.
      </p>
      <ul className="list-disc pl-5 text-sm text-muted-foreground">
        {FILES.map(([name, what]) => (
          <li key={name}>
            <span className="font-mono text-xs font-semibold text-foreground">{name}</span>: {what}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        Mobile numbers stay hidden. What citizens wrote in their own words (comments, issue descriptions) is included.
        Times are in UTC.
      </p>
      <div>
        <CustomButton onClick={onExport} loading={exporting}>
          <Download className="h-4 w-4" /> Start complete export
        </CustomButton>
      </div>
      {doneFile && (
        <div className="rounded-lg bg-success px-3 py-2 text-sm text-success-foreground">
          {doneFile} was downloaded. The export is recorded in the audit log.
        </div>
      )}
      <p className="text-xs text-muted-foreground">Admin only.</p>
    </section>
  );
};

export default CompleteExportPage;
