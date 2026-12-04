import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { APP_CONFIG } from "@/config/appConfig";
import { keepSessionAlive } from "@/lib/axiosInstance";
import { logoutUser } from "@/features/AuthService/LogoutUser";
import {
  getLastActivity,
  getLastRefresh,
  markActivity,
  setSignedOutIdle,
} from "@/utils/sessionActivity";

const IDLE_MS = APP_CONFIG.idleMinutes * 60 * 1000;
const WARNING_MS = APP_CONFIG.idleWarningSeconds * 1000;
const REFRESH_EVERY_MS = 5 * 60 * 1000; // must stay within the backend's grace time
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];

// Signs the officer out after a time without activity, with a warning shortly before.
// The backend enforces the same limit, so this cannot be skipped by closing the browser.
const IdleTimeout = () => {
  const [secondsLeft, setSecondsLeft] = useState(null); // null = no warning on screen
  const warning = useRef(false); // while the warning is open, only the button counts as "still here"
  const signingOut = useRef(false);

  const signOutIdle = useCallback(() => {
    if (signingOut.current) return;
    signingOut.current = true;
    setSignedOutIdle();
    logoutUser();
  }, []);

  const check = useCallback(() => {
    const now = Date.now();
    const lastActivity = getLastActivity();
    const idle = now - lastActivity;

    if (idle >= IDLE_MS) {
      signOutIdle();
      return;
    }

    warning.current = idle >= IDLE_MS - WARNING_MS;
    setSecondsLeft(warning.current ? Math.ceil((IDLE_MS - idle) / 1000) : null);

    // Active since the last refresh, and that was a while ago: tell the server we are still here.
    const lastRefresh = getLastRefresh() ?? 0;
    if (lastActivity > lastRefresh && now - lastRefresh >= REFRESH_EVERY_MS) {
      keepSessionAlive();
    }
  }, [signOutIdle]);

  useEffect(() => {
    // A session from before this feature has no clock yet: start it now.
    if (!getLastActivity()) markActivity();

    let lastWrite = 0;
    const onActivity = () => {
      if (warning.current) return;
      const now = Date.now();
      if (now - lastWrite < 5000) return; // no need to write on every mouse move
      // Coming back after the limit (sleeping laptop) must not count as activity.
      if (now - getLastActivity() >= IDLE_MS) return;
      lastWrite = now;
      markActivity();
    };

    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
    const first = setTimeout(check, 0); // check at once: the browser may have been closed for hours
    const timer = setInterval(check, 1000);

    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, onActivity));
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [check]);

  const staySignedIn = () => {
    markActivity();
    warning.current = false;
    setSecondsLeft(null);
    keepSessionAlive();
  };

  if (secondsLeft === null) return null;

  const time = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <Dialog open onOpenChange={(open) => !open && staySignedIn()}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>You will be signed out in {time}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          No activity for {APP_CONFIG.idleMinutes - Math.ceil(WARNING_MS / 60000)} minutes.
        </p>
        <div className="flex gap-2">
          <CustomButton onClick={staySignedIn}>Stay signed in</CustomButton>
          <CustomButton variant="outline" onClick={logoutUser}>
            Sign out
          </CustomButton>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default IdleTimeout;
