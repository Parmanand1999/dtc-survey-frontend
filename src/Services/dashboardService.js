import { getData } from "./apiServices";
import axiosInstance from "@/lib/axiosInstance";

// Dashboard numbers (RFP 7). Admin and officer. Read-only; nothing is cached on the server, so each call is fresh.
// Every tab takes { from?, to? } (IST days, "YYYY-MM-DD"). Left out: the last 30 days ending today.

// -> { range, lastUpdated, kpis: { validSubmissions, newRequirements, currentRequirements, updatesAndCorrections,
//        withdrawals, issueReports, openIssues }, trend: [{ date, count }] (14 days) }
export const getDashboardOverviewApi = (params) => getData("/dashboard/overview", params);

// Data-driven suggestions -> { range, minimum, suggestions: [{ type: "connectivity"|"frequency"|"schedule"|"route"|"demand", ...numbers }] }
export const getDashboardSuggestionsApi = (params) => getData("/dashboard/suggestions", params);

// -> { range, lastUpdated, total, morning, evening, travelDays, frequency }; each { answered, notGiven, rows: [{ value, count, topJourney, topRoute }] }
//    each list is [{ value (answer code, null = not answered), count, share }]; bands come in clock order
export const getDashboardTimePatternsApi = (params) => getData("/dashboard/time-patterns", params);

// -> { range, lastUpdated, changes: { newRequirements, updates, corrections, withdrawals },
//      versions: { current, superseded, corrected, withdrawn, total, kept } (all time),
//      reconciliation: { requirements, withCurrentVersion, withdrawn, inconsistent, balanced },
//      lists: { new, update, correction, withdrawal }: each [{ requirementId, version, at, reason|null, origin, destination, route: { route, from, to, circular }|null }] newest 50 }
export const getDashboardChangeHistoryApi = (params) => getData("/dashboard/change-history", params);

// -> { range, lastUpdated, totalRequirements,
//      ratings: [{ category, average|null, rated, notRated, distribution: [{ rating 1..5, count }], lowestRoutes: [{ route, from, to, circular, average, rated, answers }] (up to 5, lowest first) }] (four categories),
//      issues: { total, open, oldestOpen: { issueId, createdAt, hours } | null, byCategory: [{ value, count, topRoute, topPlace }], byStatus: [{ status, count, topRoute, topPlace }] (four),
//                handling: { handledCount, medianHours|null, averageHours|null, slowest: [{ issueId, category, hours, place, route }] } } }
export const getDashboardRatingsIssuesApi = (params) => getData("/dashboard/ratings-issues", params);

// -> { range, category, total, page, limit, items: [{ requirementId, rating, at, origin, destination, route: { number, from, to, circular } | null }] }
// The answers behind one service rating (lowest first). Takes { category, from?, to?, page?, limit? (up to 50) }.
export const getDashboardRatingAnswersApi = (params) => getData("/dashboard/ratings-answers", params);

// Also takes { limit? } (pairs to list, 1..50, default 20), { search? } (words in origin or destination),
// { onlyUnmapped? } (true: pairs with a place not in the master list) and { sort? } ("count" or "no_direct").
// -> { range, lastUpdated, total, distinctPairs, matchingPairs, mapping: { matched, unmatched, incomplete },
//      pairs: [{ origin, destination, originValue, destinationValue (stop ID, else typed text: what the Requirements filters take), count, share, mapped, noDirectCount, noDirectShare,
//                connectivity|morning|evening|frequency: [{ value, count, share }] (morning and evening in clock order),
//                peakMorningBand|null, peakEveningBand|null, commonFrequency|null }] }
export const getDashboardOriginDestinationApi = (params) => getData("/dashboard/origin-destination", params);

// -> { range, lastUpdated, total, currentMode, paymentPreference }, each { answered, notGiven, rows: [{ value, count, topJourney|null, topRoute|null }] } biggest first (as time patterns)
export const getDashboardModePaymentApi = (params) => getData("/dashboard/mode-payment", params);

// Also takes { limit? } (rows per list, 1..50, default 20).
// -> { range, lastUpdated, total, routeSummary: { withRoute, routeNotKnown, distinctRoutes },
//      routes: [{ route, count, ratings: { punctuality|cleanliness|crew|safety: { average|null, rated } }, issueReports, lateBusReports, mapped }],
//      distinctPlaces, places: [{ name, type|null, asOrigin, asDestination, total, mapped }] }
export const getDashboardRouteStopApi = (params) => getData("/dashboard/route-stop", params);

// -> { range, lastUpdated, masterData: { version|null, stops, localities, routes: { active, inactive }, lastChangedAt|null, daysOld|null, staleAfterDays, stale },
//      unknown: { stops, localities, routes: { waiting, mapped, cannotMap, top: [{ name, waiting }] } }, imports: null } (all now, not the range)
export const getDashboardDataQualityApi = (params) => getData("/dashboard/data-quality", params);

// Reports take { period: "daily" | "weekly" | "monthly", date? } (any IST day inside the period; left out: today).
// -> { period, range, complete, generatedAt, lastUpdated, kpis, topPairs, topRoutes, topPlaces, ratings, issues, dataQuality }
export const getDashboardReportApi = (params) => getData("/dashboard/reports", params);

// The CSV of the same report, as a Blob. Needs export:create. The server writes the download to the audit log first.
// format: "xlsx" | "csv" | "pdf"
export const downloadDashboardReportApi = (params, format) => axiosInstance.get("/dashboard/reports/download", { params: { ...params, format }, responseType: "blob" });

// The latest 20 downloads and exports -> [{ at, userName, action, actionLabel, detail }]. An admin sees everyone's, an officer their own.
export const getDashboardDownloadLogApi = () => getData("/dashboard/reports/downloads");
