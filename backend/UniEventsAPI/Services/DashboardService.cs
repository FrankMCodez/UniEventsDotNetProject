using Microsoft.EntityFrameworkCore;
using UniEventsAPI.Data;
using UniEventsAPI.Models;

namespace UniEventsAPI.Services;

// D1-D3 - numbers for the student, organizer and admin dashboards.
// Each dashboard is a handful of small COUNT/GROUP BY queries (fast with the indexes in 004).
public class DashboardService
{
    // Registration statuses (same words as Mihigo's RegistrationStatus, C2).
    private const string Confirmed = "Confirmed";
    private const string Pending = "Pending";
    private const string Waitlisted = "Waitlisted";
    private static readonly TimeSpan Kigali = TimeSpan.FromHours(2);

    private readonly ApiContext _context;

    public DashboardService(ApiContext context)
    {
        _context = context;
    }

    private static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow.Add(Kigali));

    // D1 - student
    public async Task<StudentDashboard> ForStudent(int userId, CancellationToken ct)
    {
        var counts = await _context.Registrations.Where(registration => registration.UserId == userId)
            .GroupBy(registration => registration.Status)
            .Select(group => new { Status = group.Key, Count = group.Count() })
            .ToListAsync(ct);
        int CountOf(string status) => counts.FirstOrDefault(row => row.Status == status)?.Count ?? 0;

        int attended = await _context.Registrations.CountAsync(registration =>
            registration.UserId == userId && registration.CheckInTime != null, ct);

        var today = Today;
        var upcomingEvents = _context.Events.Where(item => item.Status == "Approved" && item.EventDate >= today &&
            item.Registrations.Any(registration => registration.UserId == userId &&
                (registration.Status == Confirmed || registration.Status == Pending || registration.Status == Waitlisted)));
        var upcoming = (await EventService.EventRows(upcomingEvents).Take(5).ToListAsync(ct))
            .Select(row => row.Event).ToList();

        return new StudentDashboard(CountOf(Confirmed), CountOf(Pending), CountOf(Waitlisted), attended,
            upcoming.FirstOrDefault(), upcoming);
    }

    // D2 - organizer
    public async Task<OrganizerDashboard> ForOrganizer(int organizerId, CancellationToken ct)
    {
        var events = await _context.Events.Where(item => item.OrganizerId == organizerId)
            .OrderBy(item => item.EventDate).ThenBy(item => item.StartTime)
            .Select(item => new OrganizerEventSummary(item.Id, item.Title, item.EventDate, item.Status, item.Capacity,
                item.Registrations.Count(registration => registration.Status == Confirmed),
                item.Registrations.Count(registration => registration.Status == Pending),
                item.Registrations.Count(registration => registration.Status == Waitlisted),
                item.Registrations.Count(registration => registration.Status == Confirmed && registration.CheckInTime != null)))
            .ToListAsync(ct);

        var today = Today;
        var byStatus = events.GroupBy(item => item.Status)
            .Select(group => new CountByName(group.Key, group.Count())).OrderBy(row => row.Name).ToList();

        // Attendance rate only counts events that have already happened.
        var past = events.Where(item => item.EventDate <= today && item.Status == "Approved").ToList();
        int pastConfirmed = past.Sum(item => item.Confirmed);
        int pastCheckedIn = past.Sum(item => item.CheckedIn);
        decimal rate = pastConfirmed == 0 ? 0 : Math.Round(100m * pastCheckedIn / pastConfirmed, 1);

        return new OrganizerDashboard(
            TotalEvents: events.Count,
            EventsByStatus: byStatus,
            UpcomingApproved: events.Count(item => item.Status == "Approved" && item.EventDate >= today),
            TotalConfirmed: events.Sum(item => item.Confirmed),
            PendingRequests: events.Sum(item => item.Pending),
            TotalCheckedIn: events.Sum(item => item.CheckedIn),
            AttendanceRatePercent: rate,
            Events: events);
    }

    // D3 - admin
    public async Task<AdminDashboard> ForAdmin(CancellationToken ct)
    {
        var usersByRole = await _context.Users.GroupBy(user => user.Role)
            .Select(group => new CountByName(group.Key, group.Count())).ToListAsync(ct);
        int inactive = await _context.Users.CountAsync(user => !user.IsActive, ct);

        var eventsByStatus = await _context.Events.GroupBy(item => item.Status)
            .Select(group => new CountByName(group.Key, group.Count())).ToListAsync(ct);
        int pendingApprovals = eventsByStatus.FirstOrDefault(row => row.Name == "Pending")?.Count ?? 0;

        // Registrations per day for the last 7 days (Kigali time), including days with zero.
        var firstDay = Today.AddDays(-6);
        var since = new DateTimeOffset(firstDay.ToDateTime(TimeOnly.MinValue), Kigali);
        var times = await _context.Registrations.Where(registration => registration.RegisteredAt >= since)
            .Select(registration => registration.RegisteredAt).ToListAsync(ct);
        var perDay = times.GroupBy(time => DateOnly.FromDateTime(time.ToOffset(Kigali).DateTime))
            .ToDictionary(group => group.Key, group => group.Count());
        var last7Days = Enumerable.Range(0, 7).Select(offset => firstDay.AddDays(offset))
            .Select(day => new DailyCount(day, perDay.GetValueOrDefault(day))).ToList();

        var recent = await (
            from log in _context.ActivityLogs
            join user in _context.Users on log.UserId equals (int?)user.Id into users
            from user in users.DefaultIfEmpty()
            orderby log.CreatedAt descending, log.Id descending
            select new ActivityItem(log.Id, log.CreatedAt, log.Action, user == null ? null : user.FullName,
                log.EntityType, log.EntityId, log.Details))
            .Take(10).ToListAsync(ct);

        return new AdminDashboard(usersByRole.Sum(row => row.Count), usersByRole, inactive,
            eventsByStatus, pendingApprovals, last7Days, recent);
    }
}