import { useState } from "react";
import { Upload } from "lucide-react";
import CustomButton from "@/components/common/Buttons/CustomButton";

// Screen only: there is no import API yet, so the chosen file stays in the browser.
// The steps and sheets follow the prototype and RFP 5.2 / 5.4. Column names are our proposal
// until DTC shares its file.
const STEPS = ["Choose file", "Check errors", "Review changes", "Publish"];

const SHEETS = [
  { sheet: "Stops", columns: "Stop ID, name, Hindi name, other names, status, effective from, effective to" },
  { sheet: "Localities", columns: "Locality ID, name, Hindi name, other names, status" },
  { sheet: "Routes", columns: "Route ID, route number, direction, variant, status, effective from, effective to" },
  { sheet: "Route stops", columns: "Route ID, stop order, stop ID" },
];

const MAX_MB = 20;

// -> an error text, or "" when the file can be accepted
const fileProblem = (file) => {
  if (!/\.(xlsx|csv)$/i.test(file.name)) return "Choose an Excel (.xlsx) or CSV file.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_MB * 1024 * 1024) return `The file is larger than ${MAX_MB} MB.`;
  return "";
};

const sizeText = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const MasterImport = () => {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const choose = (event) => {
    const picked = event.target.files?.[0];
    if (!picked) return;
    const problem = fileProblem(picked);
    setError(problem);
    setFile(problem ? null : picked);
  };

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-xl border bg-card p-4" aria-labelledby="import-heading">
        <div>
          <h3 id="import-heading" className="text-sm font-semibold">
            Import new master data
          </h3>
          <p className="text-xs text-muted-foreground">Only the file supplied by DTC should be imported (RFP 5.1).</p>
        </div>

        <p className="rounded-lg bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
          Upload is not active yet. It will be enabled after DTC confirms the file format. No file is sent to the server.
        </p>

        <ol className="flex flex-wrap gap-2 text-xs font-semibold">
          {STEPS.map((step, index) => (
            <li
              key={step}
              aria-current={index === 0 ? "step" : undefined}
              className={`rounded-full border px-3 py-1 ${
                index === 0 ? "border-primary text-primary" : "border-input text-muted-foreground"
              }`}
            >
              {index + 1}. {step}
            </li>
          ))}
        </ol>

        <div className="flex flex-col gap-1">
          <label htmlFor="master-file" className="text-sm font-semibold">
            Master data file
          </label>
          <input
            id="master-file"
            type="file"
            accept=".xlsx,.csv"
            onChange={choose}
            className="rounded-lg border border-dashed border-input bg-background p-3 text-sm file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-semibold"
          />
          <p className="text-xs text-muted-foreground">Excel or CSV, up to {MAX_MB} MB.</p>
          {error && <p className="text-xs font-medium text-destructive">{error}</p>}
          {file && (
            <p className="text-sm">
              Selected: <span className="font-semibold">{file.name}</span> · {sizeText(file.size)}
            </p>
          )}
        </div>

        <CustomButton className="w-fit" disabled>
          <Upload className="h-4 w-4" /> Upload and validate
        </CustomButton>
      </section>

      <section className="rounded-xl border bg-card p-4" aria-labelledby="format-heading">
        <h3 id="format-heading" className="text-sm font-semibold">
          Proposed file format
        </h3>
        <p className="mb-2 text-xs text-muted-foreground">To be confirmed by DTC.</p>
        <dl className="flex flex-col divide-y text-sm">
          {SHEETS.map(({ sheet, columns }) => (
            <div key={sheet} className="flex flex-wrap gap-x-4 py-2">
              <dt className="w-28 font-semibold">{sheet}</dt>
              <dd className="min-w-60 flex-1 text-muted-foreground">{columns}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
};

export default MasterImport;
