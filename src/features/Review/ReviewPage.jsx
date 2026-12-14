import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import DataTable from "@/components/common/TableComponents/DataTable";
import { getReviewColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { DateField, FilterSelect } from "@/components/common/ListFilters";
import { labelFor } from "@/features/Requirements/requirementLabels";
import { listReviewQueueApi } from "@/Services/reviewService";
import { getErrorMessage } from "@/utils/apiError";

// The same sizes the table's "Rows per page" box offers
const PAGE_SIZES = [5, 10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;

const KINDS = ["all", "requirement", "issue"];

const REASON_OPTIONS = ["origin_unmatched", "destination_unmatched", "place_unmatched", "route_unmatched"].map(
  (value) => ({ value, label: labelFor("reviewReason", value) }),
);

// "Review queue" menu page (RFP 5.7): records saved with a stop or route we could not match to the master data.
// Every choice (tab, filters, page) lives in the address bar, so the browser's back button from a record
// returns to exactly the same list.
const ReviewPage = () => {
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState({ key: null, rows: [], total: 0, counts: { requirement: 0, issue: 0 } });

  const kind = KINDS.includes(params.get("kind")) ? params.get("kind") : "all";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = PAGE_SIZES.includes(Number(params.get("limit"))) ? Number(params.get("limit")) : DEFAULT_PAGE_SIZE;
  const reason = params.get("reason") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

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

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({
    page,
    limit: pageSize,
    kind: kind === "all" ? undefined : kind,
    reason: reason || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer

    listReviewQueueApi(JSON.parse(requestKey))
      .then((res) => {
        if (!ignore) {
          setResult({ key: requestKey, rows: res.data.data.queue, total: res.data.meta.total, counts: res.data.data.counts });
        }
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the review queue."));
        setResult((old) => ({ ...old, key: requestKey, rows: [], total: 0 }));
      });

    return () => {
      ignore = true;
    };
  }, [requestKey]);

  const listLink = params.toString() ? `?${params.toString()}` : "";
  const columns = useMemo(() => getReviewColumns({ search: listLink }), [listLink]);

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

  // The numbers come from the server and do not depend on which tab is open
  const { requirement, issue } = result.counts;
  const tabs = [
    { id: "all", label: `All (${requirement + issue})` },
    { id: "requirement", label: `Requirements (${requirement})` },
    { id: "issue", label: `Issues (${issue})` },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Review queue</h2>
        <p className="text-xs text-muted-foreground">
          Requirements and issues where a stop or route the citizen gave could not be matched to the master data. They
          are saved as they came; open one to see all its answers.
        </p>
      </div>

      <div role="tablist" aria-label="Review queue lists" className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={kind === item.id}
            onClick={() => update({ kind: item.id === "all" ? "" : item.id })}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${
              kind === item.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <FilterSelect label="Reason" value={reason} options={REASON_OPTIONS} onChange={(value) => update({ reason: value })} />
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

export default ReviewPage;
