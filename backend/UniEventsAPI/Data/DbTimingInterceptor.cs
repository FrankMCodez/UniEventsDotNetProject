using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;
using UniEventsAPI.Middleware;

namespace UniEventsAPI.Data;

// F2 - Entity Framework calls this after every SQL command. It adds the command's duration to the
// current request, so the Server-Timing header can show how many milliseconds the database took.
public sealed class DbTimingInterceptor : DbCommandInterceptor
{
    private readonly IHttpContextAccessor _http;

    public DbTimingInterceptor(IHttpContextAccessor http)
    {
        _http = http;
    }

    private void Measure(CommandExecutedEventData eventData)
    {
        if (_http.HttpContext?.Items[RequestTiming.ItemKey] is RequestTiming timing)
        {
            timing.DatabaseMs += eventData.Duration.TotalMilliseconds;
            timing.DatabaseCalls++;
        }
    }

    public override DbDataReader ReaderExecuted(DbCommand command, CommandExecutedEventData eventData,
        DbDataReader result)
    {
        Measure(eventData);
        return base.ReaderExecuted(command, eventData, result);
    }

    public override ValueTask<DbDataReader> ReaderExecutedAsync(DbCommand command, CommandExecutedEventData eventData,
        DbDataReader result, CancellationToken cancellationToken = default)
    {
        Measure(eventData);
        return base.ReaderExecutedAsync(command, eventData, result, cancellationToken);
    }

    public override int NonQueryExecuted(DbCommand command, CommandExecutedEventData eventData, int result)
    {
        Measure(eventData);
        return base.NonQueryExecuted(command, eventData, result);
    }

    public override ValueTask<int> NonQueryExecutedAsync(DbCommand command, CommandExecutedEventData eventData,
        int result, CancellationToken cancellationToken = default)
    {
        Measure(eventData);
        return base.NonQueryExecutedAsync(command, eventData, result, cancellationToken);
    }

    public override object? ScalarExecuted(DbCommand command, CommandExecutedEventData eventData, object? result)
    {
        Measure(eventData);
        return base.ScalarExecuted(command, eventData, result);
    }

    public override ValueTask<object?> ScalarExecutedAsync(DbCommand command, CommandExecutedEventData eventData,
        object? result, CancellationToken cancellationToken = default)
    {
        Measure(eventData);
        return base.ScalarExecutedAsync(command, eventData, result, cancellationToken);
    }
}