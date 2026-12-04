using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniEventsAPI.Models;
using UniEventsAPI.Services;

namespace UniEventsAPI.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly AccountService _accounts;
    private readonly EventService _events;
    private readonly ActivityService _activity;
    private int AdminId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public AdminController(AccountService accounts, EventService events, ActivityService activity)
    {
        _accounts = accounts;
        _events = events;
        _activity = activity;
    }

    [HttpGet("users")]
    public async Task<ActionResult<List<Account>>> GetUsers(CancellationToken ct)
    {
        return Ok(await _accounts.GetUsers(ct));
    }

    [HttpPut("users/{id:int}")]
    public async Task<IActionResult> UpdateUser(int id, UserUpdate request, CancellationToken ct)
    {
        await _accounts.UpdateUser(id, AdminId, request, ct);
        await _activity.Record(AdminId, ActivityActions.UserUpdated, "User", id,
            $"Role {request.Role}, {(request.IsActive == true ? "active" : "inactive")}", ct);
        return NoContent();
    }

    [HttpGet("events/pending")]
    public async Task<ActionResult<List<OrganizerEvent>>> GetPendingEvents(CancellationToken ct)
    {
        return Ok(await _events.GetManagedEvents(null, ct));
    }

    [HttpPost("events/{id:int}/approve")]
    public async Task<IActionResult> Approve(int id, CancellationToken ct)
    {
        await _events.Review(id, null, ct);
        await _activity.Record(AdminId, ActivityActions.EventApproved, "Event", id, ct: ct);
        return NoContent();
    }

    [HttpPost("events/{id:int}/reject")]
    public async Task<IActionResult> Reject(int id, RejectRequest request, CancellationToken ct)
    {
        await _events.Review(id, request.Reason, ct);
        await _activity.Record(AdminId, ActivityActions.EventRejected, "Event", id, request.Reason, ct);
        return NoContent();
    }

    // E5 (Uwera) - Activity log page: GET /api/admin/activity?page=1&pageSize=20&action=SignInFailed
    [HttpGet("activity")]
    public async Task<ActionResult<PagedResult<ActivityItem>>> GetActivity(string? action,
        [Range(1, 10_000)] int page = 1, [Range(1, 100)] int pageSize = 20, CancellationToken ct = default)
    {
        return Ok(await _activity.GetPage(action, page, pageSize, ct));
    }

    [HttpGet("reports")]
    public async Task<IActionResult> GetReport(CancellationToken ct)
    {
        var events = await _events.GetReport(ct);
        return Ok(new { totalEvents = events.Count, totalRegistrations = events.Sum(e => (long)e.Registrations),
            totalAttended = events.Sum(e => (long)e.Attended), events });
    }
}
