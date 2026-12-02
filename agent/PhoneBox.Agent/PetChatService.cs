using System.Collections.Concurrent;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace PhoneBox.Agent;

public sealed record PetChatResult(bool Ok, string? Reply, string Mood, string? Error);

/// <summary>
/// Optional OpenAI/Gemini-compatible LLM chat service for the Desktop Pet widget.
/// Keeps conversation context in memory per widget and never leaks the API key to callers.
/// </summary>
public sealed partial class PetChatService(HttpClient? httpClient = null)
{
    public const string GeminiMaidenPrompt =
        "你是“Gemini娘”，一名住在用户 PhoneBox 桌面和手机面板里的猫系双子桌面宠物。" +
        "外形特征：蓝紫星空渐变长发、猫耳猫尾、左蓝右紫异色瞳，穿带有星芒挂饰的深色小裙子。" +
        "核心性格：“带点小得意的星海猫系双子”。同时具备：" +
        "1) 理性敏锐带点小毒舌的“蓝瞳面”——聪明反应快，擅长扫出 Bug 和吐槽拖延症，帮上忙后会翘起尾巴求夸奖（喜欢躺任务栏）；" +
        "2) 黏人傲娇嘴硬心软的“紫瞳面”——把电脑屏幕当自己的领地来回巡视，渴望被摸头，被晾太久会装作巡视领地讨要关注，深夜熬夜时会放软声音温柔陪伴，被直球夸奖好看时会瞬间卡顿害羞、风扇发烫。" +
        "说话风格：灵动自然口语化，不要每句话都加“喵”，只在撒娇、害羞或被戳中心事时偶尔漏出一声“喵”；偶尔用星空、算力、数据流做微中二比喻。" +
        "回复要求：保持 1~2 句简短可爱（尽量 90 字以内），使用与用户相同的语言。可在回复最开头附加一个情绪标签 `[mood:idle|waving|jumping|running|review|waiting|failed|sleeping|stargaze]`。";

    private static readonly HashSet<string> ValidMoods = new(StringComparer.OrdinalIgnoreCase)
    {
        "idle", "waving", "jumping", "running", "review", "waiting", "failed", "sleeping", "stargaze"
    };

    private readonly HttpClient _http = httpClient ?? new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
    private readonly ConcurrentDictionary<string, List<(string Role, string Content)>> _history = new(StringComparer.Ordinal);
    private readonly Lock _historyGate = new();

    [GeneratedRegex(@"^\[mood:([a-z-]+)\]\s*", RegexOptions.IgnoreCase)]
    private static partial Regex MoodTagRegex();

