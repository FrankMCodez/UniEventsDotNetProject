using System.ComponentModel.DataAnnotations;

namespace UniEventsAPI.Models;

// Request and response shapes for authenticator-app MFA (E4).
public class MfaCodeRequest
{
    [Required, StringLength(20)]
    public string Code { get; set; } = "";
}

public class MfaLoginRequest
{
    [Required, StringLength(2000)]
    public string MfaToken { get; set; } = "";

    [Required, StringLength(20)]
    public string Code { get; set; } = "";
}

public sealed record MfaSetupResponse(string OtpAuthUri, string Secret);
public sealed record MfaEnableResponse(List<string> RecoveryCodes);

// CanDisable is false for Admin and Organizer: MFA is required for them.
public sealed record MfaStatus(bool Enabled, bool CanDisable);