import Dialog from "./ui/Dialog";

// E3 (Mohammed) - "You will be signed out soon" with a live countdown.
// "Stay signed in" comes first, so it is the button that gets keyboard focus.
export default function IdleWarning({ open, secondsLeft, onStay, onSignOut }) {
    const minutes = Math.floor(secondsLeft / 60);
    const seconds = String(secondsLeft % 60).padStart(2, "0");
    return (
        <Dialog
            open={open}
            title="Are you still there?"
            onClose={onStay}
            actions={
                <>
                    <button type="button" onClick={onStay}>Stay signed in</button>
                    <button type="button" className="secondary" onClick={onSignOut}>Sign out now</button>
                </>
            }
        >
            <p>
                For your security you will be signed out in <strong aria-live="polite">{minutes}:{seconds}</strong>.
            </p>
        </Dialog>
    );
}