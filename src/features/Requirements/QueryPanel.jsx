import { useEffect, useMemo, useState } from "react";
import { FilterSelect } from "@/components/common/ListFilters";
import { getQueryOptionsApi } from "@/Services/queryService";
import { labelFor } from "./requirementLabels";
import { allChoices, loadAnswerOptions } from "./answerOptions";

// The query filters (RFP 7) and what each one offers. `kind` is how labelFor writes the saved value.
// `fields` are the survey questions whose every answer the box offers. Route and place boxes have no fixed
// list: they offer what appears in the saved requirements.
export const QUERY_FILTERS = [
  { key: "origin", label: "Origin", options: "origins", place: true },
  { key: "destination", label: "Destination", options: "destinations", place: true },
  { key: "stop", label: "Stop (either end)", options: "stops", place: true },
  { key: "route", label: "Route", options: "routes", kind: "route" },
  { key: "timeBand", label: "Time band", options: "timeBands", kind: "band", fields: ["morning_band", "evening_band"] },
  { key: "frequency", label: "Frequency", options: "frequencies", kind: "journeyFrequency", fields: ["journey_frequency"] },
  { key: "mode", label: "Current mode", options: "modes", kind: "currentMode", fields: ["current_mode"] },
  { key: "paymentPreference", label: "Payment preference", options: "paymentPreferences", kind: "paymentPreference", fields: ["payment_preference"] },
  { key: "ageGroup", label: "Age group", options: "ageGroups", kind: "ageGroup", fields: ["age_group"] },
  { key: "gender", label: "Gender", options: "genders", kind: "gender", fields: ["gender"] },
  { key: "occupation", label: "Occupation", options: "occupations", kind: "occupation", fields: ["occupation"] },
  { key: "purpose", label: "Journey purpose", options: "purposes", kind: "journeyPurpose", fields: ["journey_purpose"] },
  { key: "improvement", label: "Desired improvement", options: "improvements", kind: "improvement", fields: ["improvements"] },
];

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
];

const writeValue = (kind, value) => (kind === "route" ? value : labelFor(kind, value));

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

  const choices = useMemo(() => {
    const places = (list) => (list ?? []).map((p) => ({ value: p.id, label: p.name }));
    const stops = new Map([...places(options?.origins), ...places(options?.destinations)].map((p) => [p.value, p]));
    return Object.fromEntries(
      QUERY_FILTERS.map((filter) => {
        if (filter.options === "stops") return [filter.key, [...stops.values()]];
        if (filter.place) return [filter.key, places(options?.[filter.options])];
        const saved = (options?.[filter.options] ?? []).map((o) => o.value);
        return [filter.key, allChoices(questions, filter.fields ?? [], saved, (value) => writeValue(filter.kind, value))];
      }),
    );
  }, [options, questions]);

  const active = QUERY_FILTERS.filter((f) => params.get(f.key)).length;
  const groupBy = params.get("groupBy") ?? "";

  return (
    <div className="flex flex-col gap-3">
      <details className="rounded-xl border border-input bg-card px-4 py-3" open={active > 0}>
        <summary className="cursor-pointer text-sm font-semibold">
          More filters{active ? ` · ${active} in use` : ""}
        </summary>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          {QUERY_FILTERS.map((filter) => (
            <FilterSelect
              key={filter.key}
              label={filter.label}
              value={params.get(filter.key) ?? ""}
              options={choices[filter.key]}
              onChange={(value) => update({ [filter.key]: value })}
            />
          ))}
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
