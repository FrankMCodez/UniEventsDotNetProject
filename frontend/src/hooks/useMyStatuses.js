import { useCallback, useEffect, useState } from "react";
import { getMyEvents } from "../services/EventService";

export default function useMyStatuses(enabled) {
  const [statuses, setStatuses] = useState(new Map());
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (!enabled) {
      setStatuses(new Map());
      setError(null);
      return;
    }

    try {
      const events = await getMyEvents();
      setStatuses(new Map(events.map((event) => [event.id, "Registered"])));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your event statuses.");
    }
  }, [enabled]);

  useEffect(() => {
    reload();
  }, [reload]);

  const statusOf = useCallback((eventId) => statuses.get(eventId) ?? null, [statuses]);

  return { statusOf, reload, error };
}
