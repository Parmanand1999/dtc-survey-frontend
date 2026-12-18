import { useCallback, useEffect, useMemo, useState } from "react";
import { Info, SlidersHorizontal, X } from "lucide-react";
import { FilterSelect } from "@/components/common/ListFilters";
import InfiniteFilterSelect from "@/components/common/InfiniteFilterSelect";
import { getQueryFilterValuesApi, getQueryOptionsApi } from "@/Services/queryService";
import { labelFor } from "./requirementLabels";
import { allChoices, loadAnswerOptions } from "./answerOptions";

const RATINGS = [
  ["punctuality", "Punctuality"],
  ["cleanliness", "Cleanliness"],
  ["crew", "Crew"],
  ["safety", "Safety"],
];
const STARS = ["5", "4", "3", "2", "1"];

// The query filters (RFP 7) and what each one offers. `kind` is how labelFor writes the saved value.
// `fields` are the survey questions whose every answer the box offers. Stop and route boxes (`long`) have no fixed
// list and can hold thousands of values: they search the saved requirements and load more as the officer scrolls.
export const QUERY_FILTERS = [
  { key: "origin", label: "Origin", long: true },
  { key: "destination", label: "Destination", long: true },
  { key: "stop", label: "Stop (either end)", long: true },
  { key: "route", label: "Route", long: true },
  { key: "timeBand", label: "Time band", options: "timeBands", kind: "band", fields: ["morning_band", "evening_band"] },
  { key: "frequency", label: "Frequency", options: "frequencies", kind: "journeyFrequency", fields: ["journey_frequency"] },
  { key: "mode", label: "Current mode", options: "modes", kind: "currentMode", fields: ["current_mode"] },
  { key: "paymentPreference", label: "Payment preference", options: "paymentPreferences", kind: "paymentPreference", fields: ["payment_preference"] },
  { key: "ageGroup", label: "Age group", options: "ageGroups", kind: "ageGroup", fields: ["age_group"] },
  { key: "gender", label: "Gender", options: "genders", kind: "gender", fields: ["gender"] },
  { key: "occupation", label: "Occupation", options: "occupations", kind: "occupation", fields: ["occupation"] },
  { key: "purpose", label: "Journey purpose", options: "purposes", kind: "journeyPurpose", fields: ["journey_purpose"] },
  { key: "improvement", label: "Desired improvement", options: "improvements", kind: "improvement", fields: ["improvements"] },
  { key: "connectivity", label: "Bus for the journey", options: "connectivity", kind: "connectivity", fields: ["connectivity"] },
  { key: "busUse", label: "Uses DTC buses", options: "busUse", kind: "busUseStatus", fields: ["bus_use_status"] },
  { key: "travelDays", label: "Travel days", options: "travelDays", kind: "travelDays", fields: ["travel_days"] },
  // The four service ratings, 1 to 5 stars (RFP 7 "other captured fields"): a fixed list, not loaded
  ...RATINGS.map(([key, label]) => ({ key, label: `${label} rating`, kind: "rating", fixed: STARS })),
];

const FILTER_PAGE_SIZE = 20;

// One page for a long box: { items, hasNextPage }. One function per box, made once, so the box does not reload.
const LONG_BOX_PAGES = Object.fromEntries(
  QUERY_FILTERS.filter((f) => f.long).map((f) => [
    f.key,
    async ({ search, page }) => {
      const res = await getQueryFilterValuesApi({ field: f.key, search: search || undefined, page, limit: FILTER_PAGE_SIZE });
      return { items: res.data.data, hasNextPage: res.data.meta.hasNextPage };
    },
  ]),
);

