import { useEffect, useState } from "react";
import { getOrganizerRequests, approveOrganizer, rejectOrganizer } from "../services/AccountService";
import ActionButton from "./ui/ActionButton";
import Notice from "./Notice";

// B3 (Mohammed) - Admin tab: students who asked to become organizers.
export default function OrganizerRequestsPanel() {
    const [items, setItems] = useState(null);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        load();
    }, []);

    async function load() {
        try {
            setItems(await getOrganizerRequests());
        } catch (err) {
            setMessage({ type: "error", text: err.message });
        }
    }

    async function decide(item, approve) {
        try {
            await (approve ? approveOrganizer(item.userId) : rejectOrganizer(item.userId));
            setMessage({
                type: "ok",
                text: approve ? `${item.fullName} is now an organizer.` : `${item.fullName}'s request was rejected.`,
            });
            await load();
        } catch (err) {
            setMessage({ type: "error", text: err.message });
        }
    }

    return (
        <div>
            <Notice message={message} />
            {items && items.length === 0 && <p className="muted">No one is waiting.</p>}
            {items && items.length > 0 && (
                <div className="attendees">
                    <table>
                        <caption className="sr-only">Organizer requests</caption>
                        <thead>
                            <tr>
                                <th scope="col">Student</th>
                                <th scope="col">Reason</th>
                                <th scope="col">Asked on</th>
                                <th scope="col">Decision</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.userId}>
                                    <td>{item.fullName}<br /><span className="muted">{item.email}</span></td>
                                    <td>{item.reason}</td>
                                    <td>{item.requestedAt ? new Date(item.requestedAt).toLocaleDateString() : ""}</td>
                                    <td className="actions">
                                        <ActionButton
                                            onClick={() => decide(item, true)}
                                            workingLabel="Approving..."
                                            aria-label={`Approve ${item.fullName}`}
                                        >
                                            Approve
                                        </ActionButton>
                                        <ActionButton
                                            variant="danger"
                                            onClick={() => decide(item, false)}
                                            workingLabel="Rejecting..."
                                            aria-label={`Reject ${item.fullName}`}
                                        >
                                            Reject
                                        </ActionButton>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}