import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, Repeat, Sun, Sunset } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { labelFor } from "@/features/Requirements/requirementLabels";
import { Empty, KpiCard, LINK, MiniBar, Panel, Row, dates, number, routeText } from "./glanceUi";

// Time patterns tab (RFP 7): separate morning/evening travel bands; weekday/weekend and frequency patterns where captured.
// Four panels, one per point. Every answer says WHERE it comes from most: the journey (From → To) and the route.
// Empty answers are only counted ("not given"), never drawn as a pattern. Every bar and row opens the commuters' answers.

const PARTS = {
  morning: { title: "Morning travel", kind: "band", color: "bg-chart-1", filter: "timeBand" },
  evening: { title: "Evening travel", kind: "band", color: "bg-chart-2", filter: "timeBand" },
  travelDays: { title: "Weekdays or weekends", kind: "travelDays", color: "bg-chart-3", filter: "travelDays" },
  frequency: { title: "How often", kind: "journeyFrequency", color: "bg-chart-5", filter: "frequency" },
};
const query = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
// The commuters behind one answer, on the Requirements page (its filters), for the same dates
const answersOf = (part, value, range, extra = {}) => `/requirements?${query({ [PARTS[part].filter]: value, ...extra, from: range.from, to: range.to })}`;
const label = (part, value) => labelFor(PARTS[part].kind, value);

// "Narela Terminal → Jaitpur Crossing · Route 764 · Jharoda Kalan ⇄ Nehru Place"
const whereText = (r) =>
  [r.topJourney && `${r.topJourney.origin} → ${r.topJourney.destination}`, r.topRoute && `Route ${routeText(r.topRoute)}`].filter(Boolean).join(" · ") || "No place or route given";
const whereTip = (r) =>
  [r.topJourney && `Most: ${r.topJourney.origin} → ${r.topJourney.destination} (${number(r.topJourney.count)})`, r.topRoute && `Route ${routeText(r.topRoute)} (${number(r.topRoute.count)})`]
    .filter(Boolean)
    .join(" · ");
const busiest = (rows) => rows.reduce((best, r) => (!best || r.count > best.count ? r : best), null);

// The bands of one part of the day as columns, in clock order. Hover a column for its numbers and where.
const BandChart = ({ part, section, when, range }) => {
  const navigate = useNavigate();
  const { rows, answered } = section;
  const widest = Math.max(1, ...rows.map((r) => r.count));
  const top = busiest(rows);
  if (rows.length === 0) return <Empty text="Nobody answered this in these dates." />;
  return (
    <li className="flex flex-col gap-1.5 px-2 pb-1">
      <div className="flex h-32 items-end gap-1.5 pt-2">
        {rows.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => navigate(answersOf(part, r.value, range))}
            title={`${when} · ${label(part, r.value)}: ${number(r.count)} of ${number(answered)} commuters${whereTip(r) ? `\n${whereTip(r)}` : ""}\nClick to see their answers.`}
            className="group flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-1"
          >
            <span className="text-xs font-semibold tabular-nums">{number(r.count)}</span>
            <span
              className={`w-full max-w-10 rounded-t-md ${PARTS[part].color} ${r === top ? "" : "opacity-60"} transition-opacity group-hover:opacity-100`}
              style={{ height: `${Math.max(4, (r.count / widest) * 75)}%` }}
            />
            <span className="w-full truncate text-center text-[11px] leading-tight text-muted-foreground">{label(part, r.value)}</span>
          </button>
        ))}
      </div>
      <p className="truncate border-t border-input/60 pt-1.5 text-xs" title={whereTip(top)}>
        <span className="font-semibold">Busiest {label(part, top.value)}:</span> <span className="text-muted-foreground">{whereText(top)}</span>
      </p>
    </li>
  );
};

// Weekdays/weekends and frequency: one row per answer, with where it comes from most
const AnswerRows = ({ part, section, when, range }) => {
  const navigate = useNavigate();
  const { rows, answered } = section;
  const widest = Math.max(1, ...rows.map((r) => r.count));
  if (rows.length === 0) return <Empty text="Nobody answered this in these dates." />;
  return rows.slice(0, 5).map((r) => (
    <Row
      key={r.value}
      title={label(part, r.value)}
      sub={whereText(r)}
      right={<MiniBar count={r.count} of={answered} widest={widest} color={PARTS[part].color} />}
      tip={`${when} · ${label(part, r.value)}: ${number(r.count)} of ${number(answered)} commuters${whereTip(r) ? `\n${whereTip(r)}` : ""}\nClick to see their answers.`}
      onClick={() => navigate(answersOf(part, r.value, range))}
    />
  ));
};

