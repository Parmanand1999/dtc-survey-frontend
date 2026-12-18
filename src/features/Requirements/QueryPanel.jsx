import { useEffect, useMemo, useState } from "react";
import { FilterSelect } from "@/components/common/ListFilters";
import InfiniteFilterSelect from "@/components/common/InfiniteFilterSelect";
import { getQueryFilterValuesApi, getQueryOptionsApi } from "@/Services/queryService";
import { labelFor } from "./requirementLabels";
import { allChoices, loadAnswerOptions } from "./answerOptions";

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
const QueryPanel = ({ params, update }) => {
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
          const saved = (options?.[filter.options] ?? []).map((o) => o.value);
          return [filter.key, allChoices(questions, filter.fields, saved, (value) => labelFor(filter.kind, value))];
        }),
      ),
    [options, questions],
  );

  const active = QUERY_FILTERS.filter((f) => params.get(f.key)).length;
  const groupBy = params.get("groupBy") ?? "";

  return (
    <div className="flex flex-col gap-3">
      <details className="rounded-xl border border-input bg-muted/40 px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold">About this query</summary>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          {ABOUT_QUERY.map(([term, text]) => (
            <div key={term}>
              <dt className="text-xs font-semibold text-muted-foreground">{term}</dt>
              <dd className="mt-0.5">{text}</dd>
            </div>
          ))}
        </dl>
      </details>

      <details className="rounded-xl border border-input bg-card px-4 py-3" open={active > 0}>
        <summary className="cursor-pointer text-sm font-semibold">
          More filters{active ? ` · ${active} in use` : ""}
        </summary>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          {QUERY_FILTERS.map((filter) =>
            filter.long ? (
              <InfiniteFilterSelect
                key={filter.key}
                label={filter.label}
                value={params.get(filter.key) ?? ""}
                fetchPage={LONG_BOX_PAGES[filter.key]}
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
      </details>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold text-muted-foreground">Summarise by</span>
        {[{ key: "", label: "None" }, ...QUERY_GROUPS].map((group) => (
          <button
            key={group.key || "none"}
            type="button"
            aria-pressed={groupBy === group.key}
            onClick={() => update({ groupBy: group.key })}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${
              groupBy === group.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground"
            }`}
          >
            {group.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default QueryPanel;
