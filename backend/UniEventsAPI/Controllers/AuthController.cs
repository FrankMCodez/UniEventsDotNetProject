using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using UniEventsAPI.Configuration;
using UniEventsAPI.Models;
using UniEventsAPI.Services;

namespace UniEventsAPI.Controllers;

[ApiController]
[Route("api/auth")]
[AllowWithoutMfa] // staff must be able to sign in and set up MFA before MFA is on
public class AuthController : ControllerBase
{
    private readonly AccountService _accounts;
    private readonly MfaService _mfa;

    public AuthController(AccountService accounts, MfaService mfa)
    {
        _accounts = accounts;
        _mfa = mfa;
    }

    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost("register")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<ActionResult<Account>> Register(RegisterRequest request, CancellationToken ct)
    {
        var account = await _accounts.Register(request, ct);
        return StatusCode(StatusCodes.Status201Created, account);
    }

    [HttpPost("login")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        return Ok(await _accounts.Login(request, ct));
    }

    [HttpPost("login/mfa")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<ActionResult<LoginResponse>> LoginMfa(MfaLoginRequest request, CancellationToken ct)
    {
        return Ok(await _accounts.LoginWithMfa(request, ct));
    }

    [Authorize]
    [HttpGet("mfa")]
    public async Task<ActionResult<MfaStatus>> GetMfaStatus(CancellationToken ct)
    {
        return Ok(await _mfa.GetStatus(UserId, ct));
    }

    [Authorize]
    [HttpPost("mfa/setup")]
    public async Task<ActionResult<MfaSetupResponse>> SetupMfa(CancellationToken ct)
    {
        return Ok(await _mfa.BeginSetup(UserId, ct));
    }

    [Authorize]
    [HttpPost("mfa/enable")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<ActionResult<MfaEnableResponse>> EnableMfa(MfaCodeRequest request, CancellationToken ct)
    {
        return Ok(await _mfa.Enable(UserId, request.Code, ct));
    }

    [Authorize]
    [HttpPost("mfa/disable")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<IActionResult> DisableMfa(MfaCodeRequest request, CancellationToken ct)
    {
        await _mfa.Disable(UserId, request.Code, ct);
        return NoContent();
    }
}