import { RatingLegend, StarRating, ratingTone } from "@/components/common/StarRating";
import { fieldLabel } from "./requirementFields";

const RATINGS = ["punctuality", "cleanliness", "crew", "safety"];
const TITLE = { punctuality: "Punctuality", cleanliness: "Cleanliness", crew: "Crew", safety: "Safety" };

// The four service ratings the commuter gave (RFP 4), 1 to 5, as stars. A question the commuter skipped shows
// grey "Not rated", never a zero. The colour is only a reading aid, not a finding about a route.
const RatingCards = ({ ratings, changedKeys }) => (
  <div>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <h4 className="text-sm font-semibold">Service ratings</h4>
      <RatingLegend />
    </div>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {RATINGS.map((name) => {
        const value = ratings?.[name] ?? null;
        const tone = ratingTone(value);
        const changed = changedKeys.has(`ratings.${name}`);
        return (
          <div
            key={name}
            title={fieldLabel(`ratings.${name}`)}
            className={`flex flex-col gap-1.5 rounded-lg border px-3 py-2 ${changed ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-slate-50/60"}`}
          >
            <span className="flex items-center justify-between gap-1 text-xs font-semibold text-muted-foreground">
              {TITLE[name]}
              {value === null ? (
                <span className="whitespace-nowrap font-medium">Not rated</span>
              ) : (
                <span className={`rounded-md px-1.5 py-0.5 tabular-nums ${tone.bg} ${tone.text}`}>{value}/5</span>
              )}
            </span>
            <span className="flex items-center justify-between gap-2">
              <StarRating value={value} size={16} />
              {changed && <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">Changed</span>}
            </span>
          </div>
        );
      })}
    </div>
  </div>
);

export default RatingCards;
