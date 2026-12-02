using System.Globalization;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace PhoneBox.Agent;

/// <summary>Metadata for a desktop pet (either the built-in Gemini娘 or a custom uploaded .codex-pet package).</summary>
public sealed record PetSummary(
    string Id,
    string DisplayName,
    string Description,
    int SpriteVersionNumber,
    string Kind,
    bool Builtin,
    long Rev);

/// <summary>
/// Manages built-in and custom <c>.codex-pet</c> / <c>.codex-pet.zip</c> packages in <c>%APPDATA%\PhoneBox\pets</c>.
/// </summary>
public sealed partial class PetStore(string? dir = null)
{
    public const int MaxZipBytes = 8 * 1024 * 1024;
    public const int MaxUnpackedBytes = 12 * 1024 * 1024;
    public const string BuiltinId = "gemini-maiden";

    public static readonly PetSummary BuiltinSummary = new(
        BuiltinId,
        "Gemini娘",
        "蓝紫猫耳异色瞳Gemini。",
        2,
        "person",
        true,
        1);

    private static readonly JsonSerializerOptions ReadOpts = new() { PropertyNameCaseInsensitive = true };
    private static readonly JsonSerializerOptions WriteOpts = new() { WriteIndented = true };

    private readonly string _dir = dir ?? Path.Combine(AppPaths.ConfigDir, "pets");
    private readonly Lock _gate = new();
    private readonly Dictionary<string, (long SheetLen, DateTime SheetTime, long JsonLen, DateTime JsonTime, PetSummary Summary)> _cache = new(StringComparer.Ordinal);

    [GeneratedRegex(@"^[a-z0-9][a-z0-9_-]{0,47}$")]
    private static partial Regex ValidIdRegex();

    public static bool ValidId(string? id) => !string.IsNullOrEmpty(id) && ValidIdRegex().IsMatch(id);

    /// <summary>Reads a request body up to <see cref="MaxZipBytes"/>; null means it is larger.</summary>
    public static async Task<byte[]?> ReadBounded(Stream body)
    {
        using var ms = new MemoryStream();
        var buf = new byte[81920];
        int read;
        while ((read = await body.ReadAsync(buf)) > 0)
        {
            if (ms.Length + read > MaxZipBytes) return null;
            ms.Write(buf, 0, read);
        }
        return ms.ToArray();
    }

    public IReadOnlyList<PetSummary> List()
    {
        var result = new List<PetSummary> { BuiltinSummary };
        lock (_gate)
        {
            if (!Directory.Exists(_dir)) return result;
            var customs = new List<PetSummary>();
            foreach (var sub in Directory.EnumerateDirectories(_dir).OrderBy(Path.GetFileName, StringComparer.Ordinal))
            {
                var id = Path.GetFileName(sub);
                if (!ValidId(id) || id == BuiltinId) continue;
                if (LoadCustomLocked(sub, id) is { } entry) customs.Add(entry.Summary);
            }
            result.AddRange(customs);
        }
        return result;
    }

    public PetSummary? Find(string? id)
    {
        if (string.IsNullOrWhiteSpace(id) || id == BuiltinId) return BuiltinSummary;
        var clean = id.Trim();
        if (!ValidId(clean)) return null;
        lock (_gate)
        {
            var sub = Path.Combine(_dir, clean);
            return Directory.Exists(sub) ? LoadCustomLocked(sub, clean)?.Summary : null;
        }
    }

    /// <summary>Combined revision over all custom pets, or null when only the built-in pet is present.</summary>
    public long? CatalogRevision()
    {
        var list = List();
        if (list.Count <= 1) return null;
        var sb = new StringBuilder();
        foreach (var p in list.Skip(1))
            sb.Append(p.Id).Append(':').Append(p.Rev.ToString(CultureInfo.InvariantCulture)).Append(';');
        return BitConverter.ToInt64(SHA256.HashData(Encoding.UTF8.GetBytes(sb.ToString())));
    }

    public (byte[] Bytes, string ContentType, long Rev)? ReadSpritesheet(string? id)
    {
        if (string.IsNullOrWhiteSpace(id)) return null;
        var clean = id.Trim();
        if (!ValidId(clean) || clean == BuiltinId) return null;
        lock (_gate)
        {
            var sub = Path.Combine(_dir, clean);
            if (!Directory.Exists(sub) || LoadCustomLocked(sub, clean) is not { } entry) return null;
            try
            {
                var bytes = File.ReadAllBytes(entry.SheetPath);
                return (bytes, entry.ContentType, entry.Summary.Rev);
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                return null;
            }
        }
    }

