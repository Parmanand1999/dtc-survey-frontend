import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { labelFor } from "@/features/Requirements/requirementLabels";
import BarList from "./BarList";
import { TopPicker } from "./dashboardUi";
import { exactCount, formatCount } from "@/utils/formatNumber";

const number = formatCount;
const exact = exactCount;
const percentOf = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

// How well the places people gave match DTC's list of stops and places. The three add up to all current requirements.
const MAPPING = [
  { key: "matched", label: "Known place", bar: "bg-chart-1", tip: "Both places are in DTC's list of stops and places" },
  { key: "unmatched", label: "New place, to be checked", bar: "bg-chart-2", tip: "At least one place is not in DTC's list yet. Click to see these pairs." },
  { key: "incomplete", label: "Origin or destination not given", bar: "bg-border", tip: "The commuter did not tell the origin or the destination" },
];

const SORTS = [
  { value: "count", label: "Busiest pairs" },
  { value: "no_direct", label: "Pairs with no direct bus" },
];

const CHECK_TIP = "One of these places is not in DTC's list yet. Open the Review queue to match it.";

// Rows from the API -> rows for BarList
const barRows = (rows, kind) => rows.map((r) => ({ key: r.value, label: labelFor(kind, r.value), count: r.count, share: r.share }));

// One bar for the three kinds of place, with the numbers under it. The orange part shows only the pairs to check.
const MappingBar = ({ mapping, total, onShowToCheck }) => (
  <div className="flex flex-col gap-2">
    <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label="How many places are in DTC's list">
      {MAPPING.map((m) => {
        const style = { width: `${percentOf(mapping[m.key], total)}%` };
        const title = `${m.label}: ${exact(mapping[m.key])} commuters (${percentOf(mapping[m.key], total)}%)`;
        return m.key === "unmatched" ? (
          <button key={m.key} type="button" onClick={onShowToCheck} aria-label={`${title}. Show these pairs`} className={`${m.bar} cursor-pointer`} style={style} title={title} />
        ) : (
          <div key={m.key} className={m.bar} style={style} title={title} />
        );
      })}
    </div>
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {MAPPING.map((m) => {
        const body = (
          <>
            <span className={`h-2.5 w-2.5 rounded-full ${m.bar}`} />
            <span className="text-muted-foreground">{m.label}</span>
            <strong className="tabular-nums">{number(mapping[m.key])}</strong>
            <span className="text-xs tabular-nums text-muted-foreground">{percentOf(mapping[m.key], total)}%</span>
          </>
        );
        return m.key === "unmatched" ? (
          <button key={m.key} type="button" onClick={onShowToCheck} title={m.tip} className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1 hover:bg-muted">
            {body}
          </button>
        ) : (
          <span key={m.key} className="inline-flex items-center gap-1.5 px-1" title={m.tip}>
            {body}
          </span>
        );
      })}
    </div>
  </div>
);

const ROW_GRID = "grid grid-cols-[2rem_minmax(0,1fr)_minmax(11rem,16rem)_8.5rem_7.5rem_1.5rem] items-center gap-x-3";

// The most common morning and evening time of a pair, so the busy hours show without opening the row
const BusiestTime = ({ morning, evening }) =>
  !morning && !evening ? (
    <span className="text-muted-foreground">—</span>
  ) : (
    <span className="flex flex-col text-xs leading-snug">
      {morning && <span>{labelFor("band", morning)} <span className="text-muted-foreground">morning</span></span>}
      {evening && <span>{labelFor("band", evening)} <span className="text-muted-foreground">evening</span></span>}
    </span>
  );

