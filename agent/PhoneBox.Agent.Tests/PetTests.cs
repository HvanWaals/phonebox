using System.IO.Compression;
using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http;
using PhoneBox.Agent;
using Xunit;

namespace PhoneBox.Agent.Tests;

public sealed class PetTests : IDisposable
{
    private readonly string _dir = Directory.CreateTempSubdirectory("phonebox-pet-").FullName;
    public void Dispose() { try { Directory.Delete(_dir, true); } catch { } }

    private static readonly byte[] ValidWebp =
        [(byte)'R', (byte)'I', (byte)'F', (byte)'F', 0x24, 0, 0, 0, (byte)'W', (byte)'E', (byte)'B', (byte)'P', (byte)'V', (byte)'P', (byte)'8', (byte)' '];

    private static byte[] MakeZip(params (string Path, byte[] Bytes)[] entries)
    {
        using var ms = new MemoryStream();
        using (var zip = new ZipArchive(ms, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (var (path, bytes) in entries)
            {
                var entry = zip.CreateEntry(path);
                using var s = entry.Open();
                s.Write(bytes, 0, bytes.Length);
            }
        }
        return ms.ToArray();
    }

    [Fact]
    public void BuiltinGeminiMaidenIsAlwaysListed()
    {
        var store = new PetStore(_dir);
        var list = store.List();
        Assert.Single(list);
        Assert.Equal(PetStore.BuiltinId, list[0].Id);
        Assert.Equal("Gemini娘", list[0].DisplayName);
        Assert.Equal(2, list[0].SpriteVersionNumber);
        Assert.True(list[0].Builtin);
        Assert.Null(store.CatalogRevision());
    }

    [Fact]
    public void CustomCodexPetZipSavesServesAndRemovesCleanly()
    {
        var store = new PetStore(_dir);
        var manifest = Encoding.UTF8.GetBytes("""
            {
              "id": "star-cat",
              "displayName": "Star Cat",
              "description": "Custom v2 test pet",
              "spritesheetPath": "spritesheet.webp",
              "spriteVersionNumber": 2,
              "kind": "animal"
            }
            """);
        var zip = MakeZip(("star-cat/pet.json", manifest), ("star-cat/spritesheet.webp", ValidWebp));
        var (err, saved) = store.SaveZip(zip);
        Assert.Null(err);
        Assert.NotNull(saved);
        Assert.Equal("star-cat", saved.Id);
        Assert.False(saved.Builtin);

        Assert.Equal(2, store.List().Count);
        Assert.NotNull(store.CatalogRevision());
        var sheet = store.ReadSpritesheet("star-cat");
        Assert.NotNull(sheet);
        Assert.Equal("image/webp", sheet.Value.ContentType);
        Assert.Equal(ValidWebp, sheet.Value.Bytes);

        Assert.Null(store.Remove("star-cat"));
        Assert.Single(store.List());
        Assert.Null(store.ReadSpritesheet("star-cat"));
    }

    [Fact]
    public void UnsafeOrBuiltinOverrideArchivesAreRefused()
    {
        var store = new PetStore(_dir);

        var builtinManifest = Encoding.UTF8.GetBytes("""{"id":"gemini-maiden","spritesheetPath":"spritesheet.webp"}""");
        var (err1, _) = store.SaveZip(MakeZip(("pet.json", builtinManifest), ("spritesheet.webp", ValidWebp)));
        Assert.Contains("built in", err1, StringComparison.OrdinalIgnoreCase);

        var (err2, _) = store.SaveZip(MakeZip(("../evil/pet.json", builtinManifest), ("../evil/spritesheet.webp", ValidWebp)));
        Assert.Contains("unsafe", err2, StringComparison.OrdinalIgnoreCase);

        var customManifest = Encoding.UTF8.GetBytes("""{"id":"bad-img","spritesheetPath":"spritesheet.webp"}""");
        var (err3, _) = store.SaveZip(MakeZip(("pet.json", customManifest), ("spritesheet.webp", "not-an-image"u8.ToArray())));
        Assert.Contains("WEBP or PNG", err3);

        Assert.NotNull(store.Remove(PetStore.BuiltinId));
    }

    [Fact]
    public void PetConfigSecretsAreRedactedAndNeverSentToPhone()
    {
        var cfg = new AgentConfig
        {
            Pet = new PetConfig
            {
                DefaultPetId = "gemini-maiden",
                LlmEnabled = true,
                ApiUrl = "https://example.test/v1/chat/completions",
                ApiKey = "super-secret-pet-key-1234",
                Model = "gemini-2.5-flash",
                SystemPrompt = "Be nice",
            },
        };

        var publicJson = JsonSerializer.Serialize(cfg.ToPublic());
        Assert.DoesNotContain("super-secret-pet-key-1234", publicJson);
        Assert.DoesNotContain("https://example.test", publicJson);
        Assert.Contains("\"llmEnabled\":true", publicJson);

        var settingsNode = JsonSerializer.SerializeToNode(cfg, ConfigStore.WriteOpts)!.AsObject();
        PetConfig.Redact(settingsNode);
        var petNode = settingsNode["pet"]!.AsObject();
        Assert.Null(petNode["apiKey"]);
        Assert.True(petNode["apiKeySet"]!.GetValue<bool>());

        var proposedSameUrl = new AgentConfig { Pet = new PetConfig { ApiUrl = "https://example.test/v1/chat/completions/", ApiKey = null } };
        Assert.True(PetConfig.KeepApiKey(proposedSameUrl, cfg.Pet));
        Assert.Equal("super-secret-pet-key-1234", proposedSameUrl.Pet.ApiKey);

        var proposedCleared = new AgentConfig { Pet = new PetConfig { ApiUrl = "https://example.test/v1/chat/completions", ApiKey = "" } };
        Assert.True(PetConfig.KeepApiKey(proposedCleared, cfg.Pet));
        Assert.Null(proposedCleared.Pet.ApiKey);

        var normalized = PetConfig.Normalized(new PetConfig { DefaultPetId = "bad id!", ApiKeySet = true });
        Assert.Equal(PetStore.BuiltinId, normalized.DefaultPetId);
        Assert.Null(normalized.ApiKeySet);
    }

    [Fact]
    public void LanAllowListPermitsPanelPetRoutesAndBlocksSettingsUpload()
    {
        Assert.True(Lan.AllowedOverLan(new PathString("/api/pets")));
        Assert.True(Lan.AllowedOverLan(new PathString("/api/pets/spritesheet")));
        Assert.True(Lan.AllowedOverLan(new PathString("/api/pets/chat")));
        Assert.False(Lan.AllowedOverLan(new PathString("/api/settings/pets")));
        Assert.False(Lan.AllowedOverLan(new PathString("/api/settings/pets/star-cat")));
    }

    [Fact]
    public async Task PetChatServiceParsesMoodAndRedactsKeyOnFailure()
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent("""{"choices":[{"message":{"content":"[mood:jumping] 搞定啦，快夸夸我喵！"}}]}""", Encoding.UTF8, "application/json"),
        });
        var svc = new PetChatService(new HttpClient(handler));
        var petCfg = new PetConfig
        {
            LlmEnabled = true,
            ApiUrl = "https://api.example.test/v1",
            ApiKey = "secret-xyz-999",
            Model = "gemini-2.5-flash",
        };
        var res = await svc.ChatAsync(petCfg, PetStore.BuiltinSummary, "home/pet-1", "搞定了吗", "CPU:15%", CancellationToken.None);
        Assert.True(res.Ok);
        Assert.Equal("jumping", res.Mood);
        Assert.Equal("搞定啦，快夸夸我喵！", res.Reply);
        Assert.Equal("https://api.example.test/v1/chat/completions", handler.LastUri?.ToString());

        var failHandler = new StubHandler(_ => throw new InvalidOperationException("Failed with key secret-xyz-999"));
        var failSvc = new PetChatService(new HttpClient(failHandler));
        var failRes = await failSvc.ChatAsync(petCfg, PetStore.BuiltinSummary, "home/pet-1", "hi", null, CancellationToken.None);
        Assert.False(failRes.Ok);
        Assert.DoesNotContain("secret-xyz-999", failRes.Error ?? "");

        var (sleepMood, sleepReply) = PetChatService.ParseMood("[mood:sleeping] 晚安，蜷起来睡觉啦 Zzz", "晚安");
        Assert.Equal("sleeping", sleepMood);
        Assert.DoesNotContain("[mood:", sleepReply);
        var (starMood, _) = PetChatService.ParseMood("每一滴雨都会变成流星屑~", "看星星");
        Assert.Equal("stargaze", starMood);
    }

    [Fact]
    public void LegacyPetHtmlBridgeTransformsTopLevelAndStackWidgetsDeterministically()
    {
        var store = new PetStore(_dir);
        var stackWidgets = JsonSerializer.SerializeToElement(new[]
        {
            new { id = "card-pet", type = "pet", enabled = true, options = new Dictionary<string, object>() },
        });
        var cfg = new AgentConfig
        {
            Display = new DisplayConfig { Language = "zh" },
            Pages =
            [
                new PageConfig
                {
                    Id = "home",
                    Title = "Home",
                    Enabled = true,
                    Widgets =
                    [
                        new WidgetConfig { Id = "p1", Type = "pet", X = 0, Y = 0, W = 6, H = 4 },
                        new WidgetConfig
                        {
                            Id = "s1",
                            Type = "stack",
                            X = 6,
                            Y = 0,
                            W = 6,
                            H = 4,
                            Options = new Dictionary<string, JsonElement> { ["widgets"] = stackWidgets },
                        },
                    ],
                },
            ],
        };

        var nativePub = JsonSerializer.SerializeToElement(cfg.ToPublic(legacyPetHtml: false, petStore: store), ConfigStore.WriteOpts);
        Assert.Equal("pet", nativePub.GetProperty("pages")[0].GetProperty("widgets")[0].GetProperty("type").GetString());

        var legacyPub1 = JsonSerializer.SerializeToElement(cfg.ToPublic(legacyPetHtml: true, petStore: store), ConfigStore.WriteOpts);
        var legacyPub2 = JsonSerializer.SerializeToElement(cfg.ToPublic(legacyPetHtml: true, petStore: store), ConfigStore.WriteOpts);
        Assert.Equal(legacyPub1.GetRawText(), legacyPub2.GetRawText());

        var w0 = legacyPub1.GetProperty("pages")[0].GetProperty("widgets")[0];
        Assert.Equal("html", w0.GetProperty("type").GetString());
        var html = w0.GetProperty("options").GetProperty("html").GetString() ?? "";
        Assert.Contains("data:image/webp;base64,", html);
        Assert.Contains("window.phonebox", html);
        Assert.Contains("sleepWake", html);
        Assert.Contains("stargaze", html);

        var stackChild = legacyPub1.GetProperty("pages")[0].GetProperty("widgets")[1]
            .GetProperty("options").GetProperty("widgets")[0];
        Assert.Equal("html", stackChild.GetProperty("type").GetString());
        Assert.Contains("data:image/webp;base64,", stackChild.GetProperty("options").GetProperty("html").GetString());
    }

    private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        public Uri? LastUri { get; private set; }
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            LastUri = request.RequestUri;
            return Task.FromResult(respond(request));
        }
    }
}
