import { Input } from "@/components/ui/input";

// Small filter controls shared by the list screens (Requirements, Issues).

// A drop-down with an "All" choice. `options`: [{ value, label }]. An empty value means no filter.
export const FilterSelect = ({ label, value, onChange, options }) => (
  <label className="flex w-fit flex-col gap-1 text-xs font-semibold text-muted-foreground">
    {label}
    <select
      className="h-9 min-w-36 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">All</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

// A day picker. `value` is "YYYY-MM-DD" or "". `min` and `max` stop a "to" before a "from".
export const DateField = ({ label, value, onChange, max, min }) => (
  <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
    {label}
    <Input
      type="date"
      className="h-9 w-40 bg-card font-normal text-foreground"
      value={value}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value)}
    />
  </label>
);
