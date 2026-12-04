using UniEventsAPI.Models;

namespace UniEventsAPI.Services;

// C1/C2 - the joining rules in one place. Pure logic with no database dependency so every rule has a unit test.
public static class RegistrationRules
{
    // Which status a new join request gets.
    public static string DecideJoinStatus(string mode, int seatsTaken, int capacity)
    {
        if (seatsTaken >= capacity)
            return RegistrationStatus.Waitlisted;
        return mode == RegistrationModes.Approval ? RegistrationStatus.Pending : RegistrationStatus.Confirmed;
    }

    // When a seat frees up, the student who waited longest gets this status.
    public static string PromotedStatus(string mode)
        => mode == RegistrationModes.Approval ? RegistrationStatus.Pending : RegistrationStatus.Confirmed;

    // Confirmed and Pending registrations each hold one seat.
    public static bool HoldsSeat(string status)
        => status is RegistrationStatus.Confirmed or RegistrationStatus.Pending;

    // Still taking part in the event (has a seat or is waiting for one).
    public static bool IsActive(string status)
        => HoldsSeat(status) || status == RegistrationStatus.Waitlisted;

    public static bool CanLeave(string status, bool checkedIn) => IsActive(status) && !checkedIn;

    // The organizer can approve or reject only requests that are waiting for a decision.
    public static bool CanDecide(string status) => status == RegistrationStatus.Pending;

    public static string DecideOutcome(bool approve)
        => approve ? RegistrationStatus.Confirmed : RegistrationStatus.Rejected;

    // Pending requests appear before Waitlisted entries.
    public static int RequestSortKey(string status)
        => status == RegistrationStatus.Pending ? 0 : 1;

    // Only Confirmed registrations on Approved events can be checked in.
    public static bool CanCheckIn(string eventStatus, string? registrationStatus)
        => eventStatus == "Approved" && registrationStatus == RegistrationStatus.Confirmed;

    // The message shown to the student after pressing Join.
    public static string JoinMessage(string status) => status switch
    {
        RegistrationStatus.Confirmed => "You're in! Your seat is confirmed.",
        RegistrationStatus.Pending => "Request sent. The organizer will confirm your seat.",
        RegistrationStatus.Waitlisted => "The event is full, so you're on the waitlist. You'll move up automatically if a seat frees.",
        _ => "Your registration was updated."
    };
}
