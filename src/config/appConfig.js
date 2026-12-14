// Developer switches for UI work. Change them only on your machine.
// They work ONLY in development (npm run dev): a production build ignores them, so they can never ship turned on.
const DEV_BYPASS_AUTH = false; // true = open protected pages without logging in
const DEV_DISABLE_RBAC = false; // true = skip role checks on routes

const isDev = import.meta.env.DEV;

export const APP_CONFIG = {
    // App branding lives here only, so screens never hard-code the project name.
    appName: "DTC Citizen Connect",
    appShortName: "DTC",

    // Sign out after this long without activity. Keep equal to SESSION_IDLE_MINUTES in the backend.
    idleMinutes: 180,
    idleWarningSeconds: 60,

    bypassAuth: isDev && DEV_BYPASS_AUTH,
    enableRBAC: !(isDev && DEV_DISABLE_RBAC),
};