// "Summarise by": group -> the heading, and how its saved values are written
export const QUERY_GROUPS = [
  { key: "origin", label: "Origin", place: true },
  { key: "destination", label: "Destination", place: true },
  { key: "route", label: "Route", kind: "route" },
  { key: "morningBand", label: "Morning time band", kind: "band" },
  { key: "eveningBand", label: "Evening time band", kind: "band" },
  { key: "frequency", label: "Frequency", kind: "journeyFrequency" },
  { key: "mode", label: "Current mode", kind: "currentMode" },
  { key: "paymentPreference", label: "Payment preference", kind: "paymentPreference" },
  { key: "purpose", label: "Journey purpose", kind: "journeyPurpose" },
  { key: "improvement", label: "Desired improvement", kind: "improvement" },
  { key: "ageGroup", label: "Age group", kind: "ageGroup" },
  { key: "gender", label: "Gender", kind: "gender" },
  { key: "occupation", label: "Occupation", kind: "occupation" },
  { key: "connectivity", label: "Bus availability", kind: "connectivity" }, // direct / change bus / no bus
  { key: "busUse", label: "DTC bus usage", kind: "busUseStatus" }, // regular / occasional / never
  { key: "travelDays", label: "Days of travel", kind: "travelDays" }, // weekdays / weekends / all days
  ...RATINGS.map(([key, label]) => ({ key, label: `${label} rating`, kind: "rating" })),
];

// RFP 7: the query facility must say what it covers, who may use it, how its results are checked and its limits,
// and that it works only on stored data without inventing facts.
const ABOUT_QUERY = [
  ["What it covers", "Only the data stored in the portal: what citizens sent on WhatsApp and what officers decided in the review queue. It does not infer or invent facts that were not captured."],
  ["Who can use it", "Signed-in DTC officers and admins with the query permission. Each query run is written to the audit log (what was asked, not what was found). Export depends on the role, every export is logged, and mobile numbers stay masked."],
  ["How results are checked", "Current demand counts only the latest valid version of each requirement. Current demand, withdrawn requirements and replaced versions together add up to All versions. The Summarise by rows add up to the number of matching records."],
  ["Limits", "Filters work on the answers as saved: a question the citizen skipped is not guessed. A stop counts as the master data stop it was matched or mapped to. Travel requirements and issue reports are searched separately and never counted together. Filters never change the stored records."],
];

