using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniEventsAPI.Models;
using UniEventsAPI.Services;

namespace UniEventsAPI.Controllers;

/// <summary>Events: browsing (anyone), joining (students), managing and check-in (organizers).</summary>
/// <remarks>
/// I2 (Mihigo): every action documents its status codes and behavior for OpenAPI/Swagger.
/// Business rules live in <see cref="EventService"/> and <see cref="RegistrationService"/>.
/// Errors are returned as ProblemDetails JSON: 400 invalid, 401 not signed in, 403 wrong role or MFA required,
/// 404 not found, 409 conflict.
/// </remarks>
[ApiController]
[Route("api/events")]
[Produces("application/json")]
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

    /// <summary>Approved upcoming events, one page at a time (no sign-in needed).</summary>
    /// <param name="keyword">Optional search text matched against event title or description.</param>
    /// <param name="categoryId">Optional category identifier filter.</param>
    /// <param name="date">Optional event date filter (yyyy-MM-dd).</param>
    /// <param name="page">Page number, starting at 1.</param>
    /// <param name="pageSize">Events per page, from 1 to 50.</param>
    /// <param name="ct">Request cancellation token.</param>
    [HttpGet]
    [ProducesResponseType<PagedResult<EventDetails>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PagedResult<EventDetails>>> GetAll(string? keyword, int? categoryId, DateOnly? date,
        [Range(1, 10_000)] int page = 1, [Range(1, 50)] int pageSize = 12, CancellationToken ct = default)
    {
        return Ok(await _events.GetFeed(keyword, categoryId, date, page, pageSize, ct));
    }

    /// <summary>Gets details for a single approved event (no sign-in needed).</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [HttpGet("{id:int}")]
    [ProducesResponseType<EventDetails>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<EventDetails>> GetDetails(int id, CancellationToken ct)
    {
        return Ok(await _events.GetDetails(id, ct));
    }

    /// <summary>Student: lists events the signed-in student is taking part in (Confirmed, Pending, or Waitlisted).</summary>
    [Authorize(Roles = "Student")]
    [HttpGet("my-events")]
    [ProducesResponseType<List<EventDetails>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<List<EventDetails>>> GetMyEvents(CancellationToken ct)
    {
        return Ok(await _registrations.GetMyEvents(UserId, ct));
    }

    /// <summary>Student: returns the signed-in student's registration status per event: [{ eventId, status, checkedIn }].</summary>
    [Authorize(Roles = "Student")]
    [HttpGet("my-statuses")]
    [ProducesResponseType<List<MyRegistration>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<List<MyRegistration>>> GetMyStatuses(CancellationToken ct)
    {
        return Ok(await _registrations.GetMyStatuses(UserId, ct));
    }

    /// <summary>Student: joins an event. Returns Confirmed, Pending (Approval mode), or Waitlisted (when full).</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Student")]
    [HttpPost("{id:int}/join")]
    [ProducesResponseType<JoinResult>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<JoinResult>> Join(int id, CancellationToken ct)
    {
        string status = await _registrations.Join(id, UserId, ct);
        return Ok(new JoinResult(status, RegistrationRules.JoinMessage(status)));
    }

    /// <summary>Student: leaves an event, cancels a pending request, or leaves the waitlist (promoting the next waitlisted student if a seat frees).</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Student")]
    [HttpPost("{id:int}/leave")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Leave(int id, CancellationToken ct)
    {
        await _registrations.Leave(id, UserId, ct);
        return NoContent();
    }

    /// <summary>Organizer: lists events created by the signed-in organizer, including any admin reject reason.</summary>
    [Authorize(Roles = "Organizer")]
    [HttpGet("organized")]
    [ProducesResponseType<List<OrganizerEvent>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<List<OrganizerEvent>>> GetOrganizedEvents(CancellationToken ct)
    {
        return Ok(await _events.GetManagedEvents(UserId, ct));
    }

    /// <summary>Organizer: creates a new event in Pending status for admin approval.</summary>
    /// <param name="request">Event details including RegistrationMode (Open or Approval).</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Create(EventRequest request, CancellationToken ct)
    {
        int id = await _events.Create(request, UserId, ct);
        return StatusCode(StatusCodes.Status201Created, new { id, status = "Pending" });
    }

    /// <summary>Organizer: updates an owned event and sends it back to Pending for admin approval.</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="request">Updated event details.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpPut("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(int id, EventRequest request, CancellationToken ct)
    {
        await _events.Update(id, UserId, request, ct);
        return NoContent();
    }

    /// <summary>Organizer: cancels an owned event that has not started.</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/cancel")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Cancel(int id, CancellationToken ct)
    {
        await _events.Cancel(id, UserId, ct);
        return NoContent();
    }

    /// <summary>Organizer: uploads a poster image (JPG, PNG, or WebP, max 2 MB) using form field <c>poster</c>.</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="poster">Image file uploaded under form field <c>poster</c>.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/poster")]
    [RequestSizeLimit(3 * 1024 * 1024)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UploadPoster(int id, IFormFile poster, CancellationToken ct)
    {
        string posterUrl = await _events.SetPoster(id, UserId, poster, ct);
        return Ok(new { posterUrl });
    }

    /// <summary>Organizer: lists confirmed attendees and check-in timestamps for an owned event: { count, attendees }.</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpGet("{id:int}/attendees")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAttendees(int id, CancellationToken ct)
    {
        var attendees = await _registrations.GetAttendees(id, UserId, ct);
        return Ok(new { count = attendees.Count, attendees });
    }

    /// <summary>Organizer: lists Pending and Waitlisted students for an owned event (Pending first, then earliest first).</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpGet("{id:int}/requests")]
    [ProducesResponseType<List<JoinRequest>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<List<JoinRequest>>> GetJoinRequests(int id, CancellationToken ct)
    {
        return Ok(await _registrations.GetJoinRequests(id, UserId, ct));
    }

    /// <summary>Organizer: approves a Pending join request, updating the student's status to Confirmed.</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="userId">Student user identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/requests/{userId:int}/approve")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ApproveRequest(int id, int userId, CancellationToken ct)
    {
        await _registrations.Approve(id, UserId, userId, ct);
        return NoContent();
    }

    /// <summary>Organizer: rejects a Pending join request and promotes the next Waitlisted student if applicable.</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="userId">Student user identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/requests/{userId:int}/reject")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RejectRequest(int id, int userId, CancellationToken ct)
    {
        await _registrations.Reject(id, UserId, userId, ct);
        return NoContent();
    }

    /// <summary>Organizer: marks a Confirmed student as checked in at the event.</summary>
    /// <param name="id">Event identifier.</param>
    /// <param name="userId">Student user identifier.</param>
    /// <param name="ct">Request cancellation token.</param>
    [Authorize(Roles = "Organizer")]
    [HttpPost("{id:int}/attendees/{userId:int}/check-in")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CheckIn(int id, int userId, CancellationToken ct)
    {
        await _registrations.CheckIn(id, UserId, userId, ct);
        return NoContent();
    }
}
