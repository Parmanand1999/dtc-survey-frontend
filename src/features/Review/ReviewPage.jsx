import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CustomLoader from "@/components/common/CustomLoader";
import useDebounce from "@/hooks/useDebounceHook";
import { listPlacesApi, listRoutesApi } from "@/Services/masterService";
import { decideReviewApi, getReviewSuggestionsApi, listReviewQueueApi } from "@/Services/reviewService";
import { getErrorCode, getErrorMessage } from "@/utils/apiError";
import { formatIst } from "@/utils/formatDate";

const PAGE_SIZE = 25;

// The three tabs of the prototype (Screen 6). "Unclear answer" (RFP 3.12): answers marked cannot map, which can still be matched.
const TABS = [
  { id: "stop", label: "Unknown or unlisted stop" },
  { id: "route", label: "Unknown route" },
  { id: "unclear", label: "Unclear answer", tip: "Marked cannot map. It can still be matched here, once." },
];

// Who marked an answer of the Unclear tab cannot map, and when
const cannotMapText = (item) => item.cannotMap && `Cannot map · ${item.cannotMap.byName ?? "an officer"} · ${formatIst(item.cannotMap.at)}`;

const FIELD_LABEL = { origin: "Origin", destination: "Destination", place: "Stop", route: "Route number" };

const itemKey = (item) => `${item.kind}/${item.code}/${item.reason}`;

const recordPath = (item) => `/${item.kind === "issue" ? "issues" : "requirements"}/${item.code}`;

// What the officer picked from the master data, as { id, name }
const asChoice = (id, name) => ({ id, name });

