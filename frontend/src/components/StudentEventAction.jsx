import { joinEvent, leaveEvent } from "../services/EventService";
import StatusBadge from "./ui/StatusBadge";
import ActionButton, { nextStudentAction } from "./ui/ActionButton";

// C2-C4 (Mihigo) - shows a student's registration status badge and at most one next action on an event card.
// registration: { status, checkedIn } or null when the student has not registered.
export default function StudentEventAction({ event, registration, onDone }) {
  const status = registration?.status ?? null;
  const checkedIn = Boolean(registration?.checkedIn);
  const action = nextStudentAction({
    status,
    registrationMode: event.registrationMode,
    seatsRemaining: event.seatsRemaining,
    checkedIn,
  });

  async function run() {
    try {
      if (["join", "request", "join-waitlist"].includes(action)) {
        const result = await joinEvent(event.id);
        onDone?.({ type: "ok", text: result?.message ?? "Done." });
      } else {
        await leaveEvent(event.id);
        const text =
          action === "leave"
            ? "You left the event."
            : action === "cancel-request"
              ? "Your request was cancelled."
              : "You left the waitlist.";
        onDone?.({ type: "ok", text });
      }
    } catch (err) {
      onDone?.({ type: "error", text: err.message });
    }
  }

  return (
    <div className="student-action">
      {checkedIn ? <StatusBadge status="Attended" /> : status && <StatusBadge status={status} />}
      {action && <ActionButton action={action} onClick={run} />}
    </div>
  );
}
