import { Star } from "lucide-react";

// Ratings are 1 to 5 (RFP 4). The colour only helps the eye: 4 and above, 3 to 3.9, below 3. It is not a finding about a route.
export const ratingTone = (value) => {
  if (value === null || value === undefined) return { text: "text-muted-foreground", bg: "bg-muted", bar: "bg-muted-foreground/40" };
  if (value >= 4) return { text: "text-emerald-700", bg: "bg-emerald-50", bar: "bg-emerald-500" };
  if (value >= 3) return { text: "text-amber-700", bg: "bg-amber-50", bar: "bg-amber-400" };
  return { text: "text-red-700", bg: "bg-red-50", bar: "bg-red-500" };
};

// Five stars, filled as far as the average goes (3.6 fills three and a bit over half of the fourth).
export const StarRating = ({ value, size = 16, className = "" }) => {
  const filled = value === null || value === undefined ? 0 : Math.max(0, Math.min(5, value));
  return (
    <span role="img" aria-label={value === null || value === undefined ? "Not rated" : `${value} of 5 stars`} className={`inline-flex gap-0.5 ${className}`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const part = Math.max(0, Math.min(1, filled - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-muted-foreground/25" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} />
            {part > 0 && (
              <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${part * 100}%` }}>
                <Star className="text-amber-400" style={{ width: size, height: size }} fill="currentColor" strokeWidth={0} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
};

// A small coloured chip for a table cell: ★ 3.8. "—" when nobody rated.
export const RatingChip = ({ value, title }) => {
  if (value === null || value === undefined) return <span className="text-muted-foreground" title={title}>—</span>;
  const tone = ratingTone(value);
  return (
    <span title={title} className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${tone.bg} ${tone.text}`}>
      <Star className="h-3 w-3 text-amber-400" fill="currentColor" strokeWidth={0} aria-hidden="true" />
      {value}
    </span>
  );
};

// One line that explains the colours, shown once under a block of ratings
export const RatingLegend = () => (
  <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> 4 and above</span>
    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> 3 to 3.9</span>
    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" /> below 3</span>
  </span>
);
