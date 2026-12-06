import ActionButton, { nextStudentAction } from "./ui/ActionButton";

// B2 (Mohammed) - the button a visitor without an account sees on an event card.
// Same labels as for a student who has not joined (Join, Request to join, Join waitlist).
// Clicking it asks the visitor to sign in; App then carries out the join.
export default function GuestEventAction({ event, onSignIn }) {
    const action =
        nextStudentAction({
            status: null,
            registrationMode: event.registrationMode,
            seatsRemaining: event.seatsRemaining,
            checkedIn: false,
        }) ?? "join";

    return (
        <ActionButton
            action={action}
            onClick={() => onSignIn(`Sign in with your AUCA student account to join "${event.title}".`, event)}
        />
    );
}