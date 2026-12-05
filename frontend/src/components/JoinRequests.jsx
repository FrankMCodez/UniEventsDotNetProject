import { useEffect, useState } from "react";
import { getJoinRequests, approveRequest, rejectRequest } from "../services/RegistrationService";
import StatusBadge from "./ui/StatusBadge";
import ActionButton from "./ui/ActionButton";
import Notice from "./Notice";

// C1 (Mihigo) - organizer list of Pending (first) and Waitlisted students for an event.
export default function JoinRequests({ eventId, onChanged }) {
  const [requests, setRequests] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  async function load() {
    try {
      setRequests(await getJoinRequests(eventId));
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function decide(request, approve) {
    try {
      await (approve ? approveRequest(eventId, request.userId) : rejectRequest(eventId, request.userId));
      setMessage({
        type: "ok",
        text: `${request.fullName}: ${approve ? "seat confirmed" : "request declined"}.`,
      });
      await load();
      onChanged?.();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  if (!requests) return <Notice message={message} />;
  const pending = requests.filter((r) => r.status === "Pending").length;

  return (
    <section className="attendees" aria-label="Join requests">
      <Notice message={message} />
      <strong>
        {pending} waiting for your decision · {requests.length - pending} on the waitlist
      </strong>
      {requests.length === 0 ? (
        <p className="muted">No one is waiting.</p>
      ) : (
        <table>
          <caption className="sr-only">Join requests</caption>
          <thead>
            <tr>
              <th scope="col">Student</th>
              <th scope="col">Status</th>
              <th scope="col">Asked on</th>
              <th scope="col">Decision</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.userId}>
                <td>
                  {r.fullName}
                  <br />
                  <span className="muted">{r.email}</span>
                </td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td>{new Date(r.registeredAt).toLocaleString()}</td>
                <td className="actions">
                  {r.status === "Pending" ? (
                    <>
                      <ActionButton action="approve" onClick={() => decide(r, true)} />
                      <ActionButton action="reject" onClick={() => decide(r, false)} />
                    </>
                  ) : (
                    <span className="muted">Moves up automatically</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
