using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;
using UniEventsAPI.Models;

namespace UniEventsAPI.Tests;

// Uwera (Friday) - F1 paging and the E5 activity log endpoint. No database needed.
public class PagingTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public PagingTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Theory]
    [InlineData("/api/events?pageSize=500")]
    [InlineData("/api/events?page=0")]
    [InlineData("/api/events?pageSize=0")]
    public async Task Event_feed_rejects_an_invalid_page(string url)
    {
        var response = await _client.GetAsync(url);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Activity_log_is_for_admins_only()
    {
        var response = await _client.GetAsync("/api/admin/activity");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData(0, 12, 0)]
    [InlineData(12, 12, 1)]
    [InlineData(13, 12, 2)]
    [InlineData(100, 20, 5)]
    public void Total_pages_is_rounded_up(int total, int pageSize, int expectedPages)
    {
        var page = new PagedResult<string>([], total, 1, pageSize);
        Assert.Equal(expectedPages, page.TotalPages);
    }
}