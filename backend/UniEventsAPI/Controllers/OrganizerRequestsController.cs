using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniEventsAPI.Models;
using UniEventsAPI.Services;

namespace UniEventsAPI.Controllers;

// B3 (Mohammed) - admins answer organizer requests.
[ApiController]
[Route("api/admin/organizer-requests")]
[Authorize(Roles = "Admin")]
public class OrganizerRequestsController : ControllerBase
{
    private readonly OrganizerRequestService _requests;
    private int AdminId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public OrganizerRequestsController(OrganizerRequestService requests)
    {
        _requests = requests;
    }

    /// <summary>Students waiting to become organizers, oldest first.</summary>
    [HttpGet]
    [ProducesResponseType<List<OrganizerRequestItem>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<List<OrganizerRequestItem>>> GetPending(CancellationToken ct)
    {
        return Ok(await _requests.GetPending(ct));
    }

    /// <summary>Approve: the user becomes an Organizer.</summary>
    [HttpPost("{userId:int}/approve")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Approve(int userId, CancellationToken ct)
    {
        await _requests.Approve(AdminId, userId, ct);
        return NoContent();
    }

    /// <summary>Reject: the user stays a Student and may ask again later.</summary>
    [HttpPost("{userId:int}/reject")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Reject(int userId, CancellationToken ct)
    {
        await _requests.Reject(AdminId, userId, ct);
        return NoContent();
    }
}