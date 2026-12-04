using Microsoft.EntityFrameworkCore;
using UniEventsAPI.Data;
using UniEventsAPI.Models;

namespace UniEventsAPI.Services;

// C1/C2 - joining, leaving, the waitlist, join requests and check-in.
// Every change runs inside EventService.ChangeEvent, which takes a database lock on the event
// (sp_getapplock), so two students can never take the last seat at the same time.
// Activity logging integration point: inject Uwera's ActivityService here once merged into main.
public class RegistrationService
{
    private readonly ApiContext _context;
    private readonly EventService _events;

    public RegistrationService(ApiContext context, EventService events)
    {
        _context = context;
        _events = events;
    }

    // Events the student is taking part in: Confirmed, Pending or Waitlisted.
    public async Task<List<EventDetails>> GetMyEvents(int userId, CancellationToken ct)
    {
        var events = _context.Events.Where(item => item.Registrations.Any(registration =>
            registration.UserId == userId &&
            (registration.Status == RegistrationStatus.Confirmed ||
             registration.Status == RegistrationStatus.Pending ||
             registration.Status == RegistrationStatus.Waitlisted)));
        var rows = await EventService.EventRows(events).ToListAsync(ct);
        return rows.Select(row => row.Event).ToList();
    }

    // C2 - the authenticated student's own registration status for every event they registered for.
    public Task<List<MyRegistration>> GetMyStatuses(int userId, CancellationToken ct)
        => _context.Registrations.Where(registration => registration.UserId == userId)
            .Select(registration => new MyRegistration(registration.EventId, registration.Status,
                registration.CheckInTime != null))
            .ToListAsync(ct);

    // Returns the new status: Confirmed, Pending (Approval events) or Waitlisted (event full).
    public async Task<string> Join(int id, int userId, CancellationToken ct)
    {
        string status = "";
        await _events.ChangeEvent(id, async item =>
        {
            if (item.Status != "Approved" || EventService.HasStarted(item))
                throw new ApiError(400, "This event is closed for registration.");

            var registration = await FindRegistration(id, userId, ct);
            if (registration is not null && RegistrationRules.IsActive(registration.Status))
                throw new ApiError(409, $"You are already registered for this event ({registration.Status}).");
            if (registration?.Status == RegistrationStatus.Rejected)
                throw new ApiError(400, "The organizer declined your request for this event.");

            int seatsTaken = await _events.CountSeatsTaken(id, ct);
            status = RegistrationRules.DecideJoinStatus(item.RegistrationMode, seatsTaken, item.Capacity);

            if (registration is null)
            {
                registration = new Registration { EventId = id, UserId = userId };
                _context.Registrations.Add(registration);
            }
            registration.Status = status;
            registration.RegisteredAt = DateTimeOffset.UtcNow; // a new place in the queue
            registration.CheckInTime = null;
            // Activity log integration point (Uwera): record JoinedEvent for (userId, id, status).
        }, ct);
        return status;
    }

    public Task Leave(int id, int userId, CancellationToken ct)
        => _events.ChangeEvent(id, async item =>
        {
            var registration = await FindRegistration(item.Id, userId, ct);
            if (registration is null || !RegistrationRules.CanLeave(registration.Status, registration.CheckInTime.HasValue))
                throw new ApiError(400, "Only an active registration without a check-in can be cancelled.");

            bool seatFreed = RegistrationRules.HoldsSeat(registration.Status);
            registration.Status = RegistrationStatus.Cancelled;
            // Activity log integration point (Uwera): record LeftEvent for (userId, id).

            if (seatFreed && item.Status == "Approved" && !EventService.HasStarted(item))
                await PromoteFromWaitlist(item, ct);
        }, ct);

    // A seat became free: the student who has waited longest moves up.
    // Call it only inside ChangeEvent (it relies on the event lock).
    internal async Task PromoteFromWaitlist(Event item, CancellationToken ct)
    {
        var next = await _context.Registrations
            .Where(registration => registration.EventId == item.Id && registration.Status == RegistrationStatus.Waitlisted)
            .OrderBy(registration => registration.RegisteredAt).ThenBy(registration => registration.Id)
            .FirstOrDefaultAsync(ct);

        if (next is not null)
        {
            next.Status = RegistrationRules.PromotedStatus(item.RegistrationMode);
            // Activity log integration point (Uwera): record waitlist promotion for (next.UserId, item.Id, next.Status).
        }
    }