// The right-hand side for one answer: suggestions, a search of the master list, and the decision.
// It is rebuilt for every answer (see `key` where it is used), so nothing carries over from the last one.
const DecisionPanel = ({ item, listLink, onDecided }) => {
  const isRoute = (item.answerType ?? item.category) === "route";
  const unclear = item.category === "unclear";
  const [suggestions, setSuggestions] = useState({ loaded: false, list: [] });
  const [choice, setChoice] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [found, setFound] = useState([]);
  const [busy, setBusy] = useState(false);
  const debouncedSearch = useDebounce(searchText.trim(), 350);

  useEffect(() => {
    let ignore = false;
    getReviewSuggestionsApi(item.kind, item.code, item.reason)
      .then((res) => !ignore && setSuggestions({ loaded: true, list: res.data.data.suggestions }))
      .catch((error) => {
        if (ignore) return;
        setSuggestions({ loaded: true, list: [] });
        if (error.response) toast.error(getErrorMessage(error, "Could not load the suggestions."));
      });
    return () => {
      ignore = true;
    };
  }, [item.kind, item.code, item.reason]);

  // "Or search the master list": the portal's own master data lists
  useEffect(() => {
    if (!debouncedSearch) return undefined; // nothing typed: nothing is shown (see `shown` below)
    let ignore = false;
    const params = { page: 1, limit: 8, search: debouncedSearch, status: "active" };
    const request = isRoute
      ? listRoutesApi(params).then((res) =>
          res.data.data.routes.map((route) => ({
            id: route.routeId,
            name: `Route ${route.routeNumber}${route.variant ? ` ${route.variant}` : ""} (${route.direction})`,
            meta: `${route.stops[0]?.name ?? "?"} → ${route.stops.at(-1)?.name ?? "?"} · ${route.routeId}`,
          })),
        )
      : listPlacesApi(params).then((res) =>
          res.data.data.places.map((place) => ({
            id: place.placeId,
            name: place.name,
            meta: `${place.placeId} · ${place.type === "locality" ? "Locality" : "Stop"}${place.nameHi ? ` · ${place.nameHi}` : ""}`,
          })),
        );
    request.then((list) => !ignore && setFound(list)).catch(() => !ignore && setFound([]));
    return () => {
      ignore = true;
    };
  }, [debouncedSearch, isRoute]);

  const shown = debouncedSearch ? found : [];

  const decide = (body, message) => {
    setBusy(true);
    decideReviewApi(item.kind, item.code, item.reason, body)
      .then(() => onDecided(message))
      .catch((error) => {
        toast.error(getErrorMessage(error, "Could not save the decision."));
        // Someone else decided it first: the list is out of date
        if (getErrorCode(error) === "REVIEW_ALREADY_DECIDED") onDecided(null);
      })
      .finally(() => setBusy(false));
  };

  const optionButton = (option, extra) => {
    const on = choice?.id === option.id;
    return (
      <button
        key={option.id}
        type="button"
        aria-pressed={on}
        onClick={() => setChoice(asChoice(option.id, option.name))}
        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-sm ${
          on ? "border-2 border-primary bg-secondary" : "border-input bg-card"
        }`}
      >
        <span>
          <strong>{option.name}</strong>
          <span className="block text-xs text-muted-foreground">{option.meta}</span>
        </span>
        {extra && <span className="whitespace-nowrap text-xs font-semibold text-primary">{extra}</span>}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="text-xs font-semibold text-muted-foreground">
          Commuter&apos;s original answer ({FIELD_LABEL[item.field] ?? item.field})
        </div>
        <div className="mt-1 text-xl font-semibold">{item.text ?? "Not given"}</div>
        <div className="mt-1 text-xs text-muted-foreground">
          {item.code} · received {formatIst(item.createdAt)} · {item.why} ·{" "}
          <Link to={recordPath(item)} state={{ from: `/review${listLink}` }} className="font-semibold text-primary hover:underline">
            Open record
          </Link>
        </div>
        {unclear && <div className="mt-1 text-xs font-semibold text-muted-foreground">{cannotMapText(item)}</div>}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">
          {isRoute ? "Suggested routes from master data" : "Suggested stops from master data"}
        </legend>
        {!suggestions.loaded && <CustomLoader />}
        {suggestions.loaded && suggestions.list.length === 0 && (
          <p className="text-sm text-muted-foreground">Nothing in the master data looks like this answer. Search the master list below.</p>
        )}
        {suggestions.list.map((s) => optionButton(s, `${s.score}% match`))}
      </fieldset>

      <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
        Or search the master list
        <Input
          type="search"
          maxLength={100}
          className="h-10 bg-card font-normal text-foreground"
          placeholder={isRoute ? "Route number" : "Name in English or Hindi, or ID"}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </label>
      {shown.length > 0 && <div className="flex flex-col gap-2">{shown.map((f) => optionButton(f))}</div>}
      {debouncedSearch && shown.length === 0 && <p className="text-sm text-muted-foreground">Nothing found for &quot;{debouncedSearch}&quot;.</p>}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={!choice || busy}
          onClick={() => decide({ decision: "mapped", mappedId: choice.id }, `Mapped to ${choice.name}.`)}
        >
          Confirm selected
        </Button>
        {/* Already marked cannot map: in the Unclear tab it can only be matched */}
        {!unclear && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => decide({ decision: "cannot_map" }, "Moved to Unclear answer; it can still be matched there.")}
          >
            Cannot map
          </Button>
        )}
      </div>
    </div>
  );
};

// "Review queue" menu page (RFP 5.7, 3.12; prototype Screen 6). Every unmatched answer is an item; the officer maps it
// to the master data or marks it cannot map. The commuter's answer is never changed: the decision is saved beside it.
const ReviewPage = () => {
  const [params, setParams] = useSearchParams();
  const category = TABS.some((t) => t.id === params.get("category")) ? params.get("category") : "stop";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [result, setResult] = useState({ key: null, rows: [], total: 0, counts: { stop: 0, route: 0, unclear: 0 } });
  const [reload, setReload] = useState(0); // bumped after a decision, to ask the list again
  const [selectedKey, setSelectedKey] = useState(null);
  const [doneMessage, setDoneMessage] = useState(null);

  const update = (changes) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        return next;
      },
      { replace: true },
    );

  const requestKey = JSON.stringify({ page, category, reload });

  useEffect(() => {
    let ignore = false;
    listReviewQueueApi({ page, limit: PAGE_SIZE, category })
      .then((res) => {
        if (!ignore) setResult({ key: requestKey, rows: res.data.data.queue, total: res.data.meta.total, counts: res.data.data.counts });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the review queue."));
        setResult((old) => ({ ...old, key: requestKey, rows: [], total: 0 }));
      });
    return () => {
      ignore = true;
    };
    // requestKey holds page, category and reload
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const loading = result.key !== requestKey;
  const { rows } = result;
  const selected = doneMessage || loading ? null : (rows.find((r) => itemKey(r) === selectedKey) ?? rows[0] ?? null);
  const listLink = params.toString() ? `?${params.toString()}` : "";

  const lastPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  // The last answer of a page was decided: that page is empty now, go back one
  useEffect(() => {
    if (!loading && rows.length === 0 && page > lastPage) update({ page: lastPage > 1 ? String(lastPage) : "" });
    // update() only reads the address bar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, rows.length, page, lastPage]);

  // After a decision: show the confirmation, and ask for the list again (the answer has left it)
  const decided = (message) => {
    setDoneMessage(message);
    setReload((n) => n + 1);
  };

  const nextItem = () => {
    setDoneMessage(null);
    setSelectedKey(null);
  };

  const tabLabel = (tab) => `${tab.label} · ${result.counts[tab.id] ?? 0}`;
  const emptyText = category === "unclear" ? "No answer is marked cannot map." : "Nothing is waiting for review in this tab.";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Review queue</h2>
        <p className="text-xs text-muted-foreground">
          Submissions are accepted even when a stop, route or answer cannot be mapped, and flagged here for DTC review.
          Your decision is saved as a mapping beside the commuter&apos;s original answer; the original is never changed.
        </p>
      </div>

      <div role="tablist" aria-label="Queue type" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={category === tab.id}
            title={tab.tip}
            onClick={() => {
              setDoneMessage(null);
              setSelectedKey(null);
              update({ category: tab.id === "stop" ? "" : tab.id, page: "" });
            }}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${
              category === tab.id ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-foreground"
            }`}
          >
            {tabLabel(tab)}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <section aria-label="Items" className="min-w-0 flex-1 basis-80 overflow-hidden rounded-xl border bg-card">
          {loading && rows.length === 0 && <CustomLoader />}
          {!loading && rows.length === 0 && <p className="p-4 text-sm text-muted-foreground">{emptyText}</p>}
          {rows.map((item) => {
            const on = selected && itemKey(item) === itemKey(selected);
            return (
              <button
                key={itemKey(item)}
                type="button"
                onClick={() => {
                  setDoneMessage(null);
                  setSelectedKey(itemKey(item));
                }}
                className={`block w-full cursor-pointer border-b border-l-4 px-4 py-3 text-left ${
                  on ? "border-l-primary bg-secondary" : "border-l-transparent bg-card"
                }`}
              >
                <span className="block text-sm font-semibold">{item.text ?? "Not given"}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {FIELD_LABEL[item.field] ?? item.field} · {item.code}
                  {item.kind === "issue" && " (issue)"} · {formatIst(item.createdAt)}
                </span>
                {item.cannotMap && <span className="mt-0.5 block text-xs text-muted-foreground">{cannotMapText(item)}</span>}
              </button>
            );
          })}
          {result.total > PAGE_SIZE && (
            <div className="flex items-center justify-between gap-2 p-3 text-xs text-muted-foreground">
              <span>
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, result.total)} of {result.total}
              </span>
              <span className="flex gap-2">
                <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => update({ page: page > 2 ? String(page - 1) : "" })}>
                  Previous
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={page >= lastPage} onClick={() => update({ page: String(page + 1) })}>
                  Next
                </Button>
              </span>
            </div>
          )}
        </section>

        <section className="min-w-0 flex-[2] basis-96 rounded-xl border bg-card p-5">
          {doneMessage && (
            <div className="flex flex-col items-start gap-3">
              <div role="status" className="rounded-xl bg-success p-4 text-sm text-success-foreground">
                <strong>{doneMessage}</strong> The commuter&apos;s answer stays as given, and the decision is in the audit log.
              </div>
              <Button type="button" onClick={nextItem}>
                Next item
              </Button>
            </div>
          )}
          {!doneMessage && selected && <DecisionPanel key={itemKey(selected)} item={selected} listLink={listLink} onDecided={decided} />}
          {!doneMessage && !selected && !loading && (
            <p className="text-sm text-muted-foreground">{rows.length === 0 ? emptyText : "Choose an item on the left."}</p>
          )}
        </section>
      </div>
    </div>
  );
};

export default ReviewPage;
