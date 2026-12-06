import { useCallback, useEffect, useRef, useState } from "react";

const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"];

// E3 (Mohammed) - signs out after a period without activity.
// After warnAfterMs a warning is shown; after signOutAfterMs onTimeout() is called.
// Returns { warning, secondsLeft, stayActive }.
export default function useIdleTimeout({
    enabled,
    warnAfterMs = 13 * 60 * 1000,
    signOutAfterMs = 15 * 60 * 1000,
    onTimeout,
}) {
    const [warning, setWarning] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(0);
    const lastActivity = useRef(Date.now());
    const warningRef = useRef(false);
    const timeoutRef = useRef(onTimeout);

    useEffect(() => {
        timeoutRef.current = onTimeout;
    });

    const stayActive = useCallback(() => {
        lastActivity.current = Date.now();
        warningRef.current = false;
        setWarning(false);
    }, []);

    useEffect(() => {
        if (!enabled) {
            warningRef.current = false;
            setWarning(false);
            return undefined;
        }
        lastActivity.current = Date.now();

        // While the warning is showing, only the "Stay signed in" button counts as activity.
        const onActivity = () => {
            if (!warningRef.current) lastActivity.current = Date.now();
        };
        ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));

        const timer = setInterval(() => {
            const idle = Date.now() - lastActivity.current;
            if (idle >= signOutAfterMs) {
                warningRef.current = false;
                setWarning(false);
                lastActivity.current = Date.now(); // fire only once
                timeoutRef.current?.();
            } else if (idle >= warnAfterMs) {
                warningRef.current = true;
                setWarning(true);
                setSecondsLeft(Math.ceil((signOutAfterMs - idle) / 1000));
            }
        }, 1000);

        return () => {
            clearInterval(timer);
            ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, onActivity));
        };
    }, [enabled, warnAfterMs, signOutAfterMs]);

    return { warning, secondsLeft, stayActive };
}