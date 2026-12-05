using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;

namespace UniEventsAPI.Tests;

// Frank (H1) - the API also hosts the React app, but unknown /api addresses must still answer as an API.
public class HostingTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public HostingTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Unknown_api_address_returns_a_JSON_404_not_the_web_page()
    {
        var response = await _client.GetAsync("/api/does-not-exist");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Existing_api_endpoints_still_work_next_to_the_web_app()
    {
        var response = await _client.GetAsync("/api/admin/users");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
