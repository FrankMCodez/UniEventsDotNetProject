using System.Diagnostics;
using System.Globalization;

namespace UniEventsAPI.Middleware;

// F2 - adds a Server-Timing header to every response, for example:
//   Server-Timing: db;desc="Database (2 queries)";dur=4.1, app;desc="Total";dur=12.7
// The browser shows it in DevTools > Network > (request) > Timing, in milliseconds.
// Requests slower than 500 ms are also written to the log.
public sealed class ServerTimingMiddleware
{
    private const double SlowRequestMs = 500;
    private readonly RequestDelegate _next;
    private readonly ILogger<ServerTimingMiddleware> _logger;

    public ServerTimingMiddleware(RequestDelegate next, ILogger<ServerTimingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var timing = new RequestTiming();
        context.Items[RequestTiming.ItemKey] = timing;
        long start = Stopwatch.GetTimestamp();

        context.Response.OnStarting(() =>
        {
            double totalMs = Stopwatch.GetElapsedTime(start).TotalMilliseconds;
            context.Response.Headers["Server-Timing"] = string.Format(CultureInfo.InvariantCulture,
                "db;desc=\"Database ({0} queries)\";dur={1:0.0}, app;desc=\"Total\";dur={2:0.0}",
                timing.DatabaseCalls, timing.DatabaseMs, totalMs);
            return Task.CompletedTask;
        });

        await _next(context);

        double elapsedMs = Stopwatch.GetElapsedTime(start).TotalMilliseconds;
        if (elapsedMs > SlowRequestMs)
            _logger.LogWarning("Slow request {Method} {Path}: {TotalMs:0} ms ({DbMs:0} ms in {DbCalls} database calls)",
                context.Request.Method, context.Request.Path, elapsedMs, timing.DatabaseMs, timing.DatabaseCalls);
    }
}

public static class ServerTimingExtensions
{
    public static IApplicationBuilder UseServerTiming(this IApplicationBuilder app)
        => app.UseMiddleware<ServerTimingMiddleware>();
}