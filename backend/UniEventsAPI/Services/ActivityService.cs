using Microsoft.EntityFrameworkCore;
using UniEventsAPI.Data;
using UniEventsAPI.Models;

namespace UniEventsAPI.Services;

// E5 - records who did what. Two ways to use it:
//   Add(...)          inside a method that saves anyway (e.g. inside EventService.ChangeEvent):
//                     the log row is saved together with the change, or not at all.
//   await Record(...) when nothing else is being saved (e.g. sign-in). Never breaks the user's action.
public class ActivityService
{
    private readonly ApiContext _context;
    private readonly IHttpContextAccessor _http;
    private readonly ILogger<ActivityService> _logger;

    public ActivityService(ApiContext context, IHttpContextAccessor http, ILogger<ActivityService> logger)
    {
        _context = context;
        _http = http;
        _logger = logger;
    }

    public ActivityLog Add(int? userId, string action, string? entityType = null, int? entityId = null,
        string? details = null)
    {
        var entry = new ActivityLog
        {
            UserId = userId,
            Action = Cut(action, 50)!,
            EntityType = Cut(entityType, 30),
            EntityId = entityId,
            Details = Cut(details, 400),
            IpAddress = Cut(_http.HttpContext?.Connection.RemoteIpAddress?.ToString(), 45),
            CreatedAt = DateTimeOffset.UtcNow
        };
        _context.ActivityLogs.Add(entry);
        return entry;
    }

    public async Task Record(int? userId, string action, string? entityType = null, int? entityId = null,
        string? details = null, CancellationToken ct = default)
    {
        var entry = Add(userId, action, entityType, entityId, details);
        try
        {
            await _context.SaveChangesAsync(ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _context.Entry(entry).State = EntityState.Detached; // do not retry it with the next save
            _logger.LogWarning(ex, "Could not record activity {Action} for user {UserId}", action, userId);
        }
    }

    // E5 - the Activity log page: newest first, optionally only one action (e.g. "SignInFailed").
    public async Task<PagedResult<ActivityItem>> GetPage(string? action, int page, int pageSize, CancellationToken ct)
    {
        var logs = _context.ActivityLogs.AsQueryable();
        if (!string.IsNullOrWhiteSpace(action))
            logs = logs.Where(log => log.Action == action);

        int total = await logs.CountAsync(ct);
        var items = await (
            from log in logs
            join user in _context.Users on log.UserId equals (int?)user.Id into users
            from user in users.DefaultIfEmpty()
            orderby log.CreatedAt descending, log.Id descending
            select new ActivityItem(log.Id, log.CreatedAt, log.Action, user == null ? null : user.FullName,
                log.EntityType, log.EntityId, log.Details))
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new PagedResult<ActivityItem>(items, total, page, pageSize);
    }

    private static string? Cut(string? text, int max)
        => text is null || text.Length <= max ? text : text[..max];
}