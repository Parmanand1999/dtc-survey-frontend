import { getData, patchData, postData } from "./apiServices";

// Portal settings. Admin only ("settings:manage").

// -> { staleAfterDays, reports, retention: { surveyDays, logDays }, sessionIdleMinutes, updatedAt }
export const getSettingsApi = () => getData("/settings");

// body: { staleAfterDays?, reports?, retention? } (send at least one)
export const updateSettingsApi = (body) => patchData("/settings", body);

// ---------- Retention and deletion (RFP 8.6, 8.8). History: add and read only. ----------

// { page, limit } -> { current (version in use, or null), notices }, meta: { page, limit, total }
export const listPrivacyNoticesApi = (params) => getData("/settings/privacy-notices", params);

// { version, text } -> { notice }. Approver and date come from the signed-in admin.
export const addPrivacyNoticeApi = (data) => postData("/settings/privacy-notices", data);

// { page, limit } -> { runs }, meta: { page, limit, total }
export const listDeletionRunsApi = (params) => getData("/settings/deletion-runs", params);

// { ranAt (ISO with zone), scope, recordCount, certificateNo? } -> { run }. Records only, deletes nothing.
export const recordDeletionRunApi = (data) => postData("/settings/deletion-runs", data);
