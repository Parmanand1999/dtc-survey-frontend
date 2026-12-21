import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Loader2, Search, X } from "lucide-react";
import useDebounce from "@/hooks/useDebounceHook";
import { formatCount } from "@/utils/formatNumber";

// A filter box for long lists (stops, routes): it searches on the server and loads the next page as the officer
// scrolls. Looks like FilterSelect. "All" (empty) means no filter.
//   fetchPage({ search, page }) -> { items: [{ value, label, count }], hasNextPage }
//   value: the chosen value from the address bar. Its name is looked up once when the page opens with it.
//   extraItems: fixed choices shown under "All" (not searched), e.g. [{ value: "unknown", label: "Not known", count }]
//   hideLabel: for a compact row the label is read out by screen readers only, and the empty choice reads "Route: all"
//   onValueName(value, name): told the name of the chosen value once it is known (for a "filter in use" chip)
const NO_EXTRAS = [];
const InfiniteFilterSelect = ({ label, value, onChange, fetchPage, extraItems = NO_EXTRAS, onValueName, hideLabel = false }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0); // the last page loaded
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [names, setNames] = useState({}); // value -> label, for the button

  const boxRef = useRef(null);
  const listRef = useRef(null);
  const requestRef = useRef(0); // only the newest request may change the list
  const debounced = useDebounce(search.trim(), 300);

  const load = useCallback(
    async (nextPage, reset) => {
      const id = ++requestRef.current;
      setLoading(true);
      setFailed(false);
      try {
        const { items: got, hasNextPage } = await fetchPage({ search: debounced, page: nextPage });
        if (id !== requestRef.current) return;
        setItems((prev) => (reset ? got : [...prev, ...got]));
        if (reset && listRef.current) listRef.current.scrollTop = 0; // a new search starts at the top
        setNames((prev) => ({ ...prev, ...Object.fromEntries(got.map((i) => [i.value, i.label])) }));
        setPage(nextPage);
        setHasMore(hasNextPage);
      } catch {
        if (id === requestRef.current) {
          setFailed(true);
          setHasMore(false);
        }
      } finally {
        if (id === requestRef.current) setLoading(false);
      }
    },
    [fetchPage, debounced],
  );

  // First page when the box opens or the search changes
  useEffect(() => {
    if (open) load(1, true);
  }, [open, load]);

  const extraName = extraItems.find((i) => i.value === value)?.label;
  const chosenName = value ? (extraName ?? names[value]) : undefined;
  useEffect(() => {
    if (value && chosenName) onValueName?.(value, chosenName);
  }, [value, chosenName, onValueName]);

  // Opened from a saved link: find the name of the chosen value once
  useEffect(() => {
    if (!value || names[value] || extraName) return;
    let ignore = false;
    fetchPage({ search: value, page: 1 })
      .then(({ items: got }) => {
        const found = got.find((i) => i.value === value);
        if (!ignore && found) setNames((prev) => ({ ...prev, [value]: found.label }));
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [value, names, extraName, fetchPage]);

  // Close on a click outside or Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => !boxRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onScroll = (e) => {
    const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
    if (!loading && hasMore && scrollTop + clientHeight >= scrollHeight - 40) load(page + 1, false);
  };

  const choose = (next) => {
    onChange(next);
    setOpen(false);
    setSearch("");
  };

  return (
    <div ref={boxRef} className="relative flex w-fit flex-col gap-1 text-xs font-semibold text-muted-foreground">
      <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 w-44 cursor-pointer items-center justify-between gap-1 rounded-lg border border-input bg-card px-2 text-left text-sm font-normal text-foreground"
      >
        <span className="truncate">{value ? (extraName ?? names[value] ?? value) : hideLabel ? `${label}: all` : "All"}</span>
        <span className="flex shrink-0 items-center gap-1">
          {value && (
            <X
              role="button"
              aria-label={`Clear ${label}`}
              className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                choose("");
              }}
            />
          )}
          <ChevronDown className={`h-4 w-4 opacity-60 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1 w-72 overflow-hidden rounded-lg border border-input bg-card font-normal shadow-lg">
          <div className="flex items-center gap-2 border-b border-input px-2">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${label.toLowerCase()}`}
              className="h-9 w-full bg-transparent text-sm text-foreground outline-none"
            />
          </div>
          <ul ref={listRef} role="listbox" onScroll={onScroll} className="max-h-64 overflow-y-auto p-1">
            {!debounced && (
              <li>
                <button type="button" onClick={() => choose("")} className="w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-sm text-foreground hover:bg-muted">
                  All
                </button>
              </li>
            )}
            {[...(debounced ? [] : extraItems), ...items].map((item) => (
              <li key={item.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={item.value === value}
                  onClick={() => choose(item.value)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted ${
                    item.value === value ? "bg-primary/10 font-semibold text-primary" : "text-foreground"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatCount(item.count)}</span>
                </button>
              </li>
            ))}
            {loading && (
              <li className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...
              </li>
            )}
            {!loading && !failed && items.length === 0 && <li className="px-2 py-3 text-center text-xs text-muted-foreground">Nothing found</li>}
            {failed && <li className="px-2 py-3 text-center text-xs text-destructive">Could not load. Close and open the box to try again.</li>}
          </ul>
        </div>
      )}
    </div>
  );
};

export default InfiniteFilterSelect;
