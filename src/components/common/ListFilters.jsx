import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

// Small filter controls shared by the list screens (Requirements, Issues).

// A drop-down with an "All" choice. `options`: [{ value, label }]. An empty value means no filter.
// hideLabel: for a compact row the label is read out by screen readers only, and the "All" choice names the filter.
export const FilterSelect = ({ label, value, onChange, options, hideLabel = false }) => (
  <label className="flex w-fit flex-col gap-1 text-xs font-semibold text-muted-foreground">
    <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
    <select
      className="h-9 min-w-36 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{hideLabel ? `${label}: all` : "All"}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

// A day picker. `value` is "YYYY-MM-DD" or "". `min` and `max` stop a "to" before a "from".
// A date box. While the officer is typing, the browser reports half-typed dates (year 0002, 0020, 0202...).
// Those must not become the filter, so the box keeps its own draft and tells the screen only when the date is complete
// (4-digit year) or the box was emptied and left.
const isCompleteDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number(v.slice(0, 4)) >= 2000;

export const DateField = ({ label, value, onChange, max, min, hideLabel = false }) => {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  const handleChange = (e) => {
    const next = e.target.value;
    setDraft(next);
    if (isCompleteDate(next) && next !== value) onChange(next);
  };
  const handleBlur = () => {
    if (draft === "" && value !== "") onChange("");
    else if (!isCompleteDate(draft)) setDraft(value); // half-typed date: go back to the date in use
  };

  return (
    <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
      <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
      <Input
        type="date"
        className={`h-9 bg-card font-normal text-foreground ${hideLabel ? "w-36" : "w-40"}`}
        value={draft}
        min={min}
        max={max}
        onChange={handleChange}
        onBlur={handleBlur}
      />
    </label>
  );
};