// One pair: a row to read at a glance; opening it shows the times and how often they travel
const PairRow = ({ pair, rank, widest, total, range, open, onToggle }) => {
  // The people who answered the bus question; "no direct bus" is counted out of them
  const answered = pair.connectivity.reduce((sum, c) => sum + c.count, 0);
  const noAnswers = answered === 0;
  const mostWithout = !noAnswers && pair.noDirectCount * 2 >= answered;
  const requirementsLink = `/requirements?${new URLSearchParams({ origin: pair.originValue, destination: pair.destinationValue, from: range.from, to: range.to })}`;
  return (
    <li className="border-t border-input/60 first:border-t-0">
      <div onClick={onToggle} className={`${ROW_GRID} cursor-pointer px-3 py-2.5 transition-colors hover:bg-muted/50 ${open ? "bg-muted/40" : ""}`}>
        <span className="text-xs text-muted-foreground">{rank}</span>
        <span className="min-w-0 break-words">
          <button
            type="button"
            aria-expanded={open}
            title={`${pair.origin} → ${pair.destination}: ${exact(pair.count)} of ${exact(total)} commuters (${pair.share}%). Click for the details.`}
            className="cursor-pointer text-left font-medium"
          >
            {pair.origin} → {pair.destination}
          </button>
          {!pair.mapped && (
            <Link
              to="/review?category=stop"
              onClick={(e) => e.stopPropagation()}
              title={CHECK_TIP}
              className="ml-2 inline-block rounded bg-chart-2/15 px-1.5 py-0.5 align-middle text-xs font-normal whitespace-nowrap text-chart-5 hover:bg-chart-2/25"
            >
              Place to check
            </Link>
          )}
        </span>
        <span className="flex items-center gap-2" title={`${exact(pair.count)} of ${exact(total)} commuters (${pair.share}%)`}>
          <span className="h-2.5 flex-1 rounded-full bg-muted">
            <span className="block h-2.5 rounded-full bg-primary" style={{ width: `${Math.max(2, (pair.count / widest) * 100)}%` }} />
          </span>
          <span className="w-16 text-right tabular-nums">
            <strong>{number(pair.count)}</strong> <span className="text-xs text-muted-foreground">of {number(total)}</span>
          </span>
        </span>
        <span title="The most common morning and evening travel time of this pair">
          <BusiestTime morning={pair.peakMorningBand} evening={pair.peakEveningBand} />
        </span>
        <span
          className={`text-right tabular-nums ${mostWithout ? "font-semibold text-chart-5" : "text-muted-foreground"}`}
          title={noAnswers ? "Nobody answered the bus question" : `${exact(pair.noDirectCount)} of ${exact(answered)} commuters have no direct bus (they change buses, or there is no bus)`}
        >
          {noAnswers ? "—" : `${number(pair.noDirectCount)} of ${number(answered)}`}
        </span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </div>

      {open && (
        <div className="flex flex-col gap-3 bg-muted/20 px-4 pt-3 pb-4">
          <p className="text-sm text-muted-foreground" title="Each commuter gave one answer to each question, so every list below is out of the same people">
            <strong className="text-foreground">{number(pair.count)} commuters</strong> on this pair. Every list below is out of them.
          </p>
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <BarList title="Morning" rows={barRows(pair.morning, "band")} outOf={pair.count} emptyText="Not answered" />
            <BarList title="Evening" rows={barRows(pair.evening, "band")} outOf={pair.count} color="bg-chart-4" emptyText="Not answered" />
            <BarList title="How often they travel" rows={barRows(pair.frequency, "journeyFrequency")} outOf={pair.count} color="bg-chart-3" emptyText="Not answered" />
            <BarList title="Is there a bus?" rows={barRows(pair.connectivity, "connectivity")} outOf={pair.count} color="bg-chart-2" emptyText="Not answered" />
          </div>
          <div className="flex justify-end">
            <Link to={requirementsLink} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline" title="Open the Requirements list for this origin, destination and these dates">
              View their answers <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </li>
  );
};

// Origin–destination tab: the busiest pairs, when they travel and how well they are connected, and which places DTC still has to check.
const OriginDestinationTab = ({ data, top, onTop, filters, onFilters }) => {
  const [text, setText] = useState(filters.q);
  const [openKey, setOpenKey] = useState(null);

  // The search runs a moment after the officer stops typing
  useEffect(() => {
    if (text === filters.q) return undefined;
    const timer = setTimeout(() => onFilters({ q: text.trim() }), 400);
    return () => clearTimeout(timer);
  }, [text, filters.q, onFilters]);

  const filtered = Boolean(filters.q) || filters.unmapped;
  const widest = Math.max(1, ...data.pairs.map((p) => p.count));
  const clear = () => {
    setText("");
    onFilters({ q: "", unmapped: false });
  };

  return (
    <section className="flex flex-col gap-5 rounded-xl border border-input bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-base font-semibold">Origin–destination demand</h2>
        <span className="text-xs text-muted-foreground" title="Commuters with a current requirement in these dates. A to B and B to A are two pairs.">
          {number(data.total)} commuters · {number(data.distinctPairs)} pairs
        </span>
      </div>

      <MappingBar mapping={data.mapping} total={data.total} onShowToCheck={() => onFilters({ unmapped: true })} />

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative">
          <span className="sr-only">Search a place</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search a place"
            maxLength={60}
            className="h-9 w-56 rounded-lg border border-input bg-card pr-2 pl-8 text-sm"
          />
        </label>
        <div role="group" aria-label="Which pairs to show" className="flex h-9 gap-0.5 rounded-lg bg-muted p-0.5">
          {[
            { value: false, label: "All pairs", tip: "Every pair of origin and destination" },
            { value: true, label: "Places to check", tip: "Only pairs with a place that is not in DTC's list yet" },
          ].map((choice) => (
            <button
              key={choice.label}
              type="button"
              aria-pressed={filters.unmapped === choice.value}
              title={choice.tip}
              onClick={() => onFilters({ unmapped: choice.value })}
              className={`cursor-pointer rounded-md px-3 text-sm font-semibold transition-colors ${
                filters.unmapped === choice.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {choice.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Show first
          <select className="h-9 rounded-lg border border-input bg-card px-2 text-sm text-foreground" value={filters.sort} onChange={(e) => onFilters({ sort: e.target.value })}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        {filtered && (
          <button type="button" onClick={clear} className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-primary/10">
            <X className="h-4 w-4" aria-hidden="true" /> Clear
          </button>
        )}
        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            Showing {number(data.pairs.length)} of {number(data.matchingPairs)}
          </span>
          <TopPicker value={top} onChange={onTop} />
        </div>
      </div>

      {data.pairs.length === 0 ? (
        <p className="rounded-lg bg-muted/60 px-3 py-6 text-center text-sm text-muted-foreground">
          {filtered ? "No pairs match this search." : "No commuter has given both an origin and a destination in these dates."}
        </p>
      ) : (
        <div className="max-h-[34rem] overflow-auto rounded-lg border border-input text-sm">
          <div className="min-w-[860px]">
            <div className={`${ROW_GRID} sticky top-0 z-10 border-b border-input bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground`}>
              <span>#</span>
              <span>Origin → Destination</span>
              <span title="How many commuters gave this pair, out of all commuters in these dates (each commuter counts once, by the latest answer)">Commuters</span>
              <span>Busiest time</span>
              <span className="text-right" title="Commuters who have no direct bus: they change buses, or there is no bus">
                Without a direct bus
              </span>
              <span />
            </div>
            <ul>
              {data.pairs.map((p, i) => {
                const id = `${p.origin}|${p.destination}`;
                return <PairRow key={id} pair={p} rank={i + 1} widest={widest} total={data.total} range={data.range} open={openKey === id} onToggle={() => setOpenKey(openKey === id ? null : id)} />;
              })}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
};

export default OriginDestinationTab;