    public (string? Error, PetSummary? Saved) SaveZip(byte[]? zipBytes)
    {
        if (zipBytes is null) return ($"The pet package is larger than {MaxZipBytes / (1024 * 1024)} MB", null);
        if (zipBytes.Length == 0) return ("The pet package is empty", null);

        ZipArchive archive;
        try
        {
            archive = new ZipArchive(new MemoryStream(zipBytes, writable: false), ZipArchiveMode.Read);
        }
        catch (InvalidDataException)
        {
            return ("The file is not a valid .codex-pet.zip archive", null);
        }

        using (archive)
        {
            if (archive.Entries.Count == 0) return ("The pet archive is empty", null);
            if (archive.Entries.Count > 32) return ("The pet archive contains too many entries", null);

            foreach (var e in archive.Entries)
            {
                var full = e.FullName.Replace('\\', '/');
                if (full.StartsWith('/') || full.Contains("..") || full.Contains(':'))
                    return ("The pet archive contains an unsafe file path", null);
            }

            // Locate pet.json at archive root or one folder deep (<dir>/pet.json)
            var manifestEntry = archive.Entries
                .Where(e => !e.FullName.EndsWith('/') && string.Equals(Path.GetFileName(e.FullName), "pet.json", StringComparison.OrdinalIgnoreCase))
                .OrderBy(e => e.FullName.Count(c => c == '/'))
                .FirstOrDefault();

            if (manifestEntry is null) return ("Missing pet.json in the pet archive", null);
            var manifestDir = manifestEntry.FullName.Replace('\\', '/');
            var slash = manifestDir.LastIndexOf('/');
            var prefix = slash >= 0 ? manifestDir[..(slash + 1)] : "";
            if (prefix.Count(c => c == '/') > 1) return ("pet.json must be at the root or inside a single folder", null);

            var jsonBytes = ReadEntryBounded(manifestEntry, 64 * 1024);
            if (jsonBytes is null) return ("pet.json is too large", null);

            PetManifest? manifest;
            try
            {
                manifest = JsonSerializer.Deserialize<PetManifest>(jsonBytes, ReadOpts);
            }
            catch (JsonException)
            {
                return ("pet.json is not valid JSON", null);
            }

            var id = manifest?.Id?.Trim() ?? "";
            if (!ValidId(id)) return ("pet.json \"id\" must use 1-48 lowercase letters, digits, '-' or '_'", null);
            if (id == BuiltinId) return ("gemini-maiden is built in; give the custom pet a different id in pet.json", null);

            var spriteRel = (manifest?.SpritesheetPath ?? "spritesheet.webp").Replace('\\', '/').TrimStart('/');
            if (spriteRel.Length == 0 || spriteRel.Contains("..")) return ("Invalid spritesheetPath in pet.json", null);

            var targetPath = prefix + spriteRel;
            var spriteEntry = archive.Entries.FirstOrDefault(e =>
                string.Equals(e.FullName.Replace('\\', '/'), targetPath, StringComparison.OrdinalIgnoreCase))
                ?? archive.Entries.FirstOrDefault(e =>
                    string.Equals(Path.GetFileName(e.FullName), Path.GetFileName(spriteRel), StringComparison.OrdinalIgnoreCase));

            if (spriteEntry is null) return ($"Missing spritesheet \"{spriteRel}\" in the pet archive", null);
            var spriteBytes = ReadEntryBounded(spriteEntry, MaxUnpackedBytes);
            if (spriteBytes is null) return ($"The spritesheet is larger than {MaxUnpackedBytes / (1024 * 1024)} MB", null);

            var ext = DetectImageExtension(spriteBytes);
            if (ext is null) return ("Only WEBP or PNG spritesheets are supported", null);

            var version = manifest?.SpriteVersionNumber is >= 2 ? 2 : 1;
            var displayName = CleanText(manifest?.DisplayName, 48) ?? id;
            var description = CleanText(manifest?.Description, 160) ?? "";
            var kind = CleanText(manifest?.Kind, 24) ?? "animal";
            var normalizedSheetName = "spritesheet" + ext;

            var normalizedManifest = new
            {
                id,
                displayName,
                description,
                spritesheetPath = normalizedSheetName,
                spriteVersionNumber = version,
                kind,
            };
            var normalizedJson = JsonSerializer.Serialize(normalizedManifest, WriteOpts);

            var petDir = Path.Combine(_dir, id);
            lock (_gate)
            {
                Directory.CreateDirectory(petDir);
                var sheetDest = Path.Combine(petDir, normalizedSheetName);
                var jsonDest = Path.Combine(petDir, "pet.json");
                try
                {
                    using (var dst = AppPaths.CreatePrivate(sheetDest))
                        dst.Write(spriteBytes, 0, spriteBytes.Length);
                    AppPaths.WriteAllTextPrivate(jsonDest, normalizedJson);

                    var otherExt = ext == ".webp" ? ".png" : ".webp";
                    var staleSheet = Path.Combine(petDir, "spritesheet" + otherExt);
                    if (File.Exists(staleSheet)) File.Delete(staleSheet);
                    _cache.Remove(id);
                }
                catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
                {
                    return ("Could not write pet files: " + ex.Message, null);
                }

                var loaded = LoadCustomLocked(petDir, id);
                return (null, loaded?.Summary ?? new PetSummary(id, displayName, description, version, kind, false, 1));
            }
        }
    }

