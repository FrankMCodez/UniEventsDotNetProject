import { useCallback, useEffect, useState } from "react";
import { getMyStatuses } from "../services/RegistrationService";

// C2 (Mihigo) - loads the signed-in student's status for each event so every card can display it.
// Returns { statusOf(eventId) -> { eventId, status, checkedIn } | null, reload() }.
// For organizers, admins, and visitors it returns null for every event.
export default function useMyStatuses(isStudent) {
  const [byEvent, setByEvent] = useState({});

  const reload = useCallback(async () => {
    if (!isStudent) {
      setByEvent({});
      return;
    }
    try {
      const list = await getMyStatuses();
      setByEvent(Object.fromEntries((list ?? []).map((r) => [r.eventId, r])));
    } catch {
      // Cards remain usable even if statuses fail to load.
    }
  }, [isStudent]);

  useEffect(() => {
    reload();
  }, [reload]);

  const statusOf = useCallback((eventId) => byEvent[eventId] ?? null, [byEvent]);
  return { statusOf, reload };
}
