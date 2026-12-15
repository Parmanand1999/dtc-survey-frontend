import { getData } from "./apiServices";

// Dashboard numbers (RFP 7). Admin and officer. Read-only; nothing is cached on the server, so each call is fresh.
// Every tab takes { from?, to? } (IST days, "YYYY-MM-DD"). Left out: the last 30 days ending today.

// -> { range, lastUpdated, kpis: { validSubmissions, newRequirements, currentRequirements, updatesAndCorrections,
//        withdrawals, issueReports, openIssues }, trend: [{ date, count }] (14 days), suggestions: [...] }
export const getDashboardOverviewApi = (params) => getData("/dashboard/overview", params);

// -> { range, lastUpdated, total, morningBands, eveningBands, travelDays, frequency, purpose }
//    each list is [{ value (answer code, null = not answered), count, share }]; bands come in clock order
export const getDashboardTimePatternsApi = (params) => getData("/dashboard/time-patterns", params);

// -> { range, lastUpdated, total, currentMode, paymentPreference }, each list as above, biggest first
export const getDashboardModePaymentApi = (params) => getData("/dashboard/mode-payment", params);
