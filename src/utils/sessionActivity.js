// When was the officer last active, and when was the session last refreshed?
// Kept in localStorage so all tabs of the portal share one idle clock.

const ACTIVITY_KEY = "session-last-activity";
const REFRESH_KEY = "session-last-refresh";
const IDLE_FLAG = "signed-out-idle"; // tells the login page why the officer is there

const read = (key) => Number(localStorage.getItem(key)) || null;

export const getLastActivity = () => read(ACTIVITY_KEY);
export const getLastRefresh = () => read(REFRESH_KEY);
export const markActivity = () => localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
export const markRefreshed = () => localStorage.setItem(REFRESH_KEY, String(Date.now()));

// A fresh login starts both clocks.
export const startSessionClock = () => {
  markActivity();
  markRefreshed();
  sessionStorage.removeItem(IDLE_FLAG);
};

export const setSignedOutIdle = () => sessionStorage.setItem(IDLE_FLAG, "1");
export const wasSignedOutIdle = () => sessionStorage.getItem(IDLE_FLAG) === "1";
export const clearSignedOutIdle = () => sessionStorage.removeItem(IDLE_FLAG);