    public string? Remove(string? id)
    {
        var clean = id?.Trim() ?? "";
        if (!ValidId(clean) || clean == BuiltinId) return "Built-in pet cannot be removed";
        lock (_gate)
        {
            _cache.Remove(clean);
            var petDir = Path.Combine(_dir, clean);
            if (!Directory.Exists(petDir)) return null;
            try
            {
                Directory.Delete(petDir, recursive: true);
                return null;
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                return "Could not remove pet files; try again in a moment.";
            }
        }
    }

    private (PetSummary Summary, string SheetPath, string ContentType)? LoadCustomLocked(string petDir, string id)
    {
        var jsonPath = Path.Combine(petDir, "pet.json");
        if (!File.Exists(jsonPath)) return null;
        var sheetPath = new[] { ".webp", ".png" }.Select(e => Path.Combine(petDir, "spritesheet" + e)).FirstOrDefault(File.Exists);
        if (sheetPath is null) return null;

        try
        {
            var sheetInfo = new FileInfo(sheetPath);
            var jsonInfo = new FileInfo(jsonPath);
            var ctype = sheetPath.EndsWith(".png", StringComparison.OrdinalIgnoreCase) ? "image/png" : "image/webp";

            if (_cache.TryGetValue(id, out var cached)
                && cached.SheetLen == sheetInfo.Length && cached.SheetTime == sheetInfo.LastWriteTimeUtc
                && cached.JsonLen == jsonInfo.Length && cached.JsonTime == jsonInfo.LastWriteTimeUtc)
                return (cached.Summary, sheetPath, ctype);

            var jsonBytes = File.ReadAllBytes(jsonPath);
            var sheetBytes = File.ReadAllBytes(sheetPath);
            var m = JsonSerializer.Deserialize<PetManifest>(jsonBytes, ReadOpts);
            var hasher = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
            hasher.AppendData(jsonBytes);
            hasher.AppendData(sheetBytes);
            var rev = BitConverter.ToInt64(hasher.GetHashAndReset());
            var summary = new PetSummary(
                id,
                CleanText(m?.DisplayName, 48) ?? id,
                CleanText(m?.Description, 160) ?? "",
                m?.SpriteVersionNumber is >= 2 ? 2 : 1,
                CleanText(m?.Kind, 24) ?? "animal",
                false,
                rev);
            _cache[id] = (sheetInfo.Length, sheetInfo.LastWriteTimeUtc, jsonInfo.Length, jsonInfo.LastWriteTimeUtc, summary);
            return (summary, sheetPath, ctype);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException)
        {
            return null;
        }
    }

    private static byte[]? ReadEntryBounded(ZipArchiveEntry entry, int maxBytes)
    {
        if (entry.Length > maxBytes) return null;
        using var stream = entry.Open();
        using var ms = new MemoryStream();
        var buf = new byte[32768];
        int read;
        while ((read = stream.Read(buf, 0, buf.Length)) > 0)
        {
            if (ms.Length + read > maxBytes) return null;
            ms.Write(buf, 0, read);
        }
        return ms.ToArray();
    }

    internal static string? DetectImageExtension(byte[] b)
    {
        if (b.Length >= 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
            && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A)
            return ".png";
        if (b.Length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
            && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P')
            return ".webp";
        return null;
    }

    private static string? CleanText(string? s, int max)
    {
        if (string.IsNullOrWhiteSpace(s)) return null;
        var clean = new string(s.Where(c => !char.IsControl(c)).ToArray()).Trim();
        return clean.Length == 0 ? null : clean.Length > max ? clean[..max] : clean;
    }

    private sealed class PetManifest
    {
        public string? Id { get; set; }
        public string? DisplayName { get; set; }
        public string? Description { get; set; }
        public string? SpritesheetPath { get; set; }
        public int SpriteVersionNumber { get; set; } = 1;
        public string? Kind { get; set; }
    }
}
