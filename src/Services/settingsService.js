import { getData, patchData } from "./apiServices";

// Portal settings. Admin only ("settings:manage").

// -> { staleAfterDays, reportSchedule, sessionIdleMinutes, updatedAt }
export const getSettingsApi = () => getData("/settings");

// body: { staleAfterDays?, reportSchedule? } (send at least one)
export const updateSettingsApi = (body) => patchData("/settings", body);
