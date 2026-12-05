namespace UniEventsAPI.Models;

// C2 - every status a registration can have. Use these names instead of typing raw strings.
public static class RegistrationStatus
{
    public const string Confirmed = "Confirmed";   // has a seat
    public const string Pending = "Pending";       // asked to join an Approval event; holds a seat until decided
    public const string Waitlisted = "Waitlisted"; // the event was full; moves up when a seat frees
    public const string Cancelled = "Cancelled";   // the student left
    public const string Rejected = "Rejected";     // the organizer declined the request
}

// C1 - how students join an event.
public static class RegistrationModes
{
    public const string Open = "Open";         // first come, first served
    public const string Approval = "Approval"; // the organizer approves each request
}