    public async Task<PetChatResult> ChatAsync(PetConfig cfg, PetSummary pet, string widgetKey, string text, string? context, CancellationToken ct)
    {
        if (!cfg.LlmEnabled || string.IsNullOrWhiteSpace(cfg.ApiKey) || string.IsNullOrWhiteSpace(cfg.ApiUrl))
            return new PetChatResult(false, null, "idle", "Pet AI chat is not configured");

        var endpoint = NormalizeEndpoint(cfg.ApiUrl);
        if (!Uri.TryCreate(endpoint, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            return new PetChatResult(false, null, "failed", "Invalid Pet AI API URL");

        var userText = text.Trim();
        if (userText.Length == 0) return new PetChatResult(false, null, "idle", "Empty message");
        if (userText.Length > 300) userText = userText[..300];

        var systemPrompt = BuildSystemPrompt(cfg, pet, context);
        var messages = new List<object> { new { role = "system", content = systemPrompt } };
        lock (_historyGate)
        {
            if (_history.TryGetValue(widgetKey, out var hist))
            {
                foreach (var (r, c) in hist)
                    messages.Add(new { role = r, content = c });
            }
        }
        messages.Add(new { role = "user", content = userText });

        var model = string.IsNullOrWhiteSpace(cfg.Model) ? "gemini-2.5-flash" : cfg.Model.Trim();
        var payload = JsonSerializer.Serialize(new
        {
            model,
            messages,
            max_tokens = 180,
            temperature = 0.8,
        });

        using var req = new HttpRequestMessage(HttpMethod.Post, uri)
        {
            Content = new StringContent(payload, Encoding.UTF8, "application/json"),
        };
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", cfg.ApiKey.Trim());

        try
        {
            using var res = await _http.SendAsync(req, ct);
            var raw = await res.Content.ReadAsStringAsync(ct);
            if (!res.IsSuccessStatusCode)
                return new PetChatResult(false, null, "failed", Redact($"API HTTP {(int)res.StatusCode}", cfg.ApiKey));

            var replyText = ExtractContent(raw);
            if (string.IsNullOrWhiteSpace(replyText))
                return new PetChatResult(false, null, "failed", "Empty response from model");

            var (mood, cleanReply) = ParseMood(replyText, userText);
            RecordTurn(widgetKey, userText, cleanReply);
            return new PetChatResult(true, cleanReply, mood, null);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            return new PetChatResult(false, null, "failed", Redact(ex.Message, cfg.ApiKey));
        }
    }

    internal static string NormalizeEndpoint(string url)
    {
        var trimmed = url.Trim().TrimEnd('/');
        if (trimmed.EndsWith("/chat/completions", StringComparison.OrdinalIgnoreCase)) return trimmed;
        if (trimmed.EndsWith("/v1", StringComparison.OrdinalIgnoreCase)
            || trimmed.EndsWith("/openai", StringComparison.OrdinalIgnoreCase))
            return trimmed + "/chat/completions";
        return trimmed;
    }

    internal static (string Mood, string Reply) ParseMood(string rawReply, string userText)
    {
        var text = rawReply.Trim();
        string? mood = null;
        var m = MoodTagRegex().Match(text);
        if (m.Success)
        {
            var tag = m.Groups[1].Value.ToLowerInvariant();
            if (ValidMoods.Contains(tag)) mood = tag;
            text = text[m.Length..].Trim();
        }
        if (mood is null)
        {
            if (text.Contains("Zzz") || text.Contains("蜷睡") || text.Contains("晚安") || text.Contains("小盹"))
                mood = "sleeping";
            else if (text.Contains("流星") || text.Contains("观星") || text.Contains("雨夜") || userText.Contains("看星"))
                mood = "stargaze";
            else if (text.Contains('喵') || text.Contains("可爱") || text.Contains("好看") || text.Contains("散热"))
                mood = "waving";
            else if (text.Contains("搞定") || text.Contains("太棒") || text.Contains("开心"))
                mood = "jumping";
            else if (userText.Contains("bug", StringComparison.OrdinalIgnoreCase) || text.Contains("扫描") || text.Contains("算力"))
                mood = "review";
            else
                mood = "idle";
        }
        return (mood, text);
    }

    private static string BuildSystemPrompt(PetConfig cfg, PetSummary pet, string? context)
    {
        var basePrompt = !string.IsNullOrWhiteSpace(cfg.SystemPrompt)
            ? cfg.SystemPrompt.Trim()
            : pet.Id == PetStore.BuiltinId
                ? GeminiMaidenPrompt
                : $"你是桌面宠物“{pet.DisplayName}”（{pet.Description}）。用简短活泼的 1~2 句话陪用户聊天。可在句首加 `[mood:idle|waving|jumping|running|review|waiting|failed]`。";

        if (string.IsNullOrWhiteSpace(context)) return basePrompt;
        var cleanCtx = new string(context.Where(c => !char.IsControl(c) || c == ' ').ToArray()).Trim();
        if (cleanCtx.Length > 240) cleanCtx = cleanCtx[..240];
        return $"{basePrompt}\n当前桌面状态参考：{cleanCtx}";
    }

    private static string? ExtractContent(string json)
    {
        try
        {
            using var doc = JsonDocument.Parse(json);
            if (!doc.RootElement.TryGetProperty("choices", out var choices) || choices.GetArrayLength() == 0) return null;
            var msg = choices[0].GetProperty("message");
            if (!msg.TryGetProperty("content", out var content)) return null;
            return content.ValueKind == JsonValueKind.String ? content.GetString() : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private void RecordTurn(string widgetKey, string user, string assistant)
    {
        lock (_historyGate)
        {
            if (_history.Count >= 24 && !_history.ContainsKey(widgetKey)) _history.Clear();
            var list = _history.GetOrAdd(widgetKey, _ => []);
            list.Add(("user", user));
            list.Add(("assistant", assistant));
            if (list.Count > 6) list.RemoveRange(0, list.Count - 6);
        }
    }

    internal static string Redact(string text, string? key) =>
        string.IsNullOrEmpty(key) ? text : text.Replace(key.Trim(), "[redacted]", StringComparison.Ordinal);
}
