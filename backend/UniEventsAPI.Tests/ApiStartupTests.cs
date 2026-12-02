using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;

namespace UniEventsAPI.Tests;

// Starter tests: they start the real API in memory, without a database.
// Each member adds tests for their own features in this project.
public class ApiStartupTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public ApiStartupTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Admin_endpoint_without_sign_in_returns_401()
    {
        var response = await _client.GetAsync("/api/admin/users");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Organizer_endpoint_without_sign_in_returns_401()
    {
        var response = await _client.GetAsync("/api/events/organized");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task OpenApi_document_is_available_in_development()
    {
        var response = await _client.GetAsync("/openapi/v1.json");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