const TimePatternsTab = ({ data }) => {
  const [sheet, setSheet] = useState({ part: null, open: false });
  const open = (part) => () => setSheet({ part, open: true });
  const when = dates(data.range);
  const { morning, evening, travelDays, frequency } = data;
  const topMorning = busiest(morning.rows);
  const topEvening = busiest(evening.rows);
  const count = (section, value) => section.rows.find((r) => r.value === value)?.count ?? 0;
  const tip = (section) => `${when} · ${number(section.answered)} of ${number(data.total)} commuters answered`;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <KpiCard
          icon={Sun}
          tone="green"
          title="Busiest morning"
          value={topMorning ? label("morning", topMorning.value) : "—"}
          note={topMorning ? `${number(topMorning.count)} of ${number(morning.answered)} commuters` : "No answers"}
          tip={tip(morning)}
          onOpen={open("morning")}
        />
        <KpiCard
          icon={Sunset}
          tone="orange"
          title="Busiest evening"
          value={topEvening ? label("evening", topEvening.value) : "—"}
          note={topEvening ? `${number(topEvening.count)} of ${number(evening.answered)} commuters` : "No answers"}
          tip={tip(evening)}
          onOpen={open("evening")}
        />
        <KpiCard
          icon={CalendarDays}
          tone="blue"
          title="Travel on weekdays"
          value={number(count(travelDays, "weekdays"))}
          note={`of ${number(travelDays.answered)} · ${number(count(travelDays, "weekends"))} weekends · ${number(count(travelDays, "all_days"))} all days`}
          tip={tip(travelDays)}
          onOpen={open("travelDays")}
        />
        <KpiCard
          icon={Repeat}
          tone="slate"
          title="Travel daily"
          value={number(count(frequency, "daily"))}
          note={`of ${number(frequency.answered)} commuters`}
          tip={tip(frequency)}
          onOpen={open("frequency")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {["morning", "evening"].map((part) => (
          <Panel key={part} title={PARTS[part].title} tip={`${tip(data[part])}. Morning and evening are counted apart.`} onAll={open(part)}>
            <BandChart part={part} section={data[part]} when={when} range={data.range} />
          </Panel>
        ))}
        {["travelDays", "frequency"].map((part) => (
          <Panel key={part} title={PARTS[part].title} tip={tip(data[part])} onAll={open(part)}>
            <AnswerRows part={part} section={data[part]} when={when} range={data.range} />
          </Panel>
        ))}
      </div>

      <AllSheet sheet={sheet} data={data} onClose={() => setSheet((s) => ({ ...s, open: false }))} />
    </div>
  );
};

// "View all": every answer of one part, with the journey and the route it comes from most
const AllSheet = ({ sheet, data, onClose }) => {
  const section = sheet.part ? data[sheet.part] : null;
  const widest = section ? Math.max(1, ...section.rows.map((r) => r.count)) : 1;
  return (
    <Sheet open={sheet.open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
        {section && (
          <>
            <SheetHeader className="border-b border-input/60 pr-12">
              <SheetTitle className="text-base font-semibold">{PARTS[sheet.part].title}</SheetTitle>
              <SheetDescription>
                {dates(data.range)} · {number(section.answered)} answered
                {section.notGiven > 0 && `, ${number(section.notGiven)} not given`}
              </SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto p-4">
              {section.rows.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Nobody answered this in these dates.</p>
              ) : (
                <ul className="divide-y divide-input/60 rounded-lg border border-input">
                  {section.rows.map((r) => (
                    <li key={r.value} className="flex flex-col gap-1 px-3 py-2">
                      <span className="grid grid-cols-[minmax(0,1fr)_10rem] items-center gap-3">
                        <span className="text-sm font-medium">{label(sheet.part, r.value)}</span>
                        <MiniBar count={r.count} of={section.answered} widest={widest} color={PARTS[sheet.part].color} />
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {r.topJourney ? `Most: ${r.topJourney.origin} → ${r.topJourney.destination} (${number(r.topJourney.count)})` : "No From and To given"}
                      </span>
                      {r.topRoute && (
                        <span className="text-xs text-muted-foreground">
                          Route {routeText(r.topRoute)} ({number(r.topRoute.count)})
                        </span>
                      )}
                      <span className="flex flex-wrap justify-end gap-x-4 gap-y-1">
                        {r.topRoute && (
                          <Link to={answersOf(sheet.part, r.value, data.range, { route: r.topRoute.route })} className={LINK}>
                            {number(r.topRoute.count)} on route {r.topRoute.route} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                        <Link to={answersOf(sheet.part, r.value, data.range)} className={LINK}>
                          {r.count === 1 ? "1 answer" : `All ${number(r.count)} answers`} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default TimePatternsTab;
