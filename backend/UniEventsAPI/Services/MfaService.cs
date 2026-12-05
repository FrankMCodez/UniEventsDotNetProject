using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using UniEventsAPI.Data;
using UniEventsAPI.Models;

namespace UniEventsAPI.Services;

public class MfaService
{
    private const string Alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private const int RecoveryCodeCount = 8;

    private readonly ApiContext _context;
    private readonly IDataProtector _protector;
    private readonly IPasswordHasher<string> _hasher;

    public MfaService(ApiContext context, IDataProtectionProvider provider, IPasswordHasher<string> hasher)
    {
        _context = context;
        _protector = provider.CreateProtector("UniEvents.Totp");
        _hasher = hasher;
    }

    public async Task<MfaStatus> GetStatus(int userId, CancellationToken ct)
    {
        var user = await FindUser(userId, ct);
        return new MfaStatus(user.TwoFactorEnabled, CanDisable: !IsPrivileged(user));
    }

    /// Step 1 of set-up: make a secret, store it encrypted, return the link for the QR code.
    public async Task<MfaSetupResponse> BeginSetup(int userId, CancellationToken ct)
    {
        var user = await FindUser(userId, ct);
        if (user.TwoFactorEnabled)
            throw new ApiError(409, "MFA is already enabled for this account.");

        string secret = TotpHelper.NewSecret();
        user.TotpSecret = _protector.Protect(secret);   // encrypted at rest
        user.LastTotpStep = null;
        await _context.SaveChangesAsync(ct);
        return new MfaSetupResponse(TotpHelper.BuildUri(user.Email, secret), secret);
    }

    /// Step 2 of set-up: the user proves the app works by typing a code; then MFA is switched on.
    public async Task<MfaEnableResponse> Enable(int userId, string code, CancellationToken ct)
    {
        var user = await FindUser(userId, ct);
        if (user.TwoFactorEnabled)
            throw new ApiError(409, "MFA is already enabled for this account.");
        if (user.TotpSecret is null)
            throw new ApiError(400, "Start MFA set-up first.");
        if (!VerifyTotp(user, code.Replace(" ", "")))
            throw new ApiError(400, "The code is not valid. Check your authenticator app and try again.");

        var plain = new List<string>();
        var hashes = new List<string>();
        for (int i = 0; i < RecoveryCodeCount; i++)
        {
            string recoveryCode = NewRecoveryCode();
            plain.Add(recoveryCode);
            hashes.Add(_hasher.HashPassword("recovery", Normalize(recoveryCode)));
        }

        user.TwoFactorEnabled = true;
        user.RecoveryCodes = JsonSerializer.Serialize(hashes);   // stored hashed
        await _context.SaveChangesAsync(ct);
        return new MfaEnableResponse(plain);                     // shown to the user once
    }

    /// Turns MFA off (students only). Needs a valid code or recovery code.
    public async Task Disable(int userId, string code, CancellationToken ct)
    {
        var user = await FindUser(userId, ct);
        if (!user.TwoFactorEnabled)
            throw new ApiError(409, "MFA is not turned on.");
        if (IsPrivileged(user))
            throw new ApiError(403, "MFA is required for Admin and Organizer accounts and cannot be turned off.");
        if (!VerifyLoginCode(user, code))
            throw new ApiError(400, "The code is not valid.");

        user.TwoFactorEnabled = false;
        user.TotpSecret = null;
        user.RecoveryCodes = null;
        user.LastTotpStep = null;
        await _context.SaveChangesAsync(ct);
    }

    /// Checks a 6-digit code or a recovery code at sign-in. Caller saves the user on success.
    public bool VerifyLoginCode(User user, string code)
    {
        string clean = Normalize(code);
        return clean.Length == 6 && clean.All(char.IsAsciiDigit)
            ? VerifyTotp(user, clean)
            : UseRecoveryCode(user, clean);
    }

    private static bool IsPrivileged(User user) => user.Role is "Admin" or "Organizer";

    private bool VerifyTotp(User user, string code)
    {
        if (user.TotpSecret is null) return false;

        string secret;
        try
        {
            secret = _protector.Unprotect(user.TotpSecret);
        }
        catch (CryptographicException)
        {
            throw new ApiError(400, "MFA must be set up again on this server.");
        }

        long? step = TotpHelper.Verify(secret, code, user.LastTotpStep);
        if (step is null) return false;                          // wrong, or already used
        user.LastTotpStep = step;
        return true;
    }

    private bool UseRecoveryCode(User user, string clean)
    {
        if (user.RecoveryCodes is null) return false;
        var hashes = JsonSerializer.Deserialize<List<string>>(user.RecoveryCodes) ?? [];
        for (int i = 0; i < hashes.Count; i++)
        {
            if (_hasher.VerifyHashedPassword("recovery", hashes[i], clean) != PasswordVerificationResult.Failed)
            {
                hashes.RemoveAt(i);                              // a recovery code works once only
                user.RecoveryCodes = JsonSerializer.Serialize(hashes);
                return true;
            }
        }
        return false;
    }

    private async Task<User> FindUser(int userId, CancellationToken ct) =>
        await _context.Users.FindAsync([userId], ct) ?? throw new ApiError(404, "User was not found.");

    private static string Normalize(string code) => code.Replace(" ", "").Replace("-", "").ToUpperInvariant();

    private static string NewRecoveryCode()
    {
        var chars = new char[10];
        for (int i = 0; i < chars.Length; i++)
            chars[i] = Alphabet[RandomNumberGenerator.GetInt32(Alphabet.Length)];
        string raw = new(chars);
        return $"{raw[..5]}-{raw[5..]}";
    }
}