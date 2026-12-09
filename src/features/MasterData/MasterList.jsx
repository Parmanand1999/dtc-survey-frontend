import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import DataTable from "@/components/common/TableComponents/DataTable";
import { Input } from "@/components/ui/input";
import useDebounce from "@/hooks/useDebounceHook";
import { getErrorMessage } from "@/utils/apiError";

const FilterSelect = ({ label, value, onChange, options }) => (
  <label className="flex w-fit flex-col gap-1 text-xs font-semibold text-muted-foreground">
    {label}
    <select
      className="h-9 min-w-40 rounded-lg border border-input bg-card px-2 text-sm font-normal text-foreground"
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

// One searchable, filtered, paged master data table. Used by both tabs.
// `filters`: [{ name, label, options }]. `dataKey`: where the rows are in the API answer.
const MasterList = ({ fetcher, dataKey, columns, filters, searchLabel, searchPlaceholder, errorText, onVersion }) => {
  const [search, setSearch] = useState("");
  const [values, setValues] = useState({});
  const [pagination, setPagination] = useState({ pageIndex: 1, pageSize: 20 });
  const [result, setResult] = useState({ key: null, rows: [], total: 0 });
  const debouncedSearch = useDebounce(search.trim(), 400);

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({
    page: pagination.pageIndex,
    limit: pagination.pageSize,
    search: debouncedSearch || undefined,
    ...Object.fromEntries(Object.entries(values).filter(([, value]) => value)),
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    fetcher(JSON.parse(requestKey))
      .then((res) => {
        if (ignore) return;
        const rows = res.data.data[dataKey];
        setResult({ key: requestKey, rows, total: res.data.meta.total });
        if (rows.length) onVersion(rows[0].masterVersion);
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, errorText));
        setResult({ key: requestKey, rows: [], total: 0 });
      });

    return () => {
      ignore = true;
    };
  }, [requestKey, fetcher, dataKey, errorText, onVersion]);

  // A new search or filter goes back to page 1.
  const firstPage = () => setPagination((p) => ({ ...p, pageIndex: 1 }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          {searchLabel}
          <Input
            type="search"
            maxLength={100}
            className="h-9 w-72 bg-card font-normal text-foreground"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              firstPage();
            }}
          />
        </label>
        {filters.map((filter) => (
          <FilterSelect
            key={filter.name}
            label={filter.label}
            options={filter.options}
            value={values[filter.name] ?? ""}
            onChange={(value) => {
              setValues((current) => ({ ...current, [filter.name]: value }));
              firstPage();
            }}
          />
        ))}
      </div>

      <DataTable
        columns={columns}
        data={result.rows}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={pagination}
        setPagination={setPagination}
      />
    </div>
  );
};

export default MasterList;
