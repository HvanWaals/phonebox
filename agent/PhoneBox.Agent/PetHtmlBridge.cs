using System.Collections.Concurrent;
using System.Text.Json;

namespace PhoneBox.Agent;

/// <summary>
/// Compiles a Desktop Pet (<c>pet</c>) widget into a self-contained <c>W.html</c> widget payload for already-installed
/// mobile PhoneBox apps that do not yet advertise <c>X-PhoneBox-Capabilities: pet</c>.
/// The output is deterministic for a given pet revision and options so the phone only rebuilds its grid on real changes.
/// </summary>
internal static class PetHtmlBridge
{
    private static readonly ConcurrentDictionary<string, string> DataUriCache = new(StringComparer.Ordinal);

    public static Dictionary<string, JsonElement> PublicOptions(WidgetConfig w, AgentConfig cfg, PetStore? pets)
    {
        var html = BuildHtml(w, cfg, pets);
        return new Dictionary<string, JsonElement>
        {
            ["html"] = JsonSerializer.SerializeToElement(html),
            ["transparent"] = JsonSerializer.SerializeToElement(false),
        };
    }

    public static string BuildHtml(WidgetConfig w, AgentConfig cfg, PetStore? pets)
    {
        var opts = w.Options;
        var optPetId = OptString(opts, "petId");
        var defaultPetId = string.IsNullOrWhiteSpace(cfg.Pet?.DefaultPetId) ? PetStore.BuiltinId : cfg.Pet.DefaultPetId.Trim();
        var requestedId = string.IsNullOrEmpty(optPetId) ? defaultPetId : optPetId;

        var summary = pets?.Find(requestedId) ?? PetStore.BuiltinSummary;
        var (dataUri, effectiveSummary) = ResolveSpritesheetDataUri(summary, pets);

        var roam = OptBool(opts, "roam", true);
        var reactAi = OptBool(opts, "reactAi", true);
        var showBubble = OptBool(opts, "showBubble", true);
        var allowChat = OptBool(opts, "allowChat", true);
        var scale = OptString(opts, "scale") is "compact" or "large" ? OptString(opts, "scale") : "normal";
        var lang = (cfg.Display?.Language ?? "auto").Trim();

        var configJson = JsonSerializer.Serialize(new
        {
            id = effectiveSummary.Id,
            name = effectiveSummary.DisplayName,
            rows = effectiveSummary.SpriteVersionNumber >= 2 ? 11 : 9,
            roam,
            reactAi,
            showBubble,
            allowChat,
            scale,
            lang,
            src = dataUri,
        });

        return HtmlTemplate.Replace("__PET_CFG_JSON__", configJson, StringComparison.Ordinal);
    }

    private static (string DataUri, PetSummary Summary) ResolveSpritesheetDataUri(PetSummary summary, PetStore? pets)
    {
        if (!summary.Builtin && pets is not null && pets.ReadSpritesheet(summary.Id) is { } custom)
        {
            var key = $"{summary.Id}:{custom.Rev}";
            var uri = DataUriCache.GetOrAdd(key, _ => $"data:{custom.ContentType};base64,{Convert.ToBase64String(custom.Bytes)}");
            return (uri, summary);
        }

        var builtinUri = DataUriCache.GetOrAdd("builtin:mobile:v60", _ =>
        {
            using var stream = AppPaths.Resource("www/pets/gemini-maiden/spritesheet-mobile.webp")
                ?? AppPaths.Resource("www/pets/gemini-maiden/spritesheet.webp");
            if (stream is null) return "";
            using var ms = new MemoryStream();
            stream.CopyTo(ms);
            return "data:image/webp;base64," + Convert.ToBase64String(ms.ToArray());
        });
        return (builtinUri, PetStore.BuiltinSummary);
    }

    private static string OptString(Dictionary<string, JsonElement>? opts, string key)
    {
        if (opts is null || !opts.TryGetValue(key, out var val) || val.ValueKind != JsonValueKind.String) return "";
        return (val.GetString() ?? "").Trim();
    }

    private static bool OptBool(Dictionary<string, JsonElement>? opts, string key, bool fallback)
    {
        if (opts is null || !opts.TryGetValue(key, out var val)) return fallback;
        return val.ValueKind switch
        {
            JsonValueKind.True => true,
            JsonValueKind.False => false,
            _ => fallback,
        };
    }

    private const string HtmlTemplate = """
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;user-select:none}
  html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Roboto,"Segoe UI",system-ui,sans-serif;color:#e2e8f0;background:transparent}
  .card{
    width:100%;height:100%;display:flex;flex-direction:column;gap:6px;padding:8px 10px;
    background:radial-gradient(120% 90% at 82% 10%,rgba(168,85,247,.18),transparent 60%),
               radial-gradient(100% 80% at 15% 15%,rgba(56,189,248,.15),transparent 55%),
               #121625;
  }
  .card.night{
    background:radial-gradient(120% 90% at 50% 10%,rgba(129,140,248,.24),transparent 65%),
               radial-gradient(90% 80% at 20% 80%,rgba(192,132,252,.14),transparent 60%),
               #0d1020;
  }
  .card.nap{
    background:radial-gradient(120% 90% at 50% 10%,rgba(99,102,241,.16),transparent 65%),
               #0a0d18;
  }
  .card.nap .stage{filter:brightness(.82) saturate(.92)}
  .head{display:flex;align-items:center;gap:6px;min-width:0;flex:none}
  .name{font-size:clamp(11px,7vh,15px);font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mood{font-size:clamp(9px,5.5vh,12px);color:#a5b4fc;background:rgba(99,102,241,.18);border:1px solid rgba(129,140,248,.32);border-radius:999px;padding:1px 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
  .badge{font-size:clamp(9px,5vh,11px);font-weight:600;color:#fde68a;background:rgba(245,158,11,.16);border:1px solid rgba(251,191,36,.35);border-radius:999px;padding:1px 6px;white-space:nowrap;font-variant-numeric:tabular-nums}
  .badge.combo{color:#f9a8d4;background:rgba(236,72,153,.18);border-color:rgba(244,114,182,.42)}
  .badge[hidden]{display:none}
  .bond{margin-inline-start:auto;font-size:clamp(10px,6vh,13px);font-weight:700;color:#f472b6;flex:none;font-variant-numeric:tabular-nums}
  .stage{
    position:relative;flex:1;min-height:0;border-radius:10px;overflow:hidden;
    background:linear-gradient(180deg,rgba(15,23,42,.34),rgba(30,27,75,.38));
    border:1px solid rgba(148,163,184,.16);
  }
  .card.shy .stage{box-shadow:inset 0 0 22px rgba(244,114,182,.22)}
  .stars{
    position:absolute;inset:0;pointer-events:none;opacity:.8;
    background-image:
      radial-gradient(1.5px 1.5px at 16% 24%,rgba(196,181,253,.8),transparent),
      radial-gradient(1.2px 1.2px at 78% 18%,rgba(125,211,252,.85),transparent),
      radial-gradient(1px 1px at 38% 14%,rgba(255,255,255,.7),transparent),
      radial-gradient(1.5px 1.5px at 88% 42%,rgba(216,180,254,.7),transparent),
      radial-gradient(1px 1px at 12% 62%,rgba(147,197,253,.6),transparent);
  }
  canvas{display:block;width:100%;height:100%;position:relative;z-index:1;cursor:pointer}
  .bubble{
    position:absolute;z-index:3;pointer-events:none;overflow:visible;
    filter:drop-shadow(0 4px 14px rgba(2,6,23,.46));
  }
  .bubble-svg{position:absolute;pointer-events:none;overflow:visible}
  .bubble-glow{fill:none;stroke:rgba(167,139,250,.18);stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
  .card.shy .bubble-glow{stroke:rgba(244,114,182,.28)}
  .bubble-body{fill:url(#bgGrad);stroke:url(#strokeGrad);stroke-width:1.45;stroke-linejoin:round;stroke-linecap:round}
  .bubble-text{
    position:relative;z-index:1;color:#f1f5f9;font-weight:500;
    font-size:clamp(10px,5.2vh,12px);line-height:1.38;
    text-shadow:0 1px 2px rgba(2,6,23,.35);
    word-break:break-word;overflow-wrap:anywhere;
    display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;
    -webkit-text-size-adjust:100%;text-size-adjust:100%;
  }
  .bubble[hidden]{display:none}
  .bubble.pop{animation:bpop .22s cubic-bezier(.22,1.25,.36,1)}
  @keyframes bpop{from{opacity:0;transform:scale(.84)}to{opacity:1;transform:scale(1)}}
  .fx{position:absolute;inset:0;pointer-events:none;z-index:4}
  .spark{position:absolute;font-size:14px;color:#f9a8d4;text-shadow:0 0 8px rgba(168,85,247,.85);animation:float 1s ease-out forwards}
  .lure,.snack{position:absolute;transform:translate(-50%,-50%);pointer-events:none;font-size:16px;line-height:1;filter:drop-shadow(0 0 6px rgba(196,181,253,.75))}
  .lure[hidden],.snack[hidden]{display:none}
  @keyframes float{0%{opacity:0;transform:translateY(4px) scale(.7)}25%{opacity:1;transform:translateY(-6px) scale(1.1)}100%{opacity:0;transform:translateY(-28px) scale(.9)}}
  .actions{display:flex;align-items:center;gap:5px;flex:none}
  .btn{
    flex:1;min-width:0;border:1px solid rgba(148,163,184,.24);background:rgba(255,255,255,.06);
    color:#f1f5f9;border-radius:8px;padding:4px 6px;font-size:clamp(10px,5.6vh,12px);
    font-weight:600;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  }
  .btn.ico{flex:none;padding:4px 7px;font-size:clamp(11px,6vh,13px)}
  .btn:active{transform:scale(.96);background:rgba(167,139,250,.22)}
  .btn[hidden]{display:none}
  .chat{display:flex;gap:5px;flex:none}
  .chat[hidden]{display:none}
  .inp{flex:1;min-width:0;border:1px solid rgba(148,163,184,.3);background:rgba(15,23,42,.55);color:#f8fafc;border-radius:8px;padding:4px 8px;font-size:12px;outline:none}
  .send{flex:none;border:1px solid rgba(167,139,250,.48);background:rgba(139,92,246,.32);color:#fff;border-radius:8px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer}
  @media (max-height:155px){.mood,.badge{display:none}.btn{padding:3px 4px}}
</style>
</head>
<body>
<div class="card" id="card">
  <div class="head"><span class="name" id="name"></span><span class="mood" id="mood"></span><span class="badge" id="focusBadge" hidden>🍅 25:00</span><span class="badge combo" id="comboBadge" hidden>Combo x1</span><span class="bond" id="bond">♥ 75</span></div>
  <div class="stage" id="stage"><div class="stars"></div><div class="bubble" id="bubble" hidden><svg class="bubble-svg" id="bubbleSvg" aria-hidden="true"><defs><linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0f172a" stop-opacity="0.90"/><stop offset="100%" stop-color="#1e1b4b" stop-opacity="0.92"/></linearGradient><linearGradient id="strokeGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#c4b5fd" stop-opacity="0.68"/><stop offset="50%" stop-color="#a78bfa" stop-opacity="0.54"/><stop offset="100%" stop-color="#7dd3fc" stop-opacity="0.50"/></linearGradient></defs><path class="bubble-glow" id="bubbleGlow"/><path class="bubble-body" id="bubbleBody"/></svg><div class="bubble-text" id="bubbleText"></div></div><canvas id="cv"></canvas><div class="fx" id="fx"><span class="snack" id="snackEl" hidden>🐟</span><span class="lure" id="lureEl" hidden>🪄</span></div></div>
  <div class="actions">
    <button type="button" class="btn" id="bPat"></button>
    <button type="button" class="btn" id="bScan"></button>
    <button type="button" class="btn" id="bPraise"></button>
    <button type="button" class="btn ico" id="bSnack">🐟</button>
    <button type="button" class="btn ico" id="bNap">💤</button>
    <button type="button" class="btn" id="bChat"></button>
  </div>
  <form class="chat" id="chatForm" hidden><input class="inp" id="chatInp" type="text" maxlength="240" autocomplete="off"><button class="send" id="chatSend" type="submit"></button></form>
</div>
<script>
(function () {
  var CFG = __PET_CFG_JSON__;
  var ROW = { idle: 0, 'running-right': 1, 'running-left': 2, waving: 3, jumping: 4, failed: 5, waiting: 6, running: 7, review: 8, sleeping: 6, waking: 3, stargaze: 6, music: 3, peek: 8, poke: 6, focus: 0 };
  var ACT60 = { idle: 0, 'running-right': 1, 'running-left': 2, waving: 3, jumping: 4, failed: 5, waiting: 6, running: 7, review: 8, gaze: 9, sleepEnter: 10, sleepLoop: 11, sleepWake: 12, stargaze: 13 };
  var COLS = 8;
  var lang = CFG.lang && CFG.lang !== 'auto' ? CFG.lang : (navigator.language || 'en');
  var zh = /^zh/i.test(lang);

  var card = document.getElementById('card');
  var nameEl = document.getElementById('name');
  var moodEl = document.getElementById('mood');
  var focusBadge = document.getElementById('focusBadge');
  var comboBadge = document.getElementById('comboBadge');
  var bondEl = document.getElementById('bond');
  var stage = document.getElementById('stage');
  var bubble = document.getElementById('bubble');
  var bubbleSvg = document.getElementById('bubbleSvg');
  var bubbleGlow = document.getElementById('bubbleGlow');
  var bubbleBody = document.getElementById('bubbleBody');
  var bubbleText = document.getElementById('bubbleText');
  var cv = document.getElementById('cv');
  var fx = document.getElementById('fx');
  var snackEl = document.getElementById('snackEl');
  var lureEl = document.getElementById('lureEl');
  var bPat = document.getElementById('bPat');
  var bScan = document.getElementById('bScan');
  var bPraise = document.getElementById('bPraise');
  var bSnack = document.getElementById('bSnack');
  var bNap = document.getElementById('bNap');
  var bChat = document.getElementById('bChat');
  var chatForm = document.getElementById('chatForm');
  var chatInp = document.getElementById('chatInp');
  var chatSend = document.getElementById('chatSend');

  nameEl.textContent = CFG.name || 'Gemini娘';
  bPat.textContent = zh ? '摸摸头' : 'Pat';
  bScan.textContent = zh ? '观测' : 'Scan';
  bPraise.textContent = zh ? '夸夸' : 'Praise';
  bSnack.title = zh ? '投喂小鱼干' : 'Feed snack';
  bNap.title = zh ? '哄睡 / 唤醒' : 'Sleep / Wake';
  moodEl.title = zh ? '点击切换 25 分钟专注伴学' : 'Click to toggle 25m focus companion';
  bChat.textContent = zh ? '聊天' : 'Chat';
  bChat.hidden = !CFG.allowChat;
  chatInp.placeholder = zh ? '和你的桌宠说点什么…' : 'Say something to your pet…';
  chatSend.textContent = zh ? '发送' : 'Send';

  var pcState = null;
  var workState = null;
  var weatherState = null;
  var affection = 75;
  var animState = 'idle';
  var overrideKind = '';
  var overrideUntil = 0;
  var overrideSec = 0;
  var lastInteraction = Date.now();
  var roamX = 0;
  var roamDir = 1;
  var roamUntil = Date.now() + 4000;
  var roamWalking = false;
  var patrolPeekUntil = 0;
  var gazeIdx = null;
  var smoothGazeIdx = 30;
  var gazeUntil = 0;
  var wandActive = false;
  var wandX = 0.5;
  var wandY = 0.38;
  var prevBusy = 0;
  var lastNightAt = 0;
  var lastHotAt = 0;
  var lastAiAt = 0;
  var lastMusicAt = 0;
  var lastRainAt = 0;
  var lastNeglectAt = 0;
  var bubbleTimer = 0;
  var frameTick = 0;
  var lastFrameAt = 0;
  var legacyLastStep = 0;
  var animSec = 0;
  var atlas = null;
  var comboCount = 0;
  var lastPatAt = 0;
  var sleepPhase = 'none';
  var sleepPhaseSec = 0;
  var snack = { active: false, phase: 'drop', x: 0.72, y: 0.10, vy: 0, timer: 0 };
  var focusActive = false;
  var focusSec = 25 * 60;
  var focusAcc = 0;
  var lastFxSec = 0;

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function isLateNight(d) { var h = d.getHours(), m = d.getMinutes(); return h < 5 || (h === 23 && m >= 30); }

  function labels() {
    if (CFG.id === 'gemini-maiden') {
      return zh ? {
        greet: ['哼哼，你终于点开屏幕啦？这片桌面领地本小姐可是一直帮你看着的。', '双子星海系统待命中——左眼负责盯 Bug，右眼负责看你今天有没有偷懒哦。'],
        aiBusy: ['左眼扫描中……第 42 行的括号可别漏掉了哦，这种低级失误我 0.01 秒就能揪出来！', '检测到 AI 正在高速运转，本小姐也在帮你盯着数据流呢。'],
        aiDone: ['哼哼，搞定！消耗了本小姐宝贵的算力，今天必须允许我在任务栏最显眼的位置多躺十分钟！', '完美收工！还不快夸夸我？尾巴都快翘到星海里去了呢。'],
        aiWait: ['喂，有操作在等你确认权限哦！别光顾着发呆，我的紫瞳都快等困啦。'],
        hotLoad: ['呜……散热风扇都要转不过来了！你到底同时开了多少个进程呀？！'],
        neglect: ['……喂。我只是在巡视领地，顺便确认某人的鼠标是不是坏掉了——怎么点来点去就是点不到我头上来呢？'],
        night: ['已经这么晚了哦，后台时钟都在提醒进入休眠模式了，你一个碳基生物怎么比电子宠物还能熬呀？'],
        pat: ['……谁、谁吃醋了啊！只是毛有点乱了需要你顺一下而已。再多摸两下……嗯，勉强原谅你了喵。', '唔……头顶的呆毛都被你揉翘起来了啦！手感还算过关，准许你再摸一下喵。'],
        combo: ['呼噜噜……连摸这么多下都要被摸融化了啦……不许停喵♥'],
        scan: function (cpu, ram, prev, next) { return '左眼扫描 CPU ' + cpu + '% · 内存 ' + ram + '%；右眼观测心情指数 ' + prev + ' 分——发动“星空猫猫治愈术”，现在涨到 ' + next + ' 分了吧？'; },
        praise: ['突、突然说什么呢！这种话不要毫无预警地直接说出来啊，我的散热风扇都要转不过来了……', '……哼，算你有眼光！以后换壁纸记得多挑带星星的深色系，才配得上本小姐的配色喵！'],
        music: ['这首旋律很上头嘛♪ 本小姐的尾巴已经自动同步 BPM 啦！'],
        stargaze: ['外面在下雨呢，不过在双子星海里，每一滴雨都会变成亮晶晶的流星屑哦。'],
        snack: ['哇——是特调星海风味小鱼干！本小姐勉为其难、全部笑纳咯喵♪'],
        sleep: ['哈啊……有点困了呢。让我蜷在地板上打个小盹……有急事再点我叫醒哦……Zzz'],
        wake: ['唔嗯……伸个大懒腰~ 刚刚蜷在地板上睡得好香喵！'],
        poke: ['干嘛一直戳本小姐呀！再戳的话……再戳我就真的要把光标咬住咯！'],
        focus: ['25 分钟专注协定生效！我负责安静守护领地、挡掉分心杂音，冲呀！'],
        mood: { idle: '星海待机', running: '算力扫描', review: '异色瞳观测', waiting: '等你回应', jumping: '得意雀跃', waving: '害羞挥手', failed: '风扇过载', music: '听歌律动', stargaze: '听雨观星', sleeping: '蜷缩安睡', waking: '伸懒腰苏醒', patrol: '巡视领地', snack: '追逐零食', poke: '鼓脸抗议', focus: '专注守望', peek: '贴屏端详' }
      } : {
        greet: ['Hmph, finally checking in? I have been guarding your desktop territory.', 'Starlight Twin mode online — blue eye scans bugs, violet eye watches your mood.'],
        aiBusy: ['Left eye scanning the data stream... watch that closing parenthesis on line 42!'],
        aiDone: ['Nailed it! Let me nap on the brightest spot of your taskbar for ten minutes.'],
        aiWait: ['Hey! An AI approval is waiting for you!'],
        hotLoad: ['Whoa... my cooling fans are spinning out!'],
        neglect: ['...Hey. I am only patrolling my territory and wondering why nobody patted my head yet.'],
        night: ['It is getting late — leave me here to zone out with you for five minutes, then rest your eyes.'],
        pat: ['...W-Who is jealous?! My hair just needed smoothing! Fine, forgiven, nya.'],
        combo: ['Purrr... so many pats in a row, I am melting into starlight... do not stop, nya♥'],
        scan: function (cpu, ram, prev, next) { return 'Blue eye: CPU ' + cpu + '% · RAM ' + ram + '%. Violet eye: mood ' + prev + ' -> ' + next + '!'; },
        praise: ['W-What are you saying out of nowhere?! My cooling fans are overheating!'],
        music: ['This beat is catchy♪ My tail already synced to the BPM!'],
        stargaze: ['Raindrops outside turn into starlight dust inside the twin constellation~'],
        snack: ['Starlight dried fish! Crunch crunch... energy restored, nya♪'],
        sleep: ['Yawn... curling up on the floor for a quick catnap... tap me if you need anything... Zzz'],
        wake: ['Mmh... big stretch! That floor nap felt surprisingly cozy, nya!'],
        poke: ['Hey, stop poking me so much or I will bite your cursor💢'],
        focus: ['25-minute focus pact active! I will guard your desk quietly.'],
        mood: { idle: 'Starlight Idle', running: 'Computing', review: 'Twin-Eye Scan', waiting: 'Waiting', jumping: 'Proud Hop', waving: 'Blushing', failed: 'Overheated', music: 'Grooving', stargaze: 'Stargazing', sleeping: 'Curled Nap', waking: 'Stretching Awake', patrol: 'Patrolling', snack: 'Snack Chase', poke: 'Pouting', focus: 'Focus Watch', peek: 'Inspecting' }
      };
    }
    var n = CFG.name || CFG.id;
    return zh ? {
      greet: [n + ' 精神满满地向你挥挥手！'], aiBusy: [n + ' 正在盯着当前 AI 任务进度。'],
      aiDone: ['任务完成！' + n + ' 开心地跳了起来！'], aiWait: ['有任务在等待你的确认哦。'],
      hotLoad: ['电脑负载有点高，注意散热哦！'], neglect: [n + ' 在屏幕里悄悄踱步等你互动~'],
      night: ['夜深了，' + n + ' 陪你一起早点休息吧。'], pat: [n + ' 眯起眼睛开心地蹭了蹭你的指尖！'],
      combo: [n + ' 被你顺毛顺得超满足~'],
      scan: function (cpu, ram, prev, next) { return 'CPU ' + cpu + '% · 内存 ' + ram + '% · 亲密度 ' + next; },
      praise: [n + ' 收到你的夸奖开心得转了个圈！'],
      music: [n + ' 跟着旋律摇摆了起来♪'], stargaze: [n + ' 正在静静看着窗外的星雨~'],
      snack: [n + ' 开心接住了小鱼干！'], sleep: [n + ' 蜷缩躺下打个小盹……Zzz'],
      wake: [n + ' 伸了个懒腰醒过来啦！'], poke: [n + ' 鼓起脸表示抗议💢'], focus: [n + ' 正在安静陪你专注倒计时~'],
      mood: { idle: '待机中', running: '忙碌中', review: '观察中', waiting: '等待中', jumping: '雀跃', waving: '打招呼', failed: '负载过高', music: '听歌中', stargaze: '观星中', sleeping: '安睡中', waking: '苏醒中', patrol: '踱步中', snack: '吃零食', poke: '抗议中', focus: '专注中', peek: '观察中' }
    } : {
      greet: [n + ' waves cheerfully!'], aiBusy: [n + ' is watching your active AI task.'],
      aiDone: ['Done! ' + n + ' hops happily!'], aiWait: ['Waiting for your approval.'],
      hotLoad: ['PC load is high right now!'], neglect: [n + ' is strolling around waiting for a pat.'],
      night: ['Getting late — ' + n + ' is keeping you company.'], pat: [n + ' leans into your headpat!'],
      combo: [n + ' purrs happily!'],
      scan: function (cpu, ram, prev, next) { return 'CPU ' + cpu + '% · RAM ' + ram + '% · Bond ' + next; },
      praise: [n + ' beams at your compliment!'],
      music: [n + ' sways with the beat♪'], stargaze: [n + ' watches the stars softly~'],
      snack: [n + ' caught the snack happily!'], sleep: [n + ' curls up for a nap... Zzz'],
      wake: [n + ' stretches awake!'], poke: [n + ' pouts in protest💢'], focus: [n + ' keeps focus watch.'],
      mood: { idle: 'Idle', running: 'Busy', review: 'Inspecting', waiting: 'Waiting', jumping: 'Happy', waving: 'Waving', failed: 'High Load', music: 'Grooving', stargaze: 'Stargazing', sleeping: 'Sleeping', waking: 'Waking', patrol: 'Patrol', snack: 'Snack', poke: 'Pouting', focus: 'Focus', peek: 'Inspecting' }
    };
  }

  function petCssBox(rect) {
    var scaleFactor = CFG.scale === 'compact' ? 0.74 : CFG.scale === 'large' ? 0.94 : 0.86;
    var cellAspect = atlas ? (atlas.cellW / atlas.cellH) : (84 / 92);
    var targetH = rect.height * scaleFactor;
    var targetW = targetH * cellAspect;
    var drawW = Math.min(rect.width * 0.72, targetW);
    var drawH = drawW / cellAspect;
    var maxOffset = Math.max(0, (rect.width - drawW) * 0.36);
    var dx = (rect.width - drawW) * 0.5 + roamX * maxOffset;
    var dy = rect.height - drawH - 2;
    return { x: dx, y: dy, w: drawW, h: drawH };
  }

  function buildBubblePath(bw, bh, side, relTailX, relTailY, pad) {
    var x0 = pad, y0 = pad, x1 = pad + bw, y1 = pad + bh;
    var r = clamp(Math.min(bw, bh) * 0.26, 9, 13);
    var bow = clamp(Math.min(bw, bh) * 0.02, 1.0, 2.2);
    var tailLen = 10;
    var outTipX = pad + bw * 0.5, outTipY = pad + bh * 0.5;

    var d = 'M ' + (x0 + r).toFixed(1) + ' ' + y0.toFixed(1);
    d += ' Q ' + (x0 + bw * 0.5).toFixed(1) + ' ' + (y0 - bow).toFixed(1) + ' ' + (x1 - r).toFixed(1) + ' ' + y0.toFixed(1);
    d += ' Q ' + x1.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + x1.toFixed(1) + ' ' + (y0 + r).toFixed(1);

    if (side === 'left') {
      var vSpreadL = Math.min(6, Math.max(3, (y1 - y0 - 2 * r) * 0.45));
      var baseYL = y1 - r - vSpreadL <= y0 + r + vSpreadL ? (y0 + y1) * 0.5 : clamp(pad + relTailY, y0 + r + vSpreadL, y1 - r - vSpreadL);
      var t1L = Math.max(y0 + r, baseYL - vSpreadL);
      var t2L = Math.min(y1 - r, baseYL + vSpreadL);
      var tipXL = x1 + tailLen;
      var tipYL = clamp(pad + relTailY, baseYL - 7, baseYL + 7);
      outTipX = tipXL; outTipY = tipYL;
      d += ' L ' + x1.toFixed(1) + ' ' + t1L.toFixed(1);
      d += ' Q ' + (x1 + tailLen * 0.52).toFixed(1) + ' ' + (t1L + 1).toFixed(1) + ' ' + tipXL.toFixed(1) + ' ' + tipYL.toFixed(1);
      d += ' Q ' + (x1 + tailLen * 0.48).toFixed(1) + ' ' + (t2L + 1).toFixed(1) + ' ' + x1.toFixed(1) + ' ' + t2L.toFixed(1);
      d += ' L ' + x1.toFixed(1) + ' ' + (y1 - r).toFixed(1);
    } else {
      d += ' Q ' + (x1 + bow).toFixed(1) + ' ' + (y0 + bh * 0.5).toFixed(1) + ' ' + x1.toFixed(1) + ' ' + (y1 - r).toFixed(1);
    }
    d += ' Q ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' ' + (x1 - r).toFixed(1) + ' ' + y1.toFixed(1);

    if (side === 'top') {
      var hSpread = Math.min(7, Math.max(3.5, (x1 - x0 - 2 * r) * 0.4));
      var baseX = x1 - r - hSpread <= x0 + r + hSpread ? (x0 + x1) * 0.5 : clamp(pad + relTailX, x0 + r + hSpread, x1 - r - hSpread);
      var tR = Math.min(x1 - r, baseX + hSpread);
      var tL = Math.max(x0 + r, baseX - hSpread);
      var tipXT = clamp(pad + relTailX, baseX - 7, baseX + 7);
      var tipYT = y1 + tailLen;
      outTipX = tipXT; outTipY = tipYT;
      d += ' L ' + tR.toFixed(1) + ' ' + y1.toFixed(1);
      d += ' Q ' + (tR + (tipXT - tR) * 0.45).toFixed(1) + ' ' + (y1 + tailLen * 0.55).toFixed(1) + ' ' + tipXT.toFixed(1) + ' ' + tipYT.toFixed(1);
      d += ' Q ' + (tL + (tipXT - tL) * 0.45).toFixed(1) + ' ' + (y1 + tailLen * 0.48).toFixed(1) + ' ' + tL.toFixed(1) + ' ' + y1.toFixed(1);
      d += ' L ' + (x0 + r).toFixed(1) + ' ' + y1.toFixed(1);
    } else {
      d += ' Q ' + (x0 + bw * 0.5).toFixed(1) + ' ' + (y1 + bow).toFixed(1) + ' ' + (x0 + r).toFixed(1) + ' ' + y1.toFixed(1);
    }
    d += ' Q ' + x0.toFixed(1) + ' ' + y1.toFixed(1) + ' ' + x0.toFixed(1) + ' ' + (y1 - r).toFixed(1);

    if (side === 'right') {
      var vSpreadR = Math.min(6, Math.max(3, (y1 - y0 - 2 * r) * 0.45));
      var baseYR = y1 - r - vSpreadR <= y0 + r + vSpreadR ? (y0 + y1) * 0.5 : clamp(pad + relTailY, y0 + r + vSpreadR, y1 - r - vSpreadR);
      var tB = Math.min(y1 - r, baseYR + vSpreadR);
      var tT = Math.max(y0 + r, baseYR - vSpreadR);
      var tipXR = x0 - tailLen;
      var tipYR = clamp(pad + relTailY, baseYR - 7, baseYR + 7);
      outTipX = tipXR; outTipY = tipYR;
      d += ' L ' + x0.toFixed(1) + ' ' + tB.toFixed(1);
      d += ' Q ' + (x0 - tailLen * 0.52).toFixed(1) + ' ' + (tB + 1).toFixed(1) + ' ' + tipXR.toFixed(1) + ' ' + tipYR.toFixed(1);
      d += ' Q ' + (x0 - tailLen * 0.48).toFixed(1) + ' ' + (tT + 1).toFixed(1) + ' ' + x0.toFixed(1) + ' ' + tT.toFixed(1);
      d += ' L ' + x0.toFixed(1) + ' ' + (y0 + r).toFixed(1);
    } else {
      d += ' Q ' + (x0 - bow).toFixed(1) + ' ' + (y0 + bh * 0.5).toFixed(1) + ' ' + x0.toFixed(1) + ' ' + (y0 + r).toFixed(1);
    }
    d += ' Q ' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + (x0 + r).toFixed(1) + ' ' + y0.toFixed(1) + ' Z';
    return { d: d, tipX: outTipX - pad, tipY: outTipY - pad };
  }

  function layoutBubble() {
    var rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var W = rect.width, H = rect.height;
    var pet = petCssBox(rect);
    var headLeft = pet.x + pet.w * 0.24;
    var headRight = pet.x + pet.w * 0.76;
    var headX = pet.x + pet.w * 0.5;
    var curled = sleepPhase === 'entering' || sleepPhase === 'loop';
    var headY = pet.y + pet.h * (curled ? 0.60 : 0.30);

    var rightAvail = W - headRight - 8;
    var leftAvail = headLeft - 8;
    var side = Math.max(rightAvail, leftAvail) >= 96 ? (rightAvail >= leftAvail ? 'right' : 'left') : 'top';
    var maxW;
    if (side === 'top') {
      maxW = clamp(W - 14, 92, 240);
    } else {
      var sideAvail = side === 'right' ? rightAvail : leftAvail;
      maxW = clamp(Math.max(sideAvail, Math.min(W * 0.52, sideAvail + pet.w * 0.14)), 92, Math.min(236, W - 14));
    }

    var padX = 12, padY = 9;
    var maxH = side === 'top' ? Math.max(48, Math.floor(H * 0.54)) : Math.max(52, Math.floor(H - 12));
    var lh = parseFloat(window.getComputedStyle(bubbleText).lineHeight) || 15.5;
    var maxLines = clamp(Math.floor((maxH - padY * 2 + 2) / lh), 2, 6);
    bubbleText.style.webkitLineClamp = String(maxLines);

    bubble.style.visibility = 'hidden';
    bubble.hidden = false;
    bubble.style.left = '0px';
    bubble.style.top = '0px';
    bubble.style.width = 'auto';
    bubble.style.height = 'auto';
    bubble.style.padding = '0px';
    bubbleText.style.maxWidth = Math.max(60, Math.floor(maxW - padX * 2)) + 'px';
    var rawTw = bubbleText.getBoundingClientRect().width;
    var bw = clamp(Math.ceil(rawTw) + padX * 2 + 4, 68, Math.max(68, Math.floor(maxW)));

    bubble.style.width = bw + 'px';
    bubble.style.height = 'auto';
    bubble.style.padding = padY + 'px ' + padX + 'px';
    bubbleText.style.maxWidth = 'none';
    var bh = Math.max(34, Math.ceil(bubble.getBoundingClientRect().height) + 1);
    bubble.style.height = bh + 'px';

    var bx, by, tailX, tailY;
    if (side === 'right') {
      bx = clamp(Math.round(headRight + 6), 6, Math.max(6, Math.round(W - bw - 6)));
      by = clamp(Math.round(headY - bh * 0.46), 6, Math.max(6, Math.round(H - bh - 6)));
      tailX = bx - 9;
      tailY = clamp(headY, by + 10, by + bh - 8);
    } else if (side === 'left') {
      bx = clamp(Math.round(headLeft - 6 - bw), 6, Math.max(6, Math.round(W - bw - 6)));
      by = clamp(Math.round(headY - bh * 0.46), 6, Math.max(6, Math.round(H - bh - 6)));
      tailX = bx + bw + 9;
      tailY = clamp(headY, by + 10, by + bh - 8);
    } else {
      bx = clamp(Math.round((W - bw) * (roamX >= 0 ? 0.35 : 0.65)), 6, Math.max(6, Math.round(W - bw - 6)));
      by = 6;
      tailX = clamp(headX, bx + 12, bx + bw - 12);
      tailY = by + bh + 9;
    }

    var pad = 18;
    var geom = buildBubblePath(bw, bh, side, tailX - bx, tailY - by, pad);
    bubble.style.left = bx + 'px';
    bubble.style.top = by + 'px';
    bubble.style.transformOrigin = Math.round(geom.tipX) + 'px ' + Math.round(geom.tipY) + 'px';

    bubbleSvg.style.left = (-pad) + 'px';
    bubbleSvg.style.top = (-pad) + 'px';
    bubbleSvg.setAttribute('width', String(bw + pad * 2));
    bubbleSvg.setAttribute('height', String(bh + pad * 2));
    bubbleSvg.setAttribute('viewBox', '0 0 ' + (bw + pad * 2) + ' ' + (bh + pad * 2));
    bubbleGlow.setAttribute('d', geom.d);
    bubbleBody.setAttribute('d', geom.d);
    bubble.style.visibility = '';
  }

  function say(text, ms) {
    if (!CFG.showBubble || !text) { bubble.hidden = true; return; }
    bubble.classList.remove('pop');
    bubbleText.textContent = text;
    void bubble.offsetWidth;
    layoutBubble();
    void bubble.offsetWidth;
    bubble.classList.add('pop');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.hidden = true; }, ms || 7000);
  }

  function spawnFx(syms, yPct) {
    var rect = stage.getBoundingClientRect();
    var pet = rect.width ? petCssBox(rect) : null;
    var baseLeft = pet && rect.width ? ((pet.x + pet.w * 0.5) / rect.width) * 100 : 50;
    for (var i = 0; i < syms.length; i++) {
      var s = document.createElement('span');
      s.className = 'spark';
      s.textContent = syms[i];
      s.style.left = clamp(baseLeft + Math.random() * 14 - 7, 8, 92) + '%';
      s.style.top = clamp((yPct || 34) + Math.random() * 14 - 7, 10, 86) + '%';
      s.style.animationDelay = (i * 70) + 'ms';
      fx.appendChild(s);
      (function (el) { setTimeout(function () { el.remove(); }, 1100); })(s);
    }
  }

  function updateBond(delta) {
    affection = clamp(affection + delta, 0, 100);
    bondEl.textContent = '♥ ' + affection;
  }

  function refreshMood() {
    var l = labels().mood;
    var k = animState;
    if (sleepPhase === 'entering' || sleepPhase === 'loop') k = 'sleeping';
    else if (sleepPhase === 'waking') k = 'waking';
    else if (snack.active) k = 'snack';
    else if (overrideKind) k = overrideKind;
    else if (animState === 'idle' && roamWalking) k = 'patrol';
    else if (animState === 'idle' && focusActive) k = 'focus';
    else if (animState === 'running-left' || animState === 'running-right') k = 'running';
    moodEl.textContent = l[k] || l.idle;
    card.classList.toggle('shy', animState === 'waving' || overrideKind === 'praise');
    card.classList.toggle('nap', sleepPhase === 'entering' || sleepPhase === 'loop');
    card.classList.toggle('night', isLateNight(new Date()));
  }

  function setOverride(st, ms, kind) {
    animState = st;
    overrideKind = kind || '';
    overrideSec = 0;
    overrideUntil = Date.now() + ms;
    frameTick = 0;
    refreshMood();
  }

  function enterSleep(silent) {
    if (sleepPhase === 'entering' || sleepPhase === 'loop') return;
    snack.active = false;
    snackEl.hidden = true;
    roamWalking = false;
    overrideUntil = 0;
    overrideKind = '';
    sleepPhase = 'entering';
    sleepPhaseSec = 0;
    animState = 'sleeping';
    refreshMood();
    if (!silent) { spawnFx(['Zzz'], 50); say(pick(labels().sleep), 7500); }
  }

  function wakeFromSleep(silent) {
    if (sleepPhase !== 'entering' && sleepPhase !== 'loop') return;
    sleepPhase = 'waking';
    sleepPhaseSec = 0;
    animState = 'waking';
    refreshMood();
    if (!silent) { spawnFx(['✦', '♥'], 48); say(pick(labels().wake), 6500); }
  }

  function toggleFocus(silent) {
    focusActive = !focusActive;
    if (focusActive) {
      focusSec = 25 * 60; focusAcc = 0;
      focusBadge.textContent = '🍅 25:00';
      focusBadge.hidden = false;
      if (!silent) { spawnFx(['✦'], 32); say(pick(labels().focus), 6500); }
    } else {
      focusBadge.hidden = true;
    }
    refreshMood();
  }

  function pokeTsundere() {
    comboCount = 0;
    comboBadge.hidden = true;
    roamWalking = false;
    setOverride('poke', 2600, 'poke');
    spawnFx(['💢'], 24);
    say(pick(labels().poke), 6500);
  }

  function doPat(fromCanvas) {
    var nowMs = Date.now();
    lastInteraction = nowMs;
    gazeUntil = 0;
    if (sleepPhase === 'entering' || sleepPhase === 'loop') { updateBond(1); wakeFromSleep(false); return; }
    if (sleepPhase === 'waking') return;
    comboCount = (nowMs - lastPatAt < 2600) ? comboCount + 1 : 1;
    lastPatAt = nowMs;
    if (fromCanvas === true && comboCount >= 5) { updateBond(1); pokeTsundere(); return; }
    if (comboCount >= 2) { comboBadge.textContent = 'Combo x' + comboCount; comboBadge.hidden = false; } else { comboBadge.hidden = true; }
    updateBond(2);
    if (comboCount >= 3) {
      setOverride('review', 3000, 'combo');
      spawnFx(['♥', '♥', '✦', '✧']);
      say(pick(labels().combo), 6500);
    } else {
      setOverride(Math.random() < 0.3 ? 'jumping' : 'waving', 2800, 'pat');
      spawnFx(['✦', '♥', '✧']);
      say(pick(labels().pat), 6500);
    }
  }

  function doScan() {
    lastInteraction = Date.now();
    gazeUntil = 0;
    if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(true);
    var cpu = Math.round((pcState && pcState.cpu) || 0);
    var ram = pcState && pcState.ramTotalGb ? Math.round((pcState.ramUsedGb / pcState.ramTotalGb) * 100) : 0;
    var prev = affection;
    updateBond(1);
    setOverride('review', 3600, 'scan');
    spawnFx(['✦', '◈']);
    say(labels().scan(cpu, ram, prev, affection), 7500);
  }

  function doPraise() {
    lastInteraction = Date.now();
    gazeUntil = 0;
    if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(true);
    updateBond(3);
    setOverride('waving', 3400, 'praise');
    spawnFx(['♥', '✦', '♥']);
    say(pick(labels().praise), 7000);
  }

  function doSnack() {
    lastInteraction = Date.now();
    gazeUntil = 0;
    if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(true);
    snack = { active: true, phase: 'drop', x: roamX >= 0 ? 0.24 : 0.76, y: 0.10, vy: 0, timer: 0 };
    snackEl.style.left = (snack.x * 100) + '%';
    snackEl.style.top = (snack.y * 100) + '%';
    snackEl.hidden = false;
    overrideUntil = 0;
    overrideKind = '';
    updateBond(2);
    refreshMood();
    say(pick(labels().snack), 6500);
  }

  function doNapToggle() {
    lastInteraction = Date.now();
    gazeUntil = 0;
    if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(false);
    else enterSleep(false);
  }

  function replyFor(text) {
    var s = text.trim(), lo = s.toLowerCase();
    var cpu = Math.round((pcState && pcState.cpu) || 0);
    var ram = pcState && pcState.ramTotalGb ? Math.round((pcState.ramUsedGb / pcState.ramTotalGb) * 100) : 0;
    if (/(鱼|小鱼干|投喂|零食|fish|snack|feed)/.test(lo)) return { action: 'snack', mood: 'jumping', reply: zh ? '哇——是特调星海风味小鱼干！本小姐勉为其难、全部笑纳咯喵♪' : 'Starlight dried fish! Crunch crunch... energy restored, nya♪' };
    if ((sleepPhase === 'entering' || sleepPhase === 'loop') && /(醒|起床|起来|wake)/.test(lo)) return { action: 'wake', mood: 'waking', reply: zh ? '唔嗯……伸个大懒腰~ 刚刚蜷在地板上睡得好香喵！' : 'Mmh... big stretch! That floor nap felt cozy, nya!' };
    if (/(休眠|午睡|去睡|睡觉|晚安|打盹|nap|goodnight)/.test(lo)) return { action: 'sleep', mood: 'sleeping', reply: zh ? '哈啊……那我先蜷在地板上打个小盹咯，有事再点我叫醒……Zzz' : 'Yawn... curling up on the floor for a quick nap... Zzz' };
    if (/(专注|番茄|focus|pomodoro)/.test(lo)) return { action: 'focus', mood: 'focus', reply: zh ? '25 分钟专注协定生效！我负责安静守护领地、挡掉分心杂音，冲呀！' : '25-minute focus pact active!' };
    if (/(雨|观星|星星|流星|rain|stargaze|meteor)/.test(lo)) return { action: 'stargaze', mood: 'stargaze', reply: zh ? '在双子星海里，每一滴雨都会变成亮晶晶的流星屑哦~' : 'Every raindrop turns into stardust~' };
    if (/(戳|咬|抗议|poke)/.test(lo)) return { action: 'poke', mood: 'poke', reply: zh ? '干嘛一直戳本小姐呀！再戳我就真的要把光标咬住咯💢' : 'Stop poking me or I will bite your cursor💢' };
    if (CFG.id !== 'gemini-maiden') {
      return { mood: 'jumping', reply: zh ? (CFG.name + ' 听到了“' + s.slice(0, 18) + '”，开心地挥了挥手！') : (CFG.name + ' heard you and waved happily!') };
    }
    if (/(bug|报错|error|代码|code|fix|debug|卡|慢)/.test(lo)) {
      return { mood: 'review', reply: zh ? '哼哼，把报错交给我左眼吧——先检查括号和拼写，本小姐 0.01 秒就能扫出来！' : 'Leave that bug to my blue eye — check brackets and typos first!' };
    }
    if (/(好看|可爱|漂亮|喜欢|厉害|聪明|棒|cute|pretty|smart|love|best)/.test(lo)) {
      return { mood: 'waving', reply: zh ? '突、突然这么直球地夸我干嘛！散热风扇都要转不过来了……勉强收下啦喵！' : 'D-Do not compliment me like that! My cooling fans are spinning overtime, nya!' };
    }
    if (/(困|睡|累|sleep|tired|bed)/.test(lo)) {
      return { mood: 'waiting', reply: zh ? '那就留我陪你发五分钟呆吧，不过说好了，五分钟一到必须乖乖闭眼哦。' : 'Zone out with me for five minutes, then promise you will rest your eyes.' };
    }
    if (/(瞳|眼睛|心情|状态|扫描|eye|mood|status|scan)/.test(lo)) {
      return { mood: 'review', reply: zh ? '蓝瞳扫描 CPU ' + cpu + '% · 内存 ' + ram + '%；紫瞳观测你的心情指数 ' + affection + ' 分，正在充能中！' : 'Blue eye: CPU ' + cpu + '% · RAM ' + ram + '%. Violet eye reads mood ' + affection + '/100!' };
    }
    if (/(摸|抱|蹭|猫|喵|pat|pet|cat|meow)/.test(lo)) {
      return { mood: 'jumping', reply: zh ? '才不是特意凑过来给你摸的呢……再顺两下毛就勉强原谅你了喵。' : 'I did not lean closer on purpose... two more pats and I forgive you, nya.' };
    }
    return { mood: 'waving', reply: zh ? '收到信号“' + s.slice(0, 18) + '”！双子星海核心随时在线陪你聊天哦。' : 'Signal received: "' + s.slice(0, 18) + '". Starlight twin core is online!' };
  }

  cv.addEventListener('click', function () { doPat(true); });
  moodEl.addEventListener('click', function () { toggleFocus(false); });
  bPat.addEventListener('click', function () { doPat(false); });
  bScan.addEventListener('click', doScan);
  bPraise.addEventListener('click', doPraise);
  bSnack.addEventListener('click', doSnack);
  bNap.addEventListener('click', doNapToggle);
  bChat.addEventListener('click', function () {
    chatForm.hidden = !chatForm.hidden;
    if (!bubble.hidden) requestAnimationFrame(layoutBubble);
    if (!chatForm.hidden) setTimeout(function () { chatInp.focus(); }, 40);
  });
  chatForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var txt = chatInp.value.trim();
    if (!txt) return;
    chatInp.value = '';
    lastInteraction = Date.now();
    var r = replyFor(txt);
    updateBond(1);
    if (r.action === 'snack') { doSnack(); say(r.reply, 8500); }
    else if (r.action === 'sleep') { enterSleep(true); say(r.reply, 8500); }
    else if (r.action === 'wake') { wakeFromSleep(true); say(r.reply, 8500); }
    else if (r.action === 'focus') { if (!focusActive) toggleFocus(true); say(r.reply, 8500); }
    else if (r.action === 'poke') { pokeTsundere(); say(r.reply, 8500); }
    else { if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(true); setOverride(r.mood, 3800, r.action); spawnFx(['✦']); say(r.reply, 8500); }
  });

  function updatePointer(clientX, clientY) {
    if (!atlas || atlas.rows < 11) return;
    var rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var pet = petCssBox(rect);
    var cx = rect.left + pet.x + pet.w * 0.5, cy = rect.top + pet.y + pet.h * 0.52;
    var dx = clientX - cx, dy = clientY - cy;
    if (Math.hypot(dx, dy) < 10) return;
    var deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    var target60 = (deg / 360) * 60;
    var diff60 = ((target60 - smoothGazeIdx + 90) % 60) - 30;
    smoothGazeIdx = (smoothGazeIdx + diff60 * 0.35 + 60) % 60;
    gazeIdx = Math.round(deg / 22.5) % 16;
    gazeUntil = Date.now() + 2400;
    if (wandActive) {
      wandX = clamp((clientX - rect.left) / rect.width, 0.1, 0.9);
      wandY = clamp((clientY - rect.top) / rect.height, 0.12, 0.78);
      lureEl.style.left = (wandX * 100) + '%';
      lureEl.style.top = (wandY * 100) + '%';
      lureEl.hidden = false;
    }
  }
  stage.addEventListener('pointerdown', function (e) { if (e.target === stage || e.target === cv) { wandActive = true; updatePointer(e.clientX, e.clientY); } });
  stage.addEventListener('pointermove', function (e) { updatePointer(e.clientX, e.clientY); });
  function endWand() { wandActive = false; lureEl.hidden = true; }
  stage.addEventListener('pointerup', endWand);
  stage.addEventListener('pointerleave', endWand);
  stage.addEventListener('pointercancel', endWand);

  function evaluateState() {
    var nowMs = Date.now();
    var sessions = (workState && workState.sessions) || [];
    var busyCount = 0, waitCount = 0;
    for (var i = 0; i < sessions.length; i++) {
      var st = sessions[i].status;
      if (st === 'busy' || st === 'shell') busyCount++;
      else if (st === 'waiting') waitCount++;
    }
    var cpu = (pcState && pcState.cpu) || 0;
    var cpuTemp = (pcState && pcState.cpuTemp) || 0;
    var playingMusic = Boolean(pcState && pcState.media && pcState.media.playing);
    var wCode = (weatherState && weatherState.current && weatherState.current.weather_code) || 0;
    var rainyWeather = typeof wCode === 'number' && wCode >= 51;
    var l = labels();

    if (sleepPhase === 'entering' || sleepPhase === 'loop') {
      if (cpu >= 88 || cpuTemp >= 85 || waitCount > 0) wakeFromSleep(true);
      else { refreshMood(); return; }
    }

    if (CFG.reactAi) {
      if (prevBusy > 0 && busyCount === 0 && waitCount === 0) {
        setOverride('jumping', 4500, 'victory');
        spawnFx(['✦', '★']);
        say(pick(l.aiDone), 7500);
      }
      prevBusy = busyCount;
      if (nowMs >= overrideUntil && sleepPhase === 'none' && !snack.active) {
        if (cpu >= 88 || cpuTemp >= 85) {
          animState = 'failed';
          if (nowMs - lastHotAt > 45000) { lastHotAt = nowMs; say(pick(l.hotLoad), 7000); }
        } else if (waitCount > 0) {
          animState = 'waiting';
          if (nowMs - lastAiAt > 35000) { lastAiAt = nowMs; say(pick(l.aiWait), 7000); }
        } else if (busyCount > 0) {
          animState = Math.floor(nowMs / 12000) % 2 === 0 ? 'running' : 'peek';
          if (nowMs - lastAiAt > 40000) { lastAiAt = nowMs; say(pick(l.aiBusy), 7000); }
        } else if (playingMusic) {
          animState = 'music';
          if (nowMs - lastMusicAt > 60000) { lastMusicAt = nowMs; say(pick(l.music), 6500); }
        } else if (rainyWeather) {
          animState = 'stargaze';
          if (nowMs - lastRainAt > 90000) { lastRainAt = nowMs; say(pick(l.stargaze), 7000); }
        } else {
          animState = 'idle';
        }
      }
    } else if (nowMs >= overrideUntil && sleepPhase === 'none' && !snack.active) {
      animState = 'idle';
    }

    if (animState === 'idle' && sleepPhase === 'none' && !snack.active) {
      if (isLateNight(new Date()) && nowMs - lastInteraction > 45000) {
        enterSleep(nowMs - lastNightAt <= 120000);
        if (nowMs - lastNightAt > 120000) { lastNightAt = nowMs; say(pick(l.night), 9000); }
      } else if (nowMs - lastInteraction > 180000 && nowMs - lastNeglectAt > 120000) {
        lastNeglectAt = nowMs; roamWalking = true; roamUntil = nowMs + 4000; say(pick(l.neglect), 8000);
      }
    }
    refreshMood();
  }

  if (window.phonebox) {
    if (window.phonebox.data) {
      if (window.phonebox.data.state) pcState = window.phonebox.data.state.pc ? Object.assign({}, window.phonebox.data.state.pc, { media: window.phonebox.data.state.media }) : null;
      if (window.phonebox.data.work) workState = window.phonebox.data.work || null;
      if (window.phonebox.data.weather) weatherState = window.phonebox.data.weather || null;
    }
    window.phonebox.on('state', function (s) { pcState = s && s.pc ? Object.assign({}, s.pc, { media: s.media }) : null; evaluateState(); });
    window.phonebox.on('work', function (w) { workState = w || null; evaluateState(); });
    window.phonebox.on('weather', function (w) { weatherState = w || null; evaluateState(); });
  }

  function analyzeFrames(img, rows) {
    var cellW = Math.floor(img.naturalWidth / COLS);
    var cellH = Math.floor(img.naturalHeight / rows);
    var map = [];
    if (cellW <= 0 || cellH <= 0) {
      for (var r = 0; r < rows; r++) map.push([0]);
      return { cellW: 96, cellH: 104, frameMap: map };
    }
    var off = document.createElement('canvas');
    off.width = cellW; off.height = cellH;
    var octx = off.getContext('2d', { willReadFrequently: true });
    for (var r = 0; r < rows; r++) {
      var cols = [];
      for (var c = 0; c < COLS; c++) {
        octx.clearRect(0, 0, cellW, cellH);
        octx.drawImage(img, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH);
        var data = octx.getImageData(0, 0, cellW, cellH).data;
        var ok = false;
        for (var p = 3; p < data.length; p += 16) {
          if (data[p] > 12) { ok = true; break; }
        }
        if (ok) cols.push(c);
      }
      map.push(cols.length ? cols : [0]);
    }
    return { cellW: cellW, cellH: cellH, frameMap: map };
  }

  function tick(ts) {
    requestAnimationFrame(tick);
    var is60 = Boolean(atlas && atlas.is60f);
    if (!is60 && ts - lastFrameAt < 140) return;
    var dt = lastFrameAt ? Math.min(is60 ? 0.05 : 0.4, (ts - lastFrameAt) / 1000) : (is60 ? 0.016 : 0.14);
    lastFrameAt = ts;
    animSec += dt;
    if (overrideKind) overrideSec += dt;
    if (comboCount > 0 && Date.now() - lastPatAt > 2600) { comboCount = 0; comboBadge.hidden = true; }
    if (focusActive) {
      focusAcc += dt;
      if (focusAcc >= 1) {
        focusAcc -= 1; focusSec = Math.max(0, focusSec - 1);
        var fm = Math.floor(focusSec / 60), fs = focusSec % 60;
        focusBadge.textContent = '🍅 ' + fm + ':' + (fs < 10 ? '0' : '') + fs;
        if (focusSec === 0) toggleFocus(true);
      }
    }

    var nowMs = Date.now();
    if (overrideKind && nowMs >= overrideUntil) overrideKind = '';

    if (snack.active) {
      roamWalking = false;
      if (snack.phase === 'drop') {
        snack.vy += dt * 0.95;
        snack.y = Math.min(0.68, snack.y + snack.vy * dt);
        snackEl.style.top = (snack.y * 100) + '%';
        var curNormX = 0.5 + roamX * 0.25, dist = snack.x - curNormX;
        if (Math.abs(dist) > 0.04) {
          roamDir = dist > 0 ? 1 : -1;
          roamX = clamp(roamX + roamDir * dt * 1.15, -0.9, 0.9);
        } else {
          snack.phase = 'eat'; snack.timer = 0; snackEl.hidden = true; spawnFx(['♥', '♪'], 40);
        }
      } else {
        snack.timer += dt;
        if (snack.timer >= 2.2) { snack.active = false; snackEl.hidden = true; refreshMood(); }
      }
    } else if (wandActive && sleepPhase === 'none' && nowMs >= overrideUntil) {
      var curWX = 0.5 + roamX * 0.25, wdiff = wandX - curWX;
      if (Math.abs(wdiff) > 0.06) { roamDir = wdiff > 0 ? 1 : -1; roamWalking = true; roamX = clamp(roamX + roamDir * dt * 0.85, -0.9, 0.9); }
      else { roamWalking = false; }
    } else if (sleepPhase === 'none' && nowMs >= overrideUntil) {
      if (CFG.roam && animState === 'idle' && bubble.hidden) {
        if (nowMs >= roamUntil) {
          roamWalking = !roamWalking;
          if (roamWalking) {
            roamDir = roamX > 0.45 ? -1 : roamX < -0.45 ? 1 : (Math.random() < 0.5 ? -1 : 1);
            roamUntil = nowMs + 2200 + Math.random() * 1800;
          } else {
            roamUntil = nowMs + 3400 + Math.random() * 4000;
            patrolPeekUntil = nowMs + 1200;
          }
        }
        if (roamWalking) {
          roamX = clamp(roamX + roamDir * dt * 0.30, -0.9, 0.9);
          if (Math.abs(roamX) >= 0.89) roamDir = -roamDir;
        }
      } else {
        roamWalking = false;
        if (!CFG.roam) roamX = 0;
      }
    }

    if (!atlas) return;
    var rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 4);
    var cw = Math.max(1, Math.round(rect.width * dpr));
    var ch = Math.max(1, Math.round(rect.height * dpr));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    var g = cv.getContext('2d');
    g.clearRect(0, 0, cw, ch);
    g.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high';

    var pet = petCssBox(rect);
    var drawW = Math.round(pet.w * dpr), drawH = Math.round(pet.h * dpr);
    var dx = Math.round(pet.x * dpr), dy = Math.round(pet.y * dpr);

    if (is60) {
      var F = atlas.framesPerAct || 60;
      var f60 = function (sec, fps) { return Math.floor(sec * (fps || 60)) % F; };
      var act = ACT60.idle, frame = 0, offX = 0, offY = 0, scaleX = 1, scaleY = 1, rot = 0, shadowRatio = 0.24;

      if (sleepPhase !== 'none') {
        sleepPhaseSec += dt;
        if (sleepPhase === 'entering') {
          var un = clamp(sleepPhaseSec / 1.35, 0, 1);
          act = ACT60.sleepEnter; frame = Math.min(F - 1, Math.floor(un * (F - 1)));
          shadowRatio = 0.24 + un * 0.18;
          if (un >= 1) { sleepPhase = 'loop'; sleepPhaseSec = 0; animState = 'sleeping'; }
        } else if (sleepPhase === 'loop') {
          act = ACT60.sleepLoop; frame = f60(sleepPhaseSec, 36);
          var br = Math.sin(sleepPhaseSec * 1.7);
          scaleY = 1 + br * 0.016; scaleX = 1 - br * 0.007; shadowRatio = 0.42;
          if (animSec - lastFxSec >= 1.1) { lastFxSec = animSec; spawnFx(['Zzz'], 54); }
        } else if (sleepPhase === 'waking') {
          var uw = clamp(sleepPhaseSec / 2.85, 0, 1);
          if (uw < 1) {
            var uwE = uw < 0.5 ? uw : 0.5 + 0.5 * (1 - Math.pow(1 - (uw - 0.5) * 2, 1.35));
            act = ACT60.sleepWake; frame = Math.min(F - 1, Math.floor(uwE * F));
            shadowRatio = 0.42 - uwE * 0.18;
          } else {
            sleepPhase = 'none'; animState = 'idle'; act = ACT60.idle; frame = f60(animSec, 42); refreshMood();
          }
        }
      } else if (snack.active) {
        if (snack.phase === 'drop') {
          act = roamDir > 0 ? ACT60['running-right'] : ACT60['running-left']; frame = f60(animSec, 60);
        } else if (snack.timer < 0.55) {
          act = ACT60.jumping; frame = f60(snack.timer, 60); offY = -Math.sin((snack.timer / 0.55) * Math.PI) * 14 * dpr;
        } else {
          act = ACT60.review; frame = f60(snack.timer - 0.55, 52);
        }
      } else if (overrideKind === 'poke') {
        if (overrideSec < 0.45) { act = ACT60['running-left']; frame = f60(overrideSec, 56); offX = -(overrideSec / 0.45) * 18 * dpr; }
        else if (overrideSec < 1.95) { act = ACT60.waiting; frame = f60(overrideSec - 0.45, 42); offX = -18 * dpr; rot = -0.032; }
        else { var back = clamp((overrideSec - 1.95) / 0.65, 0, 1); act = back < 1 ? ACT60['running-right'] : ACT60.idle; frame = f60(overrideSec - 1.95, 56); offX = -18 * (1 - back) * dpr; }
      } else if (overrideKind === 'praise') {
        if (overrideSec < 0.45) { act = ACT60.jumping; frame = f60(overrideSec, 54); offY = -Math.sin((overrideSec / 0.45) * Math.PI) * 9 * dpr; }
        else if (overrideSec < 2.2) { act = ACT60.waving; frame = f60(overrideSec - 0.45, 52); rot = Math.sin(animSec * 2.6) * 0.028; }
        else { act = ACT60.gaze; frame = 48; rot = Math.sin(animSec * 1.8) * 0.02; }
      } else if (overrideKind === 'pat' || overrideKind === 'combo') {
        var squish = overrideSec < 0.25 ? Math.sin((overrideSec / 0.25) * Math.PI) * 0.10 : 0;
        scaleY = 1 - squish; scaleX = 1 + squish * 0.65; rot = Math.sin(animSec * 3.5) * 0.032;
        act = overrideKind === 'combo' ? ACT60.review : (ACT60[animState] != null ? ACT60[animState] : ACT60.waving);
        frame = f60(animSec, 54);
      } else if (animState === 'idle' && !roamWalking && (wandActive || (nowMs < gazeUntil && gazeIdx !== null))) {
        act = ACT60.gaze; frame = Math.floor(smoothGazeIdx) % F;
      } else if (animState === 'idle' && !roamWalking && nowMs < patrolPeekUntil) {
        act = ACT60.gaze; frame = roamDir > 0 ? 45 : 15;
      } else if (animState === 'idle' && roamWalking && nowMs >= overrideUntil) {
        act = roamDir > 0 ? ACT60['running-right'] : ACT60['running-left']; frame = f60(animSec, 60);
      } else if (animState === 'music') {
        var beat = Math.sin(animSec * 5.2);
        rot = beat * 0.048; scaleY = 1 + Math.abs(beat) * 0.035; scaleX = 1 / scaleY;
        offY = -Math.abs(beat) * 4.5 * dpr; act = ACT60.waving; frame = f60(animSec, 52);
        if (animSec - lastFxSec >= 0.65) { lastFxSec = animSec; spawnFx([Math.random() < 0.5 ? '♪' : '♫'], 34); }
      } else if (animState === 'stargaze') {
        act = ACT60.stargaze; frame = Math.floor(((animSec % 2.8) / 2.8) * F) % F; offY = Math.sin(animSec * 1.8) * 1.3 * dpr;
      } else if (animState === 'peek') {
        act = ACT60.review; frame = f60(animSec, 46); scaleX = 1.12; scaleY = 1.12; offY = Math.sin(animSec * 2.4) * 1.6 * dpr;
      } else if (animState === 'running') {
        act = ACT60.running; frame = f60(animSec, 60); offY = (-6 + Math.sin(animSec * 3.8) * 3.5) * dpr; rot = Math.sin(animSec * 3.8) * 0.022;
      } else if (animState === 'jumping') {
        var jp = animSec % 1.0, arc = Math.sin(jp * Math.PI);
        act = ACT60.jumping; frame = Math.floor(jp * F) % F; offY = -arc * 14 * dpr; scaleY = jp < 0.14 ? 0.92 : 1 + arc * 0.04; scaleX = 1 / scaleY;
      } else if (animState === 'failed') {
        act = ACT60.failed; frame = f60(animSec, 60); offX = Math.sin(animSec * 26) * 2.0 * dpr; rot = Math.sin(animSec * 22) * 0.022;
        if (animSec - lastFxSec >= 0.55) { lastFxSec = animSec; spawnFx(['♨'], 26); }
      } else {
        act = ACT60[animState] != null ? ACT60[animState] : ACT60.idle;
        frame = f60(animSec, act === ACT60.idle || act === ACT60.waiting ? 42 : 54);
      }

      if (animState === 'music') {
        var bars = 16, bwBar = cw / bars;
        g.fillStyle = 'rgba(139, 92, 246, 0.24)';
        for (var b = 0; b < bars; b++) {
          var amp = (0.35 + 0.65 * Math.abs(Math.sin(animSec * 5.2 + b * 0.6))) * ch * 0.12;
          g.fillRect(b * bwBar + 2 * dpr, ch - amp, Math.max(2 * dpr, bwBar - 4 * dpr), amp);
        }
      } else if (animState === 'stargaze') {
        g.strokeStyle = 'rgba(125, 211, 252, 0.22)';
        g.lineWidth = Math.max(1, dpr);
        for (var r = 0; r < 10; r++) {
          var rx = ((r * 61 * dpr + animSec * 50 * dpr) % (cw + 20 * dpr)) - 10 * dpr;
          var ry = ((r * 43 * dpr + animSec * 190 * dpr) % (ch + 16 * dpr)) - 8 * dpr;
          g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 3 * dpr, ry + 9 * dpr); g.stroke();
        }
      } else if (overrideKind === 'scan' || animState === 'peek') {
        var wave = (animSec % 1.4) / 1.4;
        g.strokeStyle = 'rgba(125, 211, 252, ' + (0.24 * (1 - wave)).toFixed(2) + ')';
        g.lineWidth = 1.6 * dpr;
        g.beginPath(); g.arc(dx + drawW * 0.5, dy + drawH * 0.44, (14 + wave * 38) * dpr, 0, Math.PI * 2); g.stroke();
      } else if (focusActive) {
        g.strokeStyle = 'rgba(167, 139, 250, ' + (0.18 + 0.08 * Math.sin(animSec * 2)).toFixed(2) + ')';
        g.lineWidth = 1.5 * dpr;
        g.beginPath(); g.arc(dx + drawW * 0.5, dy + drawH * 0.52, drawH * 0.44, 0, Math.PI * 2); g.stroke();
      }

      g.save();
      g.fillStyle = 'rgba(10,12,24,0.34)';
      g.beginPath();
      g.ellipse(Math.round(dx + drawW * 0.5 + offX), Math.round(ch - 4 * dpr), Math.max(2, Math.round(drawW * shadowRatio * (1 - Math.abs(offY) / Math.max(1, ch * 2)))), Math.max(2, Math.round(drawH * 0.035)), 0, 0, Math.PI * 2);
      g.fill();
      g.restore();

      var atlasCol = frame % atlas.atlasCols;
      var atlasRow = act * atlas.subRows + Math.floor(frame / atlas.atlasCols);
      g.save();
      g.translate(dx + drawW * 0.5 + offX, dy + drawH + offY);
      g.rotate(rot);
      g.scale(scaleX, scaleY);
      g.drawImage(atlas.img, atlasCol * atlas.cellW, atlasRow * atlas.cellH, atlas.cellW, atlas.cellH, -drawW * 0.5, -drawH, drawW, drawH);
      g.restore();
    } else {
      var row = ROW[animState] != null ? ROW[animState] : 0;
      var col = 0;
      if (animState === 'idle' && !roamWalking && nowMs < gazeUntil && gazeIdx !== null && atlas.rows >= 11) {
        row = 9 + Math.floor(gazeIdx / COLS);
        col = gazeIdx % COLS;
      } else {
        if (animState === 'idle' && roamWalking && nowMs >= overrideUntil) {
          row = roamDir > 0 ? ROW['running-right'] : ROW['running-left'];
        }
        var cols = atlas.frameMap[row] || [0];
        if (ts - legacyLastStep >= 140) { legacyLastStep = ts; frameTick++; }
        col = cols[frameTick % cols.length];
      }
      g.save();
      g.fillStyle = 'rgba(10,12,24,0.36)';
      g.beginPath();
      g.ellipse(Math.round(dx + drawW * 0.5), Math.round(ch - 4 * dpr), Math.max(2, Math.round(drawW * 0.24)), Math.max(2, Math.round(drawH * 0.035)), 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.drawImage(atlas.img, col * atlas.cellW, row * atlas.cellH, atlas.cellW, atlas.cellH, dx, dy, drawW, drawH);
    }
  }

  refreshMood();
  if (CFG.src) {
    var img = new Image();
    img.onload = function () {
      var is60f = Boolean(img.naturalWidth >= 1500 && img.naturalWidth % 30 === 0 && img.naturalHeight % 28 === 0);
      if (is60f) {
        atlas = {
          img: img, is60f: true, framesPerAct: 60, atlasCols: 30, subRows: 2, rows: 28,
          cellW: Math.floor(img.naturalWidth / 30), cellH: Math.floor(img.naturalHeight / 28), frameMap: null
        };
      } else {
        var aspectRows = img.naturalWidth ? Math.round((img.naturalHeight / img.naturalWidth) * COLS) : CFG.rows;
        var rows = (CFG.rows >= 11 || aspectRows >= 11) ? 11 : 9;
        var analyzed = analyzeFrames(img, rows);
        atlas = { img: img, is60f: false, rows: rows, cellW: analyzed.cellW, cellH: analyzed.cellH, frameMap: analyzed.frameMap };
      }
      say(pick(labels().greet), 5500);
    };
    img.src = CFG.src;
  }
  setInterval(evaluateState, 4000);
  requestAnimationFrame(tick);
})();
</script>
</body>
</html>
""";
}
