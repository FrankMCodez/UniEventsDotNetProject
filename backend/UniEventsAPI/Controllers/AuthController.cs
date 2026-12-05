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
    private readonly ActivityService _activity;

    public AuthController(AccountService accounts, MfaService mfa, ActivityService activity)
    {
        _accounts = accounts;
        _mfa = mfa;
        _activity = activity;
    }

    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost("register")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<ActionResult<Account>> Register(RegisterRequest request, CancellationToken ct)
    {
        var account = await _accounts.Register(request, ct);
        await _activity.Record(account.Id, ActivityActions.Registered, "User", account.Id, ct: ct);
        return StatusCode(StatusCodes.Status201Created, account);
    }

    [HttpPost("login")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        LoginResponse response;
        try
        {
            response = await _accounts.Login(request, ct);
        }
        catch (ApiError)
        {
            await _activity.Record(null, ActivityActions.SignInFailed, "User", null, FailedDetails(request.Email), ct);
            throw;
        }

        // With MFA on, the sign-in is logged after the code step.
        if (!response.MfaRequired)
            await _activity.Record(response.User!.Id, ActivityActions.SignedIn, "User", response.User.Id, ct: ct);
        return Ok(response);
    }

    [HttpPost("login/mfa")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<ActionResult<LoginResponse>> LoginMfa(MfaLoginRequest request, CancellationToken ct)
    {
        LoginResponse response;
        try
        {
            response = await _accounts.LoginWithMfa(request, ct);
        }
        catch (ApiError)
        {
            await _activity.Record(null, ActivityActions.SignInFailed, "User", null,
                "Wrong, reused or expired MFA code", ct);
            throw;
        }

        await _activity.Record(response.User!.Id, ActivityActions.SignedIn, "User", response.User.Id, "With MFA", ct);
        return Ok(response);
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
        var result = await _mfa.Enable(UserId, request.Code, ct);
        await _activity.Record(UserId, ActivityActions.MfaEnabled, "User", UserId, ct: ct);
        return Ok(result);
    }

    [Authorize]
    [HttpPost("mfa/disable")]
    [EnableRateLimiting(SecuritySetup.SignInPolicy)]
    public async Task<IActionResult> DisableMfa(MfaCodeRequest request, CancellationToken ct)
    {
        await _mfa.Disable(UserId, request.Code, ct);
        await _activity.Record(UserId, ActivityActions.MfaDisabled, "User", UserId, ct: ct);
        return NoContent();
    }

    // Only log the typed text when it looks like an email: people sometimes type a password in that field.
    private static string FailedDetails(string? email)
    {
        string clean = (email ?? "").Trim().ToLowerInvariant();
        return clean.Contains('@')
            ? $"Wrong password or inactive account for {clean}"
            : "Failed sign-in (the email field was not an email address)";
    }
}