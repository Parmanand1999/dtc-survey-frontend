import { useEffect, useState } from "react";
import { ArrowRight, Lightbulb } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getDashboardSuggestionsApi } from "@/Services/dashboardService";
import { labelFor } from "@/features/Requirements/requirementLabels";
import { getErrorMessage } from "@/utils/apiError";
import { LINK, dates, exact, number, routeText } from "./glanceUi";

// Data-driven suggestions (RFP 3 and 7): a button in the dashboard header that opens the list on the right.
// The server makes them by fixed rules, at most one of each kind, only with 5 or more behind it.
const query = (params) => new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();

const RATINGS = { punctuality: "punctuality", cleanliness: "cleanliness", crew: "crew behaviour", safety: "safety" };
const whyRoute = (s) =>
  [
    ...s.lowRatings.map((r) => `${RATINGS[r.rating]} rated ${r.average}/5`),
    s.complaints > 0 && `${number(s.complaints)} ${s.complaints === 1 ? "complaint" : "complaints"}`,
  ]
    .filter(Boolean)
    .join(" · ");

// One suggestion in words: what was seen, what to review, and the list behind it
const describe = (s, range) => {
  const when = { from: range.from, to: range.to };
  const complaints = (params) => `/issues?${query({ ...params, range: "custom", ...when })}`;
  const answers = (params) => `/requirements?${query({ ...params, ...when })}`;
  switch (s.type) {
    case "connectivity":
      return {
        kind: "Connectivity",
        seen: `${s.origin} → ${s.destination}: ${number(s.count)} commuters have no direct bus (${number(s.noBus)} no bus, ${number(s.changeBus)} change bus)`,
        review: "Review a direct bus link",
        // the same commuters: this journey, and their answer when they all gave the same one
        to: answers({
          origin: s.originValue,
          destination: s.destinationValue,
          connectivity: s.noBus === s.count ? "no_bus" : s.changeBus === s.count ? "change_bus" : undefined,
        }),
      };
    case "frequency":
      return {
        kind: "Frequency",
        // the same route and numbers as the Overview panel "Routes where commuters ask for more buses"
        seen: `Route ${routeText(s.route)}: ${[
          s.asked > 0 && `${number(s.asked)} ${s.asked === 1 ? "commuter asked" : "commuters asked"} for more buses`,
          s.overcrowding > 0 && `${number(s.overcrowding)} overcrowding ${s.overcrowding === 1 ? "complaint" : "complaints"}`,
        ]
          .filter(Boolean)
          .join(" · ")}`,
        review: "Review how often the bus runs",
        links: [
          s.asked > 0 && { label: "Commuters", to: answers({ route: s.route.route, improvement: "more_frequency" }) },
          s.overcrowding > 0 && { label: "Complaints", to: complaints({ category: "overcrowding", route: s.route.route }) },
        ].filter(Boolean),
      };
    case "schedule":
      return {
        kind: "Schedule",
        seen: `Route ${routeText(s.route)}: ${number(s.count)} "bus was late" complaints`,
        review: "Review the timings",
        to: complaints({ category: "late_bus", route: s.route.route }),
      };
    case "route":
      return {
        kind: "Route",
        seen: `Route ${routeText(s.route)}: ${whyRoute(s)}`,
        review: "Review this route",
        to: s.complaints > 0 ? complaints({ route: s.route.route }) : answers({ route: s.route.route }),
      };
    case "demand":
      return {
        kind: "Demand",
        seen: `${s.origin} → ${s.destination}: ${number(s.count)} commuters, ${exact(s.noDirectShare)}% without a direct bus${s.peakMorningBand ? `, mostly ${labelFor("band", s.peakMorningBand)} in the morning` : ""}`,
        review: "Review the service between these places",
        to: answers({ origin: s.originValue, destination: s.destinationValue }),
      };
    default:
      return null;
  }
};

const Suggestions = ({ from, to }) => {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState({ key: null, data: null, error: "" });
  // Loaded when the dates change and each time the panel is opened
  const key = `${from}|${to}`;

  useEffect(() => {
    let current = true;
    getDashboardSuggestionsApi({ ...(from && { from }), ...(to && { to }) })
      .then((res) => current && setResult({ key, data: res.data.data, error: "" }))
      .catch((err) => current && setResult({ key, data: null, error: err.response ? getErrorMessage(err, "Could not load the suggestions.") : "Could not reach the server." }));
    return () => {
      current = false;
    };
  }, [key, open, from, to]);

  const data = result.key === key ? result.data : null;
  const items = data ? data.suggestions.map((s) => describe(s, data.range)).filter(Boolean) : [];

  return (
    <>
      <Button
        type="button"
        variant="outline"
        title="What the commuters' answers suggest looking at"
        onClick={() => setOpen(true)}
        className="flex h-9 cursor-pointer items-center gap-2"
      >
        <Lightbulb className="h-4 w-4" /> Suggestions
        {items.length > 0 && <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] text-primary tabular-nums">{items.length}</span>}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-lg">
          <SheetHeader className="border-b border-input/60 pr-12">
            <SheetTitle className="text-base font-semibold">Suggestions</SheetTitle>
            <SheetDescription>{data ? dates(data.range) : "Loading…"}</SheetDescription>
            <p className="text-sm text-muted-foreground">
              Shown when at least {data?.minimum ?? 5} commuters say the same thing, in their answers or complaints. A point to look into, not a final finding.
            </p>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4">
            {result.key === key && result.error ? (
              <p className="text-sm text-destructive">{result.error}</p>
            ) : data && items.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nothing yet: no point has {data.minimum} or more commuters behind it in these dates.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {items.map((item) => (
                  <li key={item.kind} className="rounded-lg border border-input px-3 py-2.5">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase">{item.kind}</p>
                    <p className="mt-0.5 text-sm">{item.seen}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold">{item.review}</span>
                      <span className="flex items-center gap-3">
                        {(item.links ?? [{ label: "View", to: item.to }]).map((l) => (
                          <Link key={l.to} to={l.to} className={LINK}>
                            {l.label} <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ))}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default Suggestions;
