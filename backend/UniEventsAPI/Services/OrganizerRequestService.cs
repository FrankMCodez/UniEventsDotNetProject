using Microsoft.EntityFrameworkCore;
using UniEventsAPI.Data;
using UniEventsAPI.Models;

namespace UniEventsAPI.Services;

// B3 (Mohammed) - organizer access by request: users never choose their own role.
// A student asks -> an admin approves (Role becomes Organizer) or rejects.
public static class OrganizerRequestRules
{
    public const string None = "None";
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";

    // In the database a student who never asked has NULL; the API and the screens call that "None".
    public static string Normalize(string? status) => string.IsNullOrEmpty(status) ? None : status;

    // Only students can ask, and only one request can wait at a time.
    public static bool CanRequest(string role, string? status)
        => role == "Student" && Normalize(status) != Pending;
}

public class OrganizerRequestService
{
    private readonly ApiContext _context;
    private readonly ActivityService _activity;

    public OrganizerRequestService(ApiContext context, ActivityService activity)
    {
        _context = context;
        _activity = activity;
    }

    public async Task<MyAccount> GetMe(int userId, CancellationToken ct)
    {
        var user = await FindUser(userId, ct);
        return new MyAccount(user.Id, user.FullName, user.Email, user.Role, user.TwoFactorEnabled,
            OrganizerRequestRules.Normalize(user.OrganizerRequestStatus), user.OrganizerRequestReason,
            user.OrganizerRequestedAt);
    }

    public async Task<MyAccount> Request(int userId, string reason, CancellationToken ct)
    {
        var user = await FindUser(userId, ct);
        if (!OrganizerRequestRules.CanRequest(user.Role, user.OrganizerRequestStatus))
            throw new ApiError(409, OrganizerRequestRules.Normalize(user.OrganizerRequestStatus) == OrganizerRequestRules.Pending
                ? "Your request is already waiting for an admin."
                : "Only students can ask to become an organizer.");

        user.OrganizerRequestStatus = OrganizerRequestRules.Pending;
        user.OrganizerRequestReason = reason.Trim();
        user.OrganizerRequestedAt = DateTimeOffset.UtcNow;
        _activity.Add(userId, ActivityActions.OrganizerRequested, "User", userId, user.OrganizerRequestReason);
        await _context.SaveChangesAsync(ct);   // the request and its log row are saved together
        return await GetMe(userId, ct);
    }

    public Task<List<OrganizerRequestItem>> GetPending(CancellationToken ct)
        => _context.Users
            .Where(user => user.OrganizerRequestStatus == OrganizerRequestRules.Pending && user.IsActive)
            .OrderBy(user => user.OrganizerRequestedAt)
            .Select(user => new OrganizerRequestItem(user.Id, user.FullName, user.Email,
                user.OrganizerRequestReason, user.OrganizerRequestedAt))
            .ToListAsync(ct);

    // Approving gives the Organizer role. The student's current sign-in stops working (the role in the
    // token no longer matches), so they sign in again as an Organizer and are then asked to set up MFA (E4).
    public Task Approve(int adminId, int userId, CancellationToken ct) => Decide(adminId, userId, approve: true, ct);

    public Task Reject(int adminId, int userId, CancellationToken ct) => Decide(adminId, userId, approve: false, ct);

    private async Task Decide(int adminId, int userId, bool approve, CancellationToken ct)
    {
        var user = await FindUser(userId, ct);
        if (OrganizerRequestRules.Normalize(user.OrganizerRequestStatus) != OrganizerRequestRules.Pending)
            throw new ApiError(404, "No pending organizer request was found for this user.");

        user.OrganizerRequestStatus = approve ? OrganizerRequestRules.Approved : OrganizerRequestRules.Rejected;
        if (approve)
            user.Role = "Organizer";
        _activity.Add(adminId, approve ? ActivityActions.OrganizerApproved : ActivityActions.OrganizerRejected,
            "User", userId, user.Email);
        await _context.SaveChangesAsync(ct);
    }

    private async Task<User> FindUser(int userId, CancellationToken ct)
        => await _context.Users.FindAsync([userId], ct) ?? throw new ApiError(404, "User was not found.");
}