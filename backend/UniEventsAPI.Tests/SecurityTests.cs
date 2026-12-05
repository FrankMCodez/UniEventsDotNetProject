using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using UniEventsAPI.Configuration;
using Xunit;

namespace UniEventsAPI.Tests;

// Mohammed - E4 MFA for staff, E6 sign-in limits and security headers. No database needed.
public class SecurityTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public SecurityTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Responses_carry_the_security_headers()
    {
        var response = await _client.GetAsync("/api/admin/users"); // 401, but headers still apply
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", response.Headers.GetValues("X-Frame-Options").Single());
        Assert.Equal("no-referrer", response.Headers.GetValues("Referrer-Policy").Single());
        Assert.Contains("frame-ancestors 'none'", response.Headers.GetValues("Content-Security-Policy").Single());
    }

    [Fact]
    public async Task Sixth_sign_in_attempt_in_a_minute_is_refused_with_429()
    {
        HttpResponseMessage? last = null;
        for (int attempt = 1; attempt <= 6; attempt++)
            last = await _client.PostAsJsonAsync("/api/auth/login", new { email = "", password = "" });

        Assert.Equal(HttpStatusCode.TooManyRequests, last!.StatusCode);
        Assert.True(last.Headers.Contains("Retry-After"));
    }

    [Theory]
    [InlineData("Admin", true)]
    [InlineData("Organizer", true)]
    [InlineData("Student", false)]
    [InlineData(null, false)]
    public void MFA_is_required_for_admins_and_organizers_only(string? role, bool required)
    {
        Assert.Equal(required, MfaPolicy.IsRequiredFor(role));
    }
}