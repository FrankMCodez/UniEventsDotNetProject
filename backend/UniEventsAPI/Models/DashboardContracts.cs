namespace UniEventsAPI.Models;

// D1-D3 - what each dashboard endpoint returns.

public sealed record CountByName(string Name, int Count);
public sealed record DailyCount(DateOnly Day, int Count);

// GET /api/dashboard/student
public sealed record StudentDashboard(
    int Confirmed, int Pending, int Waitlisted, int Attended,
    EventDetails? NextEvent, List<EventDetails> Upcoming);

// GET /api/dashboard/organizer
public sealed record OrganizerEventSummary(
    int EventId, string Title, DateOnly EventDate, string Status, int Capacity,
    int Confirmed, int Pending, int Waitlisted, int CheckedIn);

public sealed record OrganizerDashboard(
    int TotalEvents, List<CountByName> EventsByStatus, int UpcomingApproved,
    int TotalConfirmed, int PendingRequests, int TotalCheckedIn, decimal AttendanceRatePercent,
    List<OrganizerEventSummary> Events);

// GET /api/dashboard/admin
public sealed record ActivityItem(
    long Id, DateTimeOffset CreatedAt, string Action, string? UserName, string? EntityType, int? EntityId, string? Details);

public sealed record AdminDashboard(
    int TotalUsers, List<CountByName> UsersByRole, int InactiveUsers,
    List<CountByName> EventsByStatus, int PendingApprovals,
    List<DailyCount> RegistrationsLast7Days, List<ActivityItem> RecentActivity);