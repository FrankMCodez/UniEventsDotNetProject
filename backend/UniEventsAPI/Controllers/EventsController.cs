using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniEventsAPI.Models;
using UniEventsAPI.Services;

namespace UniEventsAPI.Controllers;

[ApiController]
[Route("api/events")]
public class EventsController : ControllerBase
{
    private readonly EventService _events;
    private readonly RegistrationService _registrations;
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public EventsController(EventService events, RegistrationService registrations)
    {
        _events = events;
        _registrations = registrations;
    }

    // F1 (Uwera) - paged: GET /api/events?page=1&pageSize=12  ->  { items, total, page, pageSize, totalPages }
    [HttpGet]
    public async Task<ActionResult<PagedResult<EventDetails>>> GetAll(string? keyword, int? categoryId, DateOnly? date,
        [Range(1, 10_000)] int page = 1, [Range(1, 50)] int pageSize = 12, CancellationToken ct = default)
    {
        return Ok(await _events.GetFeed(keyword, categoryId, date, page, pageSize, ct));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EventDetails>> GetDetails(int id, CancellationToken ct)
    {
        return Ok(await _events.GetDetails(id, ct));
    }

    [Authorize(Roles = "Student")]
    [HttpGet("my-events")]
    public async Task<ActionResult<List<EventDetails>>> GetMyEvents(CancellationToken ct)
    {
        return Ok(await _registrations.GetMyEvents(UserId, ct));
    }

    // C2 (Mihigo) - the signed-in student's status for every event: [{ eventId, status, checkedIn }]
    [Authorize(Roles = "Student")]
    [HttpGet("my-statuses")]
    public async Task<ActionResult<List<MyRegistration>>> GetMyStatuses(CancellationToken ct)
    {
        return Ok(await _registrations.GetMyStatuses(UserId, ct));
    }

    // Returns { status, message }: Confirmed, Pending (Approval events) or Waitlisted (event full).
    [Authorize(Roles = "Student")]
    [HttpPost("{id:int}/join")]
    public async Task<ActionResult<JoinResult>> Join(int id, CancellationToken ct)
    {
        string status = await _registrations.Join(id, UserId, ct);
        return Ok(new JoinResult(status, RegistrationRules.JoinMessage(status)));
    }

    [Authorize(Roles = "Student")]
    [HttpPost("{id:int}/leave")]
    public async Task<IActionResult> Leave(int id, CancellationToken ct)
    {
        await _registrations.Leave(id, UserId, ct);
        return NoContent();
    }

    [Authorize(Roles = "Organizer")]
    [HttpGet("organized")]
    public async Task<ActionResult<List<OrganizerEvent>>> GetOrganizedEvents(CancellationToken ct)
    {
        return Ok(await _events.GetManagedEvents(UserId, ct));
    }

    [Authorize(Roles = "Organizer")]
    [HttpPost]
    public async Task<IActionResult> Create(EventRequest request, CancellationToken ct)
    {
        int id = await _events.Create(request, UserId, ct);
        return StatusCode(StatusCodes.Status201Created, new { id, status = "Pending" });
    }

    [Authorize(Roles = "Organizer")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, EventRequest request, CancellationToken ct)
    {
        await _events.Update(id, UserId, request, ct);
        return NoContent();
    }

    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id, CancellationToken ct)
    {
        await _events.Cancel(id, UserId, ct);
        return NoContent();
    }

    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/poster")]
    [RequestSizeLimit(3 * 1024 * 1024)]
    public async Task<IActionResult> UploadPoster(int id, IFormFile poster, CancellationToken ct)
    {
        string posterUrl = await _events.SetPoster(id, UserId, poster, ct);
        return Ok(new { posterUrl });
    }

    [Authorize(Roles = "Organizer")]
    [HttpGet("{id:int}/attendees")]
    public async Task<IActionResult> GetAttendees(int id, CancellationToken ct)
    {
        var attendees = await _registrations.GetAttendees(id, UserId, ct);
        return Ok(new { count = attendees.Count, attendees });
    }

    // C1 (Mihigo) - Pending and Waitlisted students for the organizer's event
    [Authorize(Roles = "Organizer")]
    [HttpGet("{id:int}/requests")]
    public async Task<ActionResult<List<JoinRequest>>> GetJoinRequests(int id, CancellationToken ct)
    {
        return Ok(await _registrations.GetJoinRequests(id, UserId, ct));
    }

    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/requests/{userId:int}/approve")]
    public async Task<IActionResult> ApproveRequest(int id, int userId, CancellationToken ct)
    {
        await _registrations.Approve(id, UserId, userId, ct);
        return NoContent();
    }

    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/requests/{userId:int}/reject")]
    public async Task<IActionResult> RejectRequest(int id, int userId, CancellationToken ct)
    {
        await _registrations.Reject(id, UserId, userId, ct);
        return NoContent();
    }

    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/attendees/{userId:int}/check-in")]
    public async Task<IActionResult> CheckIn(int id, int userId, CancellationToken ct)
    {
        await _registrations.CheckIn(id, UserId, userId, ct);
        return NoContent();
    }
}
