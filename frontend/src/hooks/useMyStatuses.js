import { useCallback, useEffect, useState } from "react";
import { getMyStatuses } from "../services/RegistrationService";

// C2 (Mihigo) - loads the signed-in student's status for each event so every card can display it.
// Returns { statusOf(eventId) -> { eventId, status, checkedIn } | null, reload(), error }.
// For organizers, admins, and visitors it returns null for every event.
export default function useMyStatuses(isStudent) {
  const [byEvent, setByEvent] = useState({});
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (!isStudent) {
      setByEvent({});
      setError(null);
      return;
    }
    try {
      const list = await getMyStatuses();
      setByEvent(Object.fromEntries((list ?? []).map((r) => [r.eventId, r])));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your event statuses.");
    }
  }, [isStudent]);

  useEffect(() => {
    reload();
  }, [reload]);

  const statusOf = useCallback((eventId) => byEvent[eventId] ?? null, [byEvent]);
  return { statusOf, reload, error };
}
