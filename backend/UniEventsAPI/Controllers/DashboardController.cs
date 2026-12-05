using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniEventsAPI.Models;
using UniEventsAPI.Services;

namespace UniEventsAPI.Controllers;

// D1-D3 - one dashboard endpoint per role.
[ApiController]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly DashboardService _dashboards;
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public DashboardController(DashboardService dashboards)
    {
        _dashboards = dashboards;
    }

    [Authorize(Roles = "Student")]
    [HttpGet("student")]
    public async Task<ActionResult<StudentDashboard>> Student(CancellationToken ct)
    {
        return Ok(await _dashboards.ForStudent(UserId, ct));
    }

    [Authorize(Roles = "Organizer")]
    [HttpGet("organizer")]
    public async Task<ActionResult<OrganizerDashboard>> Organizer(CancellationToken ct)
    {
        return Ok(await _dashboards.ForOrganizer(UserId, ct));
    }

    [Authorize(Roles = "Admin")]
    [HttpGet("admin")]
    public async Task<ActionResult<AdminDashboard>> Admin(CancellationToken ct)
    {
        return Ok(await _dashboards.ForAdmin(ct));
    }
}