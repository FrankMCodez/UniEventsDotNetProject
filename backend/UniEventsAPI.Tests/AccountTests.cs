using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;
using UniEventsAPI.Services;
using Xunit;

namespace UniEventsAPI.Tests;

// Mohammed (Saturday) - B2 guest browsing, B3 organizer requests. No database needed.
public class AccountTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public AccountTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    // B2: browsing events needs no account (it may fail for other reasons, but never with 401 or 403).
    [Theory]
    [InlineData("/api/events")]
    [InlineData("/api/events/1")]
    public async Task Guests_can_browse_events_without_an_account(string url)
    {
        var response = await _client.GetAsync(url);
        Assert.NotEqual(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.NotEqual(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("Student", "None", true)]
    [InlineData("Student", null, true)]
    [InlineData("Student", "Rejected", true)]
    [InlineData("Student", "Approved", true)]   // an organizer who was set back to Student may ask again
    [InlineData("Student", "Pending", false)]
    [InlineData("Organizer", "None", false)]
    [InlineData("Admin", null, false)]
    public void Only_students_without_a_waiting_request_can_ask_to_organize(string role, string? status, bool allowed)
    {
        Assert.Equal(allowed, OrganizerRequestRules.CanRequest(role, status));
    }

    [Fact]
    public void A_missing_status_means_None()
    {
        Assert.Equal("None", OrganizerRequestRules.Normalize(null));
        Assert.Equal("Pending", OrganizerRequestRules.Normalize("Pending"));
    }

    [Theory]
    [InlineData("GET", "/api/me")]
    [InlineData("POST", "/api/me/organizer-request")]
    [InlineData("GET", "/api/admin/organizer-requests")]
    [InlineData("POST", "/api/admin/organizer-requests/5/approve")]
    public async Task Account_endpoints_require_sign_in(string method, string url)
    {
        var response = await _client.SendAsync(new HttpRequestMessage(new HttpMethod(method), url));
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}