    // C1 - Pending and Waitlisted students for one of the organizer's events (Pending first, then earliest first).
    public async Task<List<JoinRequest>> GetJoinRequests(int id, int organizerId, CancellationToken ct)
    {
        var item = await _events.FindEvent(id, ct);
        EventService.CheckOwner(item, organizerId);

        return await _context.Registrations
            .Where(registration => registration.EventId == id &&
                (registration.Status == RegistrationStatus.Pending || registration.Status == RegistrationStatus.Waitlisted))
            .OrderBy(registration => registration.Status == RegistrationStatus.Pending ? 0 : 1)
            .ThenBy(registration => registration.RegisteredAt).ThenBy(registration => registration.Id)
            .Select(registration => new JoinRequest(registration.UserId, registration.User.FullName,
                registration.User.Email, registration.Status, registration.RegisteredAt))
            .ToListAsync(ct);
    }

    // C1 - the organizer accepts a Pending request: the student's seat becomes Confirmed.
    public Task Approve(int id, int organizerId, int userId, CancellationToken ct)
        => Decide(id, organizerId, userId, approve: true, ct);

    // C1 - the organizer declines a Pending request: the seat goes to the next waitlisted student.
    public Task Reject(int id, int organizerId, int userId, CancellationToken ct)
        => Decide(id, organizerId, userId, approve: false, ct);

    private Task Decide(int id, int organizerId, int userId, bool approve, CancellationToken ct)
        => _events.ChangeEvent(id, async item =>
        {
            EventService.CheckOwner(item, organizerId);
            if (item.Status != "Approved")
                throw new ApiError(400, "Requests can only be answered for approved events.");

            var registration = await FindRegistration(id, userId, ct);
            if (registration is null || !RegistrationRules.CanDecide(registration.Status))
                throw new ApiError(404, "No pending request was found for this student.");

            registration.Status = RegistrationRules.DecideOutcome(approve);
            // Activity log integration point (Uwera): record RequestApproved / RequestRejected for (organizerId, registration.Id).

            if (!approve && !EventService.HasStarted(item))
                await PromoteFromWaitlist(item, ct);
        }, ct);

    // Attendee list for the organizer: confirmed seats only.
    public async Task<List<Attendee>> GetAttendees(int id, int organizerId, CancellationToken ct)
    {
        var item = await _events.FindEvent(id, ct);
        EventService.CheckOwner(item, organizerId);

        return await _context.Registrations
            .Where(registration => registration.EventId == id && registration.Status == RegistrationStatus.Confirmed)
            .OrderBy(registration => registration.User.FullName).ThenBy(registration => registration.UserId)
            .Select(registration => new Attendee(registration.UserId, registration.User.FullName,
                registration.RegisteredAt, registration.CheckInTime))
            .ToListAsync(ct);
    }

    public Task CheckIn(int id, int organizerId, int userId, CancellationToken ct)
        => _events.ChangeEvent(id, async item =>
        {
            EventService.CheckOwner(item, organizerId);
            if (item.Status != "Approved")
                throw new ApiError(400, "Check-in is available for approved events.");

            var registration = await FindRegistration(id, userId, ct);
            if (!RegistrationRules.CanCheckIn(item.Status, registration?.Status))
                throw new ApiError(404, "A confirmed registration was not found for this student.");

            if (registration!.CheckInTime is null)
            {
                registration.CheckInTime = DateTimeOffset.UtcNow;
                // Activity log integration point (Uwera): record CheckedIn for (organizerId, registration.Id).
            }
        }, ct);

    private Task<Registration?> FindRegistration(int eventId, int userId, CancellationToken ct)
        => _context.Registrations.SingleOrDefaultAsync(registration =>
            registration.EventId == eventId && registration.UserId == userId, ct);
}
