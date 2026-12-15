import { Link } from "react-router-dom";

// Query analysis (RFP 7): officers filter by origin, destination, route, stop, time band, frequency, mode, issue and preference.
// That screen already exists on Requirements (with its summary and export), so this tab points to it instead of making a second copy.
const QueryAnalysisTab = () => (
  <section className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5">
    <h2 className="text-base font-semibold">Query analysis</h2>
    <p className="max-w-3xl text-sm">
      Ask your own question of the data: filter requirements or issue reports by origin, destination, route, stop, travel time, frequency, mode of travel, issue
      category or payment preference, then see the matching records and a summary. Results are counts of what commuters said, nothing is added or guessed.
    </p>
    <p className="max-w-3xl text-sm text-muted-foreground">
      It lives on the Requirements screen, with its filters, summary and CSV export (mobile numbers always masked; every query and export is logged).
    </p>
    <Link to="/requirements" className="inline-flex h-9 w-fit items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
      Open Query analysis
    </Link>
  </section>
);

export default QueryAnalysisTab;
