using System.Globalization;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using UniEventsAPI.Data;

namespace UniEventsAPI.Configuration;

// E4 / E6 (Mohammed): sign-in limits, security headers and "MFA required for staff".
public static class SecuritySetup
{
    public const string SignInPolicy = "sign-in";

    // E6: at most 5 sign-in attempts per minute from one address, and 300 requests per minute overall.
    public static IServiceCollection AddSignInLimits(this IServiceCollection services)
    {
        return services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, ct) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out TimeSpan retryAfter))
                    context.HttpContext.Response.Headers.RetryAfter =
                        ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString(CultureInfo.InvariantCulture);
                await Results.Problem(statusCode: StatusCodes.Status429TooManyRequests,
                        detail: "Too many attempts. Please wait a minute and try again.")
                    .ExecuteAsync(context.HttpContext);
            };

            options.AddPolicy(SignInPolicy, http => RateLimitPartition.GetFixedWindowLimiter(ClientKey(http),
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http =>
                RateLimitPartition.GetFixedWindowLimiter(ClientKey(http),
                    _ => new FixedWindowRateLimiterOptions { PermitLimit = 300, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
        });
    }

    private static string ClientKey(HttpContext http) => http.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app)
        => app.UseMiddleware<SecurityHeadersMiddleware>();
}

// E6: headers that tell the browser to block common attacks (sniffing, click-jacking, injected scripts).
public sealed class SecurityHeadersMiddleware
{
    // Only our own scripts and styles. 'unsafe-inline' for styles because React sets style="" attributes.
    private const string ContentSecurityPolicy =
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
        "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

    private readonly RequestDelegate _next;

    public SecurityHeadersMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public Task InvokeAsync(HttpContext context)
    {
        context.Response.OnStarting(() =>
        {
            var headers = context.Response.Headers;
            headers["X-Content-Type-Options"] = "nosniff";
            headers["X-Frame-Options"] = "DENY";
            headers["Referrer-Policy"] = "no-referrer";
            headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()";
            headers["Cross-Origin-Opener-Policy"] = "same-origin";
            // Swagger UI (Development only) needs inline scripts, so it does not get the strict policy.
            if (!context.Request.Path.StartsWithSegments("/swagger"))
                headers["Content-Security-Policy"] = ContentSecurityPolicy;
            return Task.CompletedTask;
        });
        return _next(context);
    }
}

// E4: Admins and Organizers must turn on two-step sign-in.
public static class MfaPolicy
{
    public const string SetupRequiredTitle = "mfa-setup-required";

    public static bool IsRequiredFor(string? role) => role is "Admin" or "Organizer";
}

// Put [AllowWithoutMfa] on endpoints that staff need BEFORE MFA is on (sign-in and MFA set-up).
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class AllowWithoutMfaAttribute : Attribute { }

// Runs before every protected endpoint. An Admin or Organizer without MFA gets 403 "mfa-setup-required";
// the front end then opens the Security page.
public sealed class RequireMfaForStaffFilter : IAsyncAuthorizationFilter
{
    private readonly ApiContext _context;

    public RequireMfaForStaffFilter(ApiContext context)
    {
        _context = context;
    }

    public async Task OnAuthorizationAsync(AuthorizationFilterContext filter)
    {
        var metadata = filter.ActionDescriptor.EndpointMetadata;
        bool isProtected = metadata.OfType<IAuthorizeData>().Any() && !metadata.OfType<IAllowAnonymous>().Any();
        if (!isProtected || metadata.OfType<AllowWithoutMfaAttribute>().Any())
            return;

        var user = filter.HttpContext.User;
        if (user.Identity?.IsAuthenticated != true || !MfaPolicy.IsRequiredFor(user.FindFirstValue(ClaimTypes.Role)))
            return;
        if (!int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out int userId))
            return;

        bool mfaEnabled = await _context.Users.Where(item => item.Id == userId)
            .Select(item => item.TwoFactorEnabled)
            .FirstOrDefaultAsync(filter.HttpContext.RequestAborted);
        if (!mfaEnabled)
            filter.Result = new ObjectResult(new ProblemDetails
            {
                Status = StatusCodes.Status403Forbidden,
                Title = MfaPolicy.SetupRequiredTitle,
                Detail = "Admins and organizers must turn on two-step verification first (Security page)."
            })
            { StatusCode = StatusCodes.Status403Forbidden };
    }
}