// The query filters and "Summarise by" of the Requirements screen. The choices live in the address bar (`params`),
// so a filtered list can be bookmarked or reached again with the browser's back button.
// toolbarEnd: shown at the end of the toolbar (the page puts "Clear all filters" there, so the filter row stays one line)
const QueryPanel = ({ params, update, toolbarEnd = null }) => {
  const [options, setOptions] = useState(null); // null while loading, {} if they could not be loaded

  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    let ignore = false;
    loadAnswerOptions().then((list) => !ignore && setQuestions(list));
    getQueryOptionsApi()
      .then((res) => !ignore && setOptions(res.data.data))
      .catch(() => !ignore && setOptions({}));
    return () => {
      ignore = true;
    };
  }, []);

  // The short boxes: every answer of the question, and any other value that was saved
  const choices = useMemo(
    () =>
      Object.fromEntries(
        QUERY_FILTERS.filter((filter) => !filter.long).map((filter) => {
          if (filter.fixed) return [filter.key, filter.fixed.map((value) => ({ value, label: labelFor(filter.kind, value) }))];
          const saved = (options?.[filter.options] ?? []).map((o) => o.value);
          return [filter.key, allChoices(questions, filter.fields, saved, (value) => labelFor(filter.kind, value))];
        }),
      ),
    [options, questions],
  );

  const inUse = QUERY_FILTERS.filter((f) => params.get(f.key));
  const groupBy = params.get("groupBy") ?? "";
  const [showFilters, setShowFilters] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  // Names of the chosen stops and routes, for the chips (the address bar only holds their IDs)
  const [longNames, setLongNames] = useState({});
  const rememberName = useCallback((key) => (value, name) => setLongNames((prev) => (prev[key]?.[value] === name ? prev : { ...prev, [key]: { ...prev[key], [value]: name } })), []);
  const nameSetters = useMemo(() => Object.fromEntries(QUERY_FILTERS.filter((f) => f.long).map((f) => [f.key, rememberName(f.key)])), [rememberName]);
  const chipText = (filter) => {
    const value = params.get(filter.key);
    return filter.long ? (longNames[filter.key]?.[value] ?? value) : labelFor(filter.kind, value);
  };

  const toolButton = (on) =>
    `flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors ${
      on ? "border-primary bg-primary/10 text-primary" : "border-input bg-card text-foreground hover:bg-muted"
    }`;

  return (
    <div className="flex flex-col gap-2">
      {/* One toolbar: the extra filters, Summarise by and About. Each opens below it only when asked. */}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-expanded={showFilters} aria-controls="more-filters" onClick={() => setShowFilters((v) => !v)} className={toolButton(showFilters)}>
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          More filters
          {inUse.length > 0 && <span className="rounded-md bg-primary px-1.5 text-xs text-primary-foreground tabular-nums">{inUse.length}</span>}
        </button>
        <label className="flex h-9 items-center gap-2 rounded-lg border border-input bg-card pl-3 text-sm font-semibold text-muted-foreground">
          Summarise by
          <select
            className="h-full cursor-pointer rounded-r-lg bg-transparent pr-2 font-semibold text-foreground outline-none"
            value={groupBy}
            onChange={(e) => update({ groupBy: e.target.value })}
          >
            <option value="">None</option>
            {QUERY_GROUPS.map((group) => (
              <option key={group.key} value={group.key}>
                {group.label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" aria-expanded={showAbout} aria-controls="about-query" onClick={() => setShowAbout((v) => !v)} className={toolButton(showAbout)}>
          <Info className="h-4 w-4" aria-hidden="true" />
          About this query
        </button>
        {toolbarEnd}
      </div>

      {/* The filters in use, so nothing hidden behind "More filters" is forgotten. Each one is removed with one click. */}
      {inUse.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Filters in use">
          {inUse.map((filter) => (
            <span key={filter.key} className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 py-0.5 pr-1 pl-2.5 text-xs">
              <span className="text-muted-foreground">{filter.label}:</span>
              <span className="font-semibold">{chipText(filter)}</span>
              <button
                type="button"
                aria-label={`Remove the ${filter.label} filter`}
                onClick={() => update({ [filter.key]: "" })}
                className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-primary/10 hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {inUse.length > 1 && (
            <button type="button" onClick={() => update(Object.fromEntries(inUse.map((f) => [f.key, ""])))} className="cursor-pointer px-1 text-xs font-semibold text-primary hover:underline">
              Remove these
            </button>
          )}
        </div>
      )}

      {showAbout && (
        <dl id="about-query" className="grid gap-3 rounded-xl border border-input bg-muted/40 p-4 text-sm sm:grid-cols-2">
          {ABOUT_QUERY.map(([term, text]) => (
            <div key={term}>
              <dt className="text-xs font-semibold text-muted-foreground">{term}</dt>
              <dd className="mt-0.5">{text}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* Kept on the page while closed, so the names of chosen stops and routes are found for the chips */}
      <div id="more-filters" hidden={!showFilters} className="rounded-xl border border-input bg-card p-4">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] items-end gap-3 [&>*]:w-full [&_select]:w-full [&>*>button]:w-full">
          {QUERY_FILTERS.map((filter) =>
            filter.long ? (
              <InfiniteFilterSelect
                key={filter.key}
                label={filter.label}
                value={params.get(filter.key) ?? ""}
                fetchPage={LONG_BOX_PAGES[filter.key]}
                onValueName={nameSetters[filter.key]}
                onChange={(value) => update({ [filter.key]: value })}
              />
            ) : (
              <FilterSelect
                key={filter.key}
                label={filter.label}
                value={params.get(filter.key) ?? ""}
                options={choices[filter.key]}
                onChange={(value) => update({ [filter.key]: value })}
              />
            ),
          )}
        </div>
        {options && !Object.keys(options).length && (
          <p className="mt-2 text-xs text-destructive">The choices could not be loaded. Reload the page to try again.</p>
        )}
      </div>
    </div>
  );
};

export default QueryPanel;
