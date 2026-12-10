import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import DataTable from "@/components/common/TableComponents/DataTable";
import { getRequirementColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { Input } from "@/components/ui/input";
import { listRequirementsApi } from "@/Services/requirementService";
import useDebounce from "@/hooks/useDebounceHook";
import { getErrorMessage } from "@/utils/apiError";
import { LANGUAGE_OPTIONS } from "./requirementLabels";

// The same sizes the table's "Rows per page" box offers
const PAGE_SIZES = [5, 10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;

const TABS = [
  { id: "current", label: "Current demand" },
  { id: "all", label: "All versions" },
  { id: "withdrawn", label: "Withdrawn" },
];

const REVIEW_OPTIONS = [
  { value: "true", label: "Needs review" },
  { value: "false", label: "Matched" },
];

const FilterSelect = ({ label, value, onChange, options }) => (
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

const DateField = ({ label, value, onChange, max, min }) => (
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

// "Requirements" menu page (RFP 6): travel requirements citizens sent through WhatsApp.
// Every choice (tab, search, filters, page) lives in the address bar, so the browser's back button
// from a requirement returns to exactly the same list.
const RequirementsPage = () => {
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState({ key: null, rows: [], total: 0 });

  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "current";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = PAGE_SIZES.includes(Number(params.get("limit"))) ? Number(params.get("limit")) : DEFAULT_PAGE_SIZE;
  const language = params.get("language") ?? "";
  const sourceTag = params.get("sourceTag") ?? "";
  const needsReview = params.get("needsReview") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  // The box shows what the officer types at once; the list (and the address bar) follow after a short pause.
  const [searchText, setSearchText] = useState(params.get("search") ?? "");
  const debouncedSearch = useDebounce(searchText.trim(), 400);

  // Change some of the choices. Anything but the page itself sends the list back to page 1.
  const update = (changes, { keepPage = false } = {}) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        if (!keepPage) next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    if (debouncedSearch !== (params.get("search") ?? "")) update({ search: debouncedSearch });
    // update() only reads the address bar; the search text is the one thing that should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const search = params.get("search") ?? "";

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({
    page,
    limit: pageSize,
    tab,
    search: search || undefined,
    language: language || undefined,
    sourceTag: sourceTag.trim() || undefined,
    needsReview: needsReview || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    listRequirementsApi(JSON.parse(requestKey))
      .then((res) => {
        if (!ignore) setResult({ key: requestKey, rows: res.data.data.requirements, total: res.data.meta.total });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the requirements."));
        setResult({ key: requestKey, rows: [], total: 0 });
      });

    return () => {
      ignore = true;
    };
  }, [requestKey]);

  const listLink = params.toString() ? `?${params.toString()}` : "";
  const columns = useMemo(() => getRequirementColumns({ search: listLink }), [listLink]);

  const setPagination = (change) => {
    const next = typeof change === "function" ? change({ pageIndex: page, pageSize }) : change;
    update(
      {
        page: next.pageIndex > 1 ? String(next.pageIndex) : "",
        limit: next.pageSize === DEFAULT_PAGE_SIZE ? "" : String(next.pageSize),
      },
      { keepPage: true },
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Requirements</h2>
        <p className="text-xs text-muted-foreground">
          Travel requirements sent by citizens on WhatsApp. Mobile numbers are hidden in this list.
        </p>
      </div>

      <div role="tablist" aria-label="Requirement lists" className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => update({ tab: item.id === "current" ? "" : item.id })}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${
              tab === item.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Search
          <Input
            type="search"
            maxLength={100}
            className="h-9 w-72 bg-card font-normal text-foreground"
            placeholder="Requirement ID or stop name"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </label>
        <FilterSelect
          label="Language"
          value={language}
          options={LANGUAGE_OPTIONS}
          onChange={(value) => update({ language: value })}
        />
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Source
          <Input
            type="search"
            maxLength={100}
            className="h-9 w-40 bg-card font-normal text-foreground"
            placeholder="QR or link tag"
            value={sourceTag}
            onChange={(e) => update({ sourceTag: e.target.value })}
          />
        </label>
        <FilterSelect
          label="Stops"
          value={needsReview}
          options={REVIEW_OPTIONS}
          onChange={(value) => update({ needsReview: value })}
        />
        <DateField label="From" value={from} max={to || undefined} onChange={(value) => update({ from: value })} />
        <DateField label="To" value={to} min={from || undefined} onChange={(value) => update({ to: value })} />
      </div>

      <DataTable
        columns={columns}
        data={result.rows}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={{ pageIndex: page, pageSize }}
        setPagination={setPagination}
        maxHeight="65vh"
      />
    </div>
  );
};

export default RequirementsPage;
