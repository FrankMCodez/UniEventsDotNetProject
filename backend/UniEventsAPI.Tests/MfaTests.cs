using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using UniEventsAPI.Services;
using Xunit;

namespace UniEventsAPI.Tests;

// Mohammed - E4 authenticator-app MFA. These tests need no database.
public class MfaTests : IClassFixture<WebApplicationFactory<Program>>
{
    private static readonly DateTime Now = new(2026, 12, 3, 8, 0, 0, DateTimeKind.Utc);
    private readonly HttpClient _client;

    public MfaTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public void Code_from_the_authenticator_app_is_accepted()
    {
        string secret = TotpHelper.NewSecret();
        string code = TotpHelper.CodeAt(secret, Now);
        Assert.NotNull(TotpHelper.Verify(secret, code, lastUsedStep: null, utcNow: Now));
    }

    [Fact]
    public void Wrong_code_is_rejected()
    {
        string secret = TotpHelper.NewSecret();
        string code = TotpHelper.CodeAt(secret, Now);
        string wrong = ((int.Parse(code) + 500_000) % 1_000_000).ToString("D6");
        Assert.Null(TotpHelper.Verify(secret, wrong, lastUsedStep: null, utcNow: Now));
    }

    [Fact]
    public void The_same_code_cannot_be_used_twice()
    {
        string secret = TotpHelper.NewSecret();
        string code = TotpHelper.CodeAt(secret, Now);
        long? step = TotpHelper.Verify(secret, code, null, Now);
        Assert.NotNull(step);
        Assert.Null(TotpHelper.Verify(secret, code, step, Now));
    }

    [Fact]
    public void Code_from_ten_minutes_ago_is_rejected()
    {
        string secret = TotpHelper.NewSecret();
        string oldCode = TotpHelper.CodeAt(secret, Now.AddMinutes(-10));
        Assert.Null(TotpHelper.Verify(secret, oldCode, null, Now));
    }

    [Fact]
    public void QR_code_link_names_UniEvents_and_the_user()
    {
        string uri = TotpHelper.BuildUri("student@auca.ac.rw", "JBSWY3DPEHPK3PXP");
        Assert.StartsWith("otpauth://totp/UniEvents%3Astudent%40auca.ac.rw?", uri);
        Assert.Contains("secret=JBSWY3DPEHPK3PXP", uri);
        Assert.Contains("issuer=UniEvents", uri);
    }

    [Fact]
    public async Task MFA_setup_requires_sign_in()
    {
        var response = await _client.PostAsync("/api/auth/mfa/setup", null);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task A_made_up_mfa_ticket_is_refused_with_401()
    {
        var response = await _client.PostAsJsonAsync("/api/auth/login/mfa",
            new { mfaToken = "not-a-real-ticket", code = "123456" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}