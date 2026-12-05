namespace UniEventsAPI.Services;

// Saves poster images as files under Uploads/posters. The database stores only the URL path.
public class PosterStorage
{
    public const long MaxBytes = 2 * 1024 * 1024;
    private const string UrlPrefix = "/posters/";
    private static readonly byte[] PngSignature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    public string Folder { get; }

    // Frank (H1): on Azure set the app setting Posters__Folder=/home/data/posters, so uploaded posters
    // survive new deployments (a deployment replaces everything in the app folder).
    public PosterStorage(IWebHostEnvironment environment, IConfiguration configuration)
    {
        string? configured = configuration["Posters:Folder"];
        Folder = string.IsNullOrWhiteSpace(configured)
            ? Path.Combine(environment.ContentRootPath, "Uploads", "posters")
            : configured;
        Directory.CreateDirectory(Folder);
    }

    // Checks size and the real file signature (not the file name). Returns the file extension to use.
    public static string Validate(IFormFile? file)
    {
        if (file is null || file.Length == 0)
            throw new ApiError(400, "Choose an image file to upload.");
        if (file.Length > MaxBytes)
            throw new ApiError(400, "The poster must be 2 MB or smaller.");

        byte[] head = new byte[12];
        using var stream = file.OpenReadStream();
        int read = stream.ReadAtLeast(head, head.Length, throwOnEndOfStream: false);

        if (read >= 3 && head[0] == 0xFF && head[1] == 0xD8 && head[2] == 0xFF)
            return ".jpg";
        if (read >= 8 && head.AsSpan(0, 8).SequenceEqual(PngSignature))
            return ".png";
        if (read >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F' &&
            head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P')
            return ".webp";

        throw new ApiError(400, "Only JPG, PNG or WebP images are allowed.");
    }

    public async Task<string> Save(IFormFile file, string extension, CancellationToken ct)
    {
        string name = Guid.NewGuid().ToString("N") + extension;
        await using var output = File.Create(Path.Combine(Folder, name));
        await file.CopyToAsync(output, ct);
        return UrlPrefix + name;
    }

    public void Delete(string posterPath)
    {
        string path = Path.Combine(Folder, Path.GetFileName(posterPath));
        if (File.Exists(path))
            File.Delete(path);
    }
}
