using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniEventsAPI.Configuration;
using UniEventsAPI.Models;
using UniEventsAPI.Services;

namespace UniEventsAPI.Controllers;

// B3 (Mohammed) - the signed-in user's own account.
[ApiController]
[Route("api/me")]
[Authorize]
public class MeController : ControllerBase
{
    private readonly OrganizerRequestService _requests;
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public MeController(OrganizerRequestService requests)
    {
        _requests = requests;
    }

    /// <summary>My account: role, MFA and organizer-request status.</summary>
    [HttpGet]
    [AllowWithoutMfa]
    [ProducesResponseType<MyAccount>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<MyAccount>> Get(CancellationToken ct)
    {
        return Ok(await _requests.GetMe(UserId, ct));
    }

    /// <summary>A student asks to become an organizer (an admin decides).</summary>
    [HttpPost("organizer-request")]
    [Authorize(Roles = "Student")]
    [ProducesResponseType<MyAccount>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<MyAccount>> RequestOrganizer(OrganizerRequestBody body, CancellationToken ct)
    {
        return Ok(await _requests.Request(UserId, body.Reason, ct));
    }
}