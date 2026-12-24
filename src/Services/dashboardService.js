import { getData } from "./apiServices";
import axiosInstance from "@/lib/axiosInstance";

// Dashboard numbers (RFP 7). Admin and officer. Read-only; nothing is cached on the server, so each call is fresh.
// Every tab takes { from?, to? } (IST days, "YYYY-MM-DD"). Left out: the last 30 days ending today.

// -> { range, lastUpdated, kpis: { validSubmissions, newRequirements, currentRequirements, updatesAndCorrections,
//        withdrawals, issueReports, openIssues }, trend: [{ date, count }] (14 days), routes: { moreBuses, mostComplaints },
//      newRoute: { commuters, journeys, endsMissing, rows: [{ origin, originValue, destination, destinationValue, count }] (most first, at most 50) } }
export const getDashboardOverviewApi = (params) => getData("/dashboard/overview", params);

// Data-driven suggestions -> { range, minimum, suggestions: [{ type: "connectivity"|"frequency"|"schedule"|"route"|"demand", ...numbers }] }
export const getDashboardSuggestionsApi = (params) => getData("/dashboard/suggestions", params);

// -> { range, lastUpdated, total, morning, evening, travelDays, frequency }; each { answered, notGiven, rows: [{ value, count }] }
//    each list is [{ value (answer code, null = not answered), count, share }]; bands come in clock order
export const getDashboardTimePatternsApi = (params) => getData("/dashboard/time-patterns", params);

// -> { range, lastUpdated, changes: { newRequirements, updates, corrections, withdrawals },
//      versions: { current, superseded, corrected, withdrawn, total, kept } (all time),
//      reconciliation: { requirements, withCurrentVersion, withdrawn, inconsistent, balanced },
//      lists: { new, update, correction, withdrawal }: each [{ requirementId, version, at, reason|null, origin, destination, route: { route, from, to, circular }|null }] newest 50 }
export const getDashboardChangeHistoryApi = (params) => getData("/dashboard/change-history", params);

// View all of Change history, a page at a time: type all|new|update|correction|withdrawal, search
// -> { range, type, search, page, limit, total, rows: [{ type, requirementId, version, at, reason, origin, destination, route }], computedAt }
export const getDashboardChangesApi = (params) => getData("/dashboard/change-history/changes", params);
// Current and older versions, View all: every version ever saved (all time), one status or all, a page at a time
// -> { status, search, page, limit, total, rows: [{ requirementId, version, status, made, savedAt, withdrawnAt, reason, origin, destination, route }] }
export const getDashboardVersionsApi = (params) => getData("/dashboard/change-history/versions", params);

// -> { range, lastUpdated, totalRequirements,
//      ratings: [{ category, average|null, rated, notRated, distribution: [{ rating 1..5, count }] }] (four categories),
//      issues: { total, open, oldestOpen: { issueId, createdAt, hours } | null, byCategory: [{ value, count }], byStatus: [{ status, count }] (four),
//                handling: { handledCount, medianHours|null, slowest: [{ issueId, category, hours }] } } }
export const getDashboardRatingsIssuesApi = (params) => getData("/dashboard/ratings-issues", params);

// View all of Handling time, a page at a time: -> { range, page, limit, total, rows: [{ issueId, category, hours }], computedAt }
export const getDashboardHandledIssuesApi = (params) => getData("/dashboard/ratings-issues/handled", params);

// Also takes { limit? } (pairs to list, 1..50, default 20), { search? } (words in origin or destination),
// { onlyUnmapped? } (true: pairs with a place not in the master list) and { sort? } ("count" or "no_direct").
// -> { range, lastUpdated, total, distinctPairs, matchingPairs, mapping: { matched, unmatched, incomplete },
//      pairs: [{ origin, destination, originValue, destinationValue (stop ID, else typed text: what the Requirements filters take), count, share, mapped, noDirectCount, noDirectShare,
//                connectivity|morning|evening|frequency: [{ value, count, share }] (morning and evening in clock order),
//                peakMorningBand|null, peakEveningBand|null, commonFrequency|null }] }
export const getDashboardOriginDestinationApi = (params) => getData("/dashboard/origin-destination", params);

// -> { range, lastUpdated, total, currentMode, paymentPreference }, each { answered, notGiven, rows: [{ value, count }] } biggest first (as time patterns)
export const getDashboardModePaymentApi = (params) => getData("/dashboard/mode-payment", params);

// Also takes { limit? } (rows per list, 1..50, default 20).
// -> { range, lastUpdated, total, routeSummary, routes: [{ route, from, to, count, mapped, journeys }], distinctPlaces, places,
//      connectivity: { counts: [{ value, count, distinctJourneys, journeys }], notGiven }, reviewRoutes (the first 5): [{ route, commuters, ratings, lowRatings, issueReports, complaintReasons, askedFor, issuePlaces }],
//      reviewRoutesCount, reviewRoutesOutOf, reviewRule,
//      reasons: { issueCategories: [{ category, count, routeCount, where: { route, from, to, count, place: { name, value, count }|null }|null }] }, unlisted }
export const getDashboardRouteStopApi = (params) => getData("/dashboard/route-stop", params);

// View all of one reason: { from, to, category ("none" = not given), page?, limit? }
// -> { range, category, count, routeCount, page, limit, total, routes: [{ route|null, from, to, circular, count, places (top 10): [{ name|null, value|null, count }], placeCount, otherPlaces }] }
export const getDashboardReasonRoutesApi = (params) => getData("/dashboard/route-stop/reasons", params);

// View all of Routes to review: { from, to, page?, limit? } -> { range, page, limit, total, outOf, reviewRule, rows: [as reviewRoutes] }
export const getDashboardReviewRoutesApi = (params) => getData("/dashboard/route-stop/review", params);

// View all of "Not in DTC's list", a page at a time: category stop (places) or route (route numbers), waiting now
// -> { category, page, limit, total, waiting, rows: [{ name, waiting, asOrigin, asDestination, inIssues }] or [{ route, waiting }], computedAt }
export const getDashboardUnlistedApi = (params) => getData("/dashboard/route-stop/unlisted", params);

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
