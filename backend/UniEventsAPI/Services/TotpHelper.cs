using OtpNet;

namespace UniEventsAPI.Services;

// Time-based one-time passwords (6 digits, new code every 30 seconds).
// No database here, so the rules are easy to test.
public static class TotpHelper
{
    public const string Issuer = "UniEvents";

    // One 30-second step before and after is accepted (phone clocks can be a little off).
    private static readonly VerificationWindow Window = new(previous: 1, future: 1);

    public static string NewSecret() => Base32Encoding.ToString(KeyGeneration.GenerateRandomKey(20));

    public static string BuildUri(string email, string secret)
    {
        string label = Uri.EscapeDataString($"{Issuer}:{email}");
        return $"otpauth://totp/{label}?secret={secret}&issuer={Uri.EscapeDataString(Issuer)}" +
               "&algorithm=SHA1&digits=6&period=30";
    }

    // Returns the matched time step when the code is right, or null when it is wrong or was already used.
    public static long? Verify(string secret, string code, long? lastUsedStep, DateTime? utcNow = null)
    {
        code = (code ?? "").Replace(" ", "");
        if (code.Length != 6 || !code.All(char.IsAsciiDigit))
            return null;

        var totp = new Totp(Base32Encoding.ToBytes(secret));
        long step;
        bool valid = utcNow.HasValue
            ? totp.VerifyTotp(utcNow.Value, code, out step, Window)
            : totp.VerifyTotp(code, out step, Window);

        if (!valid || (lastUsedStep.HasValue && step <= lastUsedStep.Value))
            return null;
        return step;
    }

    // The code an authenticator app would show at the given time (used by the tests).
    public static string CodeAt(string secret, DateTime utc) =>
        new Totp(Base32Encoding.ToBytes(secret)).ComputeTotp(utc);
}