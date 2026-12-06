import { useEffect, useState } from "react";
import { getMe, requestOrganizer } from "../services/AccountService";
import Field from "./ui/Field";
import Notice from "./Notice";

// B3 (Mohammed) - a student asks to become an organizer. Roles are given by an admin, never chosen.
export default function BecomeOrganizer() {
    const [me, setMe] = useState(null);
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        getMe().then(setMe).catch((err) => setMessage({ type: "error", text: err.message }));
    }, []);

    async function submit(e) {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
            setMe(await requestOrganizer(reason));
            setReason("");
            setMessage({ type: "ok", text: "Request sent. An admin will review it." });
        } catch (err) {
            setMessage({ type: "error", text: err.message });
        } finally {
            setBusy(false);
        }
    }

    const status = me?.organizerRequestStatus;
    const canAsk = status === "None" || status === "Rejected" || status === "Approved";

    return (
        <div className="panel narrow">
            <h2>Become an organizer</h2>
            <p className="muted">
                Organizers create events for their club or department. An admin checks every request.
            </p>
            <Notice message={message} />
            {status === "Pending" && (
                <p className="notice ok">
                    Your request from {new Date(me.organizerRequestedAt).toLocaleDateString()} is waiting for an admin.
                </p>
            )}
            {status === "Rejected" && <p className="notice error">Your last request was not accepted. You can ask again.</p>}
            {canAsk && (
                <form onSubmit={submit}>
                    <Field label="Which club or department do you organize for?" hint="10 to 500 characters." required>
                        <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} minLength={10} maxLength={500} />
                    </Field>
                    <button type="submit" disabled={busy || reason.trim().length < 10}>
                        {busy ? "Sending…" : "Send request"}
                    </button>
                </form>
            )}
        </div>
    );
}