using System.ComponentModel.DataAnnotations;

namespace UniEventsAPI.Models;

// B3 (Mohammed) - "my account" and organizer requests.
public class OrganizerRequestBody
{
    [Required, StringLength(500, MinimumLength = 10,
        ErrorMessage = "Tell the admins in 10 to 500 characters which club or department you organize for.")]
    public string Reason { get; set; } = "";
}

// GET /api/me
public sealed record MyAccount(int Id, string FullName, string Email, string Role, bool TwoFactorEnabled,
    string OrganizerRequestStatus, string? OrganizerRequestReason, DateTimeOffset? OrganizerRequestedAt);

// GET /api/admin/organizer-requests
public sealed record OrganizerRequestItem(int UserId, string FullName, string Email, string? Reason,
    DateTimeOffset? RequestedAt);