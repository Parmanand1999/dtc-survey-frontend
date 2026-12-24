import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, MapPinned, Search, Users, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getDashboardOriginDestinationApi } from "@/Services/dashboardService";
import { getErrorMessage } from "@/utils/apiError";
import { labelFor } from "@/features/Requirements/requirementLabels";
import { CheckTag, Empty, KpiCard, LINK, MiniBar, Panel, Row, dates, exact, number, sum } from "./glanceUi";

// Origin–destination tab (RFP 7, OD demand): where commuters want to travel (From → To), how many on each journey,
// when and how often they travel on it. Connectivity and places not in DTC's list are on other tabs, not repeated here.

const TOP = 5; // journeys on the page
const FULL = 50; // journeys in "View all" (the API's most)

const query = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
// The commuters of a journey on the Requirements page, for the same dates; a time band narrows it
const answersOf = (j, range, extra = {}) => `/requirements?${query({ origin: j.originValue, destination: j.destinationValue, ...extra, from: range.from, to: range.to })}`;
const see = (n) => (n === 1 ? "See this commuter" : `See these ${number(n)} commuters`);
const journeyName = (j) => `${j.origin} → ${j.destination}`;
const band = (value) => labelFor("band", value);
const often = (value) => labelFor("journeyFrequency", value);
// "How often: Daily 21 · 3–4 days a week 9" (most first), for the hover of a journey
const oftenShort = (j) => (j.frequency?.length ? ` How often: ${j.frequency.map((f) => `${often(f.value)} ${exact(f.count)}`).join(" · ")}.` : "");
// The band most of them chose (the earliest on a tie)
const busiest = (bands) => bands.reduce((best, b) => (!best || b.count > best.count ? b : best), null);
// "Morning 8–9 am (4) · Evening 6–7 pm (3)": both from the commuters of this journey
const whenShort = (j) => {
  const m = busiest(j.morning);
  const e = busiest(j.evening);
  if (!m && !e) return "Time not given";
  return [m && `Morning ${band(m.value)} (${number(m.count)})`, e && `Evening ${band(e.value)} (${number(e.count)})`].filter(Boolean).join(" · ");
};

const OriginDestinationTab = ({ data }) => {
  // The side sheet; n makes every opening start fresh (search cleared). journey: the one to show open.
  const [sheet, setSheet] = useState(null);
  const open = (journey) => () => setSheet((s) => ({ journey, open: true, n: (s?.n ?? 0) + 1 }));
  const close = () => setSheet((s) => s && { ...s, open: false });

  const { range, total, withBoth, distinctPairs } = data;
  const when = dates(range);
  const rows = data.pairs.slice(0, TOP);
  const widest = Math.max(1, ...rows.map((j) => j.count));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <KpiCard
          icon={Users}
          tone="green"
          title="Commuters with a journey"
          value={withBoth}
          note={`of ${number(total)} commuters`}
          tip={`${when}: ${exact(withBoth)} of ${exact(total)} commuters gave both From and To; ${exact(total - withBoth)} did not`}
          onOpen={open(null)}
        />
        <KpiCard
          icon={MapPinned}
          tone="blue"
          title="Different journeys"
          value={distinctPairs}
          note="From → To"
          tip={`${when}: different From → To journeys. A → B and B → A are counted apart.`}
          onOpen={open(null)}
        />
      </div>

      <Panel title="Busiest journeys (From → To)" tip={`${when}: commuters on each journey, out of ${exact(withBoth)} who gave both places, and when most of them travel`} onAll={open(null)} allCount={distinctPairs}>
        {rows.length === 0 && <Empty text="No commuter gave both From and To in these dates." />}
        {rows.map((j) => (
          <Row
            key={`${j.originValue}|${j.destinationValue}`}
            title={journeyName(j)}
            tag={!j.mapped && <CheckTag />}
            sub={whenShort(j)}
            right={<MiniBar count={j.count} of={withBoth} widest={widest} color="bg-chart-1" />}
            tip={`${when}: ${journeyName(j)}, ${exact(j.count)} of ${exact(withBoth)} commuters.${oftenShort(j)} Click to see every time band and how often.`}
            onClick={open(`${j.originValue}|${j.destinationValue}`)}
          />
        ))}
      </Panel>

      <Sheet open={Boolean(sheet?.open)} onOpenChange={(isOpen) => !isOpen && close()}>
        <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-2xl">
          {sheet && <JourneysSheet key={sheet.n} data={data} openJourney={sheet.journey} />}
        </SheetContent>
      </Sheet>
    </div>
  );
};

// ---------- "View all": every journey, with every morning and evening band ----------

