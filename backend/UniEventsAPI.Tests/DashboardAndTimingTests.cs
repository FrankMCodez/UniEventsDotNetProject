using System.Net;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc.Testing;

namespace UniEventsAPI.Tests;

// Uwera - D1-D3 dashboards (role protection) and F2 Server-Timing. No database needed.
public class DashboardAndTimingTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public DashboardAndTimingTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Theory]
    [InlineData("/api/dashboard/student")]
    [InlineData("/api/dashboard/organizer")]
    [InlineData("/api/dashboard/admin")]
    public async Task Dashboards_require_sign_in(string url)
    {
        var response = await _client.GetAsync(url);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Every_response_has_a_Server_Timing_header()
    {
        var response = await _client.GetAsync("/openapi/v1.json");
        Assert.True(response.Headers.TryGetValues("Server-Timing", out var values));
        string header = string.Join(",", values);
        Assert.Contains("app;", header);
        Assert.Contains("db;", header);
    }

    [Fact]
    public async Task Server_Timing_reports_milliseconds_as_a_number()
    {
        var response = await _client.GetAsync("/api/dashboard/admin");
        string header = string.Join(",", response.Headers.GetValues("Server-Timing"));
        var match = Regex.Match(header, @"app;desc=""Total"";dur=(\d+\.\d)");
        Assert.True(match.Success, header);
        Assert.True(double.Parse(match.Groups[1].Value, System.Globalization.CultureInfo.InvariantCulture) >= 0);
    }
}