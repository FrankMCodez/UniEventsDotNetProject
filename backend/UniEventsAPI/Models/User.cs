namespace UniEventsAPI.Models;

public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "Student";
    public bool IsActive { get; set; } = true;
    public bool TwoFactorEnabled { get; set; }
    public string? TotpSecret { get; set; }
    public string? RecoveryCodes { get; set; }
    public long? LastTotpStep { get; set; }
    public string? OrganizerRequestStatus { get; set; }
    public DateTimeOffset? OrganizerRequestedAt { get; set; }
    public string? OrganizerRequestReason { get; set; }
}