// The full list for the same dates, read when the sheet opens and again when the search changes
const useJourneys = (range, search) => {
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    getDashboardOriginDestinationApi({ from: range.from, to: range.to, limit: FULL, search: search || undefined })
      .then((res) => live && setState({ loading: false, data: res.data.data, error: "" }))
      .catch((err) => live && setState((s) => ({ ...s, loading: false, error: err.response ? getErrorMessage(err, "Could not load the list.") : "Could not reach the server." })));
    return () => {
      live = false;
    };
  }, [range.from, range.to, search]);
  return state;
};

const SearchBox = ({ onSearch }) => {
  const [text, setText] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => onSearch(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text, onSearch]);
  return (
    <label className="relative mt-2 block">
      <span className="sr-only">Search a place</span>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input type="text" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Search a place (From or To)" maxLength={60} className="h-9 w-full rounded-lg border border-input bg-card pr-8 pl-8 text-sm" />
      {text && (
        <button type="button" onClick={() => setText("")} aria-label="Clear the search" className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      )}
    </label>
  );
};

const JourneysSheet = ({ data, openJourney }) => {
  const [search, setSearch] = useState("");
  const full = useJourneys(data.range, search);
  // Until the full list comes, the page's own rows are shown
  const d = full.data ?? data;
  const widest = Math.max(1, ...d.pairs.map((j) => j.count));
  return (
    <>
      <SheetHeader className="border-b border-input/60 pr-12">
        <SheetTitle className="text-base font-semibold">Journeys (From → To)</SheetTitle>
        <SheetDescription>{dates(data.range)}</SheetDescription>
        <SearchBox onSearch={setSearch} />
      </SheetHeader>
      <div className={`flex-1 overflow-y-auto p-4 transition-opacity ${full.loading ? "opacity-60" : ""}`}>
        {full.error ? (
          <p className="text-sm text-destructive">{full.error}</p>
        ) : d.pairs.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{search ? "No journey matches this search." : "No commuter gave both From and To in these dates."}</p>
        ) : (
          <>
            <p className="mb-2 text-xs text-muted-foreground">
              {number(d.withBoth)} of {number(d.total)} commuters gave both places · {number(d.total - d.withBoth)} did not
              {d.pairs.length < d.matchingPairs && ` · showing ${number(d.pairs.length)} of ${number(d.matchingPairs)} journeys, search to find the others`}
            </p>
            <ul className="divide-y divide-input/60 rounded-lg border border-input">
              {d.pairs.map((j) => {
                const id = `${j.originValue}|${j.destinationValue}`;
                return <JourneyDetail key={id} j={j} of={d.withBoth} widest={widest} range={d.range} initiallyOpen={openJourney === id} />;
              })}
            </ul>
          </>
        )}
      </div>
    </>
  );
};

// One journey; open it for every morning and evening band and how-often answer its commuters chose, each opening those commuters
const JourneyDetail = ({ j, of, widest, range, initiallyOpen }) => {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_10rem_1rem] items-center gap-3 px-3 py-2 text-left hover:bg-muted/50 ${open ? "bg-muted/40" : ""}`}>
        <span className="min-w-0">
          <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-medium">
            {journeyName(j)}
            {!j.mapped && <CheckTag />}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{whenShort(j)}</span>
        </span>
        <MiniBar count={j.count} of={of} widest={widest} color="bg-chart-1" />
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="flex flex-col gap-2 bg-muted/20 px-4 pt-1 pb-3 text-sm">
          <Bands title="Morning" bands={j.morning} j={j} range={range} />
          <Bands title="Evening" bands={j.evening} j={j} range={range} />
          <Bands title="How often" bands={j.frequency ?? []} j={j} range={range} filter="frequency" label={often} />
          <Link to={answersOf(j, range)} className={`self-end ${LINK}`}>
            {see(j.count)} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </li>
  );
};

// "Morning: 8–9 am 4 · 9–10 am 2 · Not answered 1" (adds up to the commuters of the journey); the same for how often
const Bands = ({ title, bands, j, range, filter = "timeBand", label = band }) => {
  const notAnswered = j.count - sum(bands);
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="w-16 shrink-0 text-xs font-semibold text-muted-foreground">{title}</span>
      {bands.map((b) => (
        <Link key={b.value} to={answersOf(j, range, { [filter]: b.value })} className="text-primary hover:underline" title={`${see(b.count)} who travel ${filter === "frequency" ? label(b.value).toLowerCase() : label(b.value)}`}>
          {label(b.value)} <strong className="tabular-nums">{number(b.count)}</strong>
        </Link>
      ))}
      {notAnswered > 0 && (
        <span className="text-muted-foreground">
          Not answered <span className="tabular-nums">{number(notAnswered)}</span>
        </span>
      )}
    </p>
  );
};

export default OriginDestinationTab;
