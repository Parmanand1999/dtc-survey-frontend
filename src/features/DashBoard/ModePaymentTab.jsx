import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Bus, Route, Wallet } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { labelFor } from "@/features/Requirements/requirementLabels";
import { Empty, KpiCard, LINK, MiniBar, Panel, Row, dates, number, routeText } from "./glanceUi";

// Mode and payment tab (RFP 7): current modes and preferred payment methods, clearly distinguished from currently
// available ticketing/payment capabilities. Two panels, one per point. Both are what commuters said; the payment panel is
// marked as a preference, because the portal holds no list of what DTC accepts today. Every answer says WHERE it comes
// from most (journey and route), and every row and link opens the commuters' answers on the Requirements page.

const PARTS = {
  currentMode: { title: "How they travel today", kind: "currentMode", color: "bg-chart-3", filter: "mode" },
  paymentPreference: { title: "How they would like to pay", kind: "paymentPreference", color: "bg-chart-2", filter: "paymentPreference" },
};
const PREFERENCE_TIP = "What commuters would like. It is not what DTC accepts today: the portal has no list of DTC's ticketing or payment options.";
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

// A small mark beside the panel title, so "today" and "would like" are never read as the same thing
const Tag = ({ children, tip }) => (
  <span title={tip} className="shrink-0 rounded bg-muted px-1.5 py-px text-[11px] whitespace-nowrap text-muted-foreground">
    {children}
  </span>
);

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

const ModePaymentTab = ({ data }) => {
  const [sheet, setSheet] = useState({ part: null, open: false });
  const open = (part) => () => setSheet({ part, open: true });
  const when = dates(data.range);
  const { currentMode, paymentPreference } = data;
  const [topMode] = currentMode.rows;
  const [topPay] = paymentPreference.rows;
  const count = (value) => currentMode.rows.find((r) => r.value === value)?.count ?? 0;
  const onBus = count("dtc_bus") + count("cluster_bus");
  const tip = (section) => `${when} · ${number(section.answered)} of ${number(data.total)} commuters answered`;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <KpiCard
          icon={Route}
          tone="blue"
          title="Most used today"
          value={topMode ? label("currentMode", topMode.value) : "—"}
          note={topMode ? `${number(topMode.count)} of ${number(currentMode.answered)} commuters` : "No answers"}
          tip={tip(currentMode)}
          onOpen={open("currentMode")}
        />
        <KpiCard
          icon={Bus}
          tone="green"
          title="Take a bus today"
          value={number(onBus)}
          note={`of ${number(currentMode.answered)} · DTC ${number(count("dtc_bus"))} · cluster ${number(count("cluster_bus"))}`}
          tip={`${tip(currentMode)}. DTC bus and cluster bus together.`}
          onOpen={open("currentMode")}
        />
        <KpiCard
          icon={Wallet}
          tone="orange"
          title="Most wanted way to pay"
          value={topPay ? label("paymentPreference", topPay.value) : "—"}
          note={topPay ? `${number(topPay.count)} of ${number(paymentPreference.answered)} commuters` : "No answers"}
          tip={`${tip(paymentPreference)}. ${PREFERENCE_TIP}`}
          onOpen={open("paymentPreference")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={PARTS.currentMode.title}
          tip={tip(currentMode)}
          extra={<Tag tip="What commuters use now, as they told us">Today</Tag>}
          onAll={open("currentMode")}
          allCount={currentMode.rows.length}
        >
          <AnswerRows part="currentMode" section={currentMode} when={when} range={data.range} />
        </Panel>
        <Panel
          title={PARTS.paymentPreference.title}
          tip={`${tip(paymentPreference)}. ${PREFERENCE_TIP}`}
          extra={<Tag tip={PREFERENCE_TIP}>Preference, not DTC's ticketing</Tag>}
          onAll={open("paymentPreference")}
          allCount={paymentPreference.rows.length}
        >
          <AnswerRows part="paymentPreference" section={paymentPreference} when={when} range={data.range} />
        </Panel>
      </div>

      <AllSheet sheet={sheet} data={data} onClose={() => setSheet((s) => ({ ...s, open: false }))} />
    </div>
  );
};

// "View all": every answer, with the journey and the route it comes from most, and links to the answers behind it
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
              <SheetDescription title={sheet.part === "paymentPreference" ? PREFERENCE_TIP : undefined}>
                {dates(data.range)} · {number(section.answered)} answered
                {section.notGiven > 0 && `, ${number(section.notGiven)} not given`}
                {sheet.part === "paymentPreference" && " · a preference, not DTC's ticketing"}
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

export default ModePaymentTab;
