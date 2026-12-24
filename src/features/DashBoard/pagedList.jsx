import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/utils/apiError";
import { number } from "./glanceUi";

// The long "View all" lists of the dashboard tabs, read from the API a page at a time

const PAGE = 20; // rows read at a time

// A long "View all" list, read a page at a time: the first page when it shows, the next on "Show more".
// A page that failed is asked again on the next click.
export const usePages = (load, params) => {
  const key = JSON.stringify(params);
  const [want, setWant] = useState({ page: 1, n: 0 });
  const [state, setState] = useState({ rows: [], total: 0, loading: true, error: "" });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    load({ ...JSON.parse(key), page: want.page, limit: PAGE })
      .then((res) => {
        if (!live) return;
        const d = res.data.data;
        setState((s) => ({ rows: [...(want.page === 1 ? [] : s.rows), ...(d.rows ?? d.routes)], total: d.total, loading: false, error: "" }));
      })
      .catch((err) => live && setState((s) => ({ ...s, loading: false, error: err.response ? getErrorMessage(err, "Could not load the list.") : "Could not reach the server." })));
    return () => {
      live = false;
    };
  }, [load, key, want]);
  return { ...state, more: () => setWant((w) => ({ page: Math.floor(state.rows.length / PAGE) + 1, n: w.n + 1 })) };
};

// While the first page comes
export const LoadingRows = ({ rows = 3 }) => (
  <div className="flex flex-col gap-2 py-1" role="status" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => (
      <Skeleton key={i} className="h-12 w-full" />
    ))}
  </div>
);

// Under a long list: the error of a page that failed, and "Show more (20 of 836)" while some are left
export const ListEnd = ({ list }) => (
  <>
    {list.error && <p className="text-sm text-destructive">{list.error}</p>}
    {list.rows.length < list.total && (
      <button type="button" disabled={list.loading} onClick={list.more} className="cursor-pointer self-center rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:cursor-wait disabled:opacity-60">
        {list.loading ? "Loading…" : `Show more (${number(list.rows.length)} of ${number(list.total)})`}
      </button>
    )}
  </>
);
