import { useState } from "react";
import { joinEvent, leaveEvent } from "../services/EventService";
import StatusBadge from "../ui/StatusBadge";

export default function StudentEventAction({ event, registration, onDone }) {
  const [busy, setBusy] = useState(false);
  const isRegistered = registration === "Registered";

  async function handleAction() {
    setBusy(true);
    try {
      if (isRegistered) {
        await leaveEvent(event.id);
        onDone({ type: "ok", text: `You left "${event.title}".` });
      } else {
        await joinEvent(event.id);
        onDone({ type: "ok", text: `You're registered for "${event.title}".` });
      }
    } catch (err) {
      onDone({
        type: "error",
        text: err instanceof Error ? err.message : "The event action failed.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <StatusBadge status={isRegistered ? "Registered" : "Not registered"} kind="registration" />
      <button className={isRegistered ? "danger" : ""} disabled={busy} onClick={handleAction}>
        {busy ? "Please wait…" : isRegistered ? "Leave" : "Join"}
      </button>
    </>
  );
}
