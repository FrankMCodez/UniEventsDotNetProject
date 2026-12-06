namespace UniEventsAPI.Models;

// E5 - one row per important action (table dbo.ActivityLogs).
public class ActivityLog
{
    public long Id { get; set; }
    public int? UserId { get; set; }
    public string Action { get; set; } = "";
    public string? EntityType { get; set; }
    public int? EntityId { get; set; }
    public string? Details { get; set; }
    public string? IpAddress { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

// The action names everyone uses, so the log and the reports stay consistent.
public static class ActivityActions
{
    public const string Registered = "Registered";
    public const string SignedIn = "SignedIn";
    public const string SignInFailed = "SignInFailed";
    public const string MfaEnabled = "MfaEnabled";
    public const string MfaDisabled = "MfaDisabled";
    public const string EventCreated = "EventCreated";
    public const string EventUpdated = "EventUpdated";
    public const string EventCancelled = "EventCancelled";
    public const string PosterUploaded = "PosterUploaded";
    public const string EventApproved = "EventApproved";
    public const string EventRejected = "EventRejected";
    public const string JoinedEvent = "JoinedEvent";
    public const string LeftEvent = "LeftEvent";
    public const string CheckedIn = "CheckedIn";
    public const string UserUpdated = "UserUpdated";
    public const string OrganizerRequested = "OrganizerRequested";
    public const string OrganizerApproved = "OrganizerApproved";   // Mohammed (B3)
    public const string OrganizerRejected = "OrganizerRejected";   // Mohammed (B3)
}