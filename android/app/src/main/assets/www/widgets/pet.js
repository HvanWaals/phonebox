import { API, D, I18n, PANEL_HEADERS, api, approvals, cfg, curPage, h, haptic, pages, store, t, tp } from '../main.js';
import { W } from '../registry.js';

// Codex Pet spritesheet maps:
// - 8-col legacy / custom .codex-pet packages: 8 cols x 9 or 11 rows
// - 60fps builtin Gemini娘 v60 atlas: 30 cols x 28 rows (14 actions x 2 sub-rows x 30 cols = 60 frames each)
const ROW_BY_STATE = {
  idle: 0,
  'running-right': 1,
  'running-left': 2,
  waving: 3,
  jumping: 4,
  failed: 5,
  waiting: 6,
  running: 7,
  review: 8,
  sleeping: 6,
  waking: 3,
  stargaze: 6,
  music: 3,
  peek: 8,
  poke: 6,
  focus: 0,
};

const ACT_60 = {
  idle: 0,
  'running-right': 1,
  'running-left': 2,
  waving: 3,
  jumping: 4,
  failed: 5,
  waiting: 6,
  running: 7,
  review: 8,
  gaze: 9,
  sleepEnter: 10,
  sleepLoop: 11,
  sleepWake: 12,
  stargaze: 13,
};

const COLS = 8;
const BUILTIN_ID = 'gemini-maiden';

function isZh() {
  const lang = (I18n && I18n.getLang ? I18n.getLang() : 'en') || 'en';
  return lang === 'zh' || lang === 'zh-Hant';
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function isLateNight(now) {
  const hr = now.getHours();
  const min = now.getMinutes();
  return hr < 5 || (hr === 23 && min >= 30);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function geminiLines(zh) {
  if (zh) {
    return {
      greet: [
        '哼哼，你终于点开屏幕啦？这片桌面领地本小姐可是一直帮你看着的。',
        '双子星海系统待命中——左眼负责盯 Bug，右眼负责看你今天有没有偷懒哦。',
      ],
      aiBusy: [
        '左眼扫描中……第 42 行的括号可别漏掉了哦，这种低级失误我 0.01 秒就能揪出来！',
        '检测到 AI 正在高速运转，本小姐也在帮你盯着数据流，尽管放心交给我吧。',
      ],
      aiDone: [
        '哼哼，搞定！消耗了本小姐宝贵的算力，今天必须允许我在任务栏最显眼的位置多躺十分钟！',
        '完美收工！还不快夸夸我？尾巴都快翘到星海里去了呢。',
      ],
      aiWait: [
        '喂，有操作在等你确认权限哦！别光顾着发呆，我的紫瞳都快等困啦。',
        '发现待处理请求！快点一下确认嘛，不然我就去你的鼠标指针旁边晃来晃去咯。',
      ],
      hotLoad: [
        '呜……散热风扇都要转不过来了！你到底同时开了多少个进程呀？！',
        '警告！检测到 CPU 算力过载，再这样下去本小姐的猫耳都要冒烟啦！',
      ],
      neglect: [
        '……喂。我只是在巡视领地，顺便确认某人的鼠标是不是坏掉了——怎么点来点去就是点不到我头上来呢？',
        '才、才没有想你呢！只不过在屏幕边缘逛了一圈，顺便看看你有没有在摸鱼而已。',
      ],
      night: [
        '已经这么晚了哦，后台时钟都在提醒进入休眠模式了，你一个碳基生物怎么比电子宠物还能熬呀？',
        '睡不着的话，留我在这里陪你发五分钟呆吧？不管遇到什么麻烦，只要点开屏幕，我都在这里。……说好了，待会要乖乖闭眼哦。',
      ],
      pat: [
        '……谁、谁吃醋了啊！只是毛有点乱了，需要你帮我顺一下而已。再多摸两下……嗯，勉强原谅你了喵。',
        '唔……头顶的呆毛都被你揉翘起来了啦！不过……手感还算过关，准许你再摸一下喵。',
        '哼嗯，看在你这么有诚意的份上，这十分钟就特许你当我的专属顺毛官吧。',
      ],
      combo: [
        '呼噜噜……连摸这么多下都要被摸融化了啦……不许停喵♥',
        '唔喵……尾巴都要顺成棉花糖了啦，再多揉两下就真的睡着咯♥',
      ],
      scan: (cpu, ram, mood, nextMood) =>
        `左眼扫描 CPU ${cpu}% · 内存 ${ram}%；右眼观测心情指数 ${mood} 分——发动“星空猫猫治愈术”，现在涨到 ${nextMood} 分了吧？`,
      praise: [
        '突、突然说什么呢！这种话不要毫无预警地直接说出来啊，我的散热风扇都要转不过来了……',
        '……哼，算你有眼光！以后换壁纸记得多挑带星星的深色系，才配得上本小姐的配色喵！',
      ],
      music: [
        '这首旋律很上头嘛♪ 本小姐的尾巴已经自动同步 BPM 啦！',
        '检测到音乐节奏~ 勉强跟着节拍晃两下耳朵给你看看喵♪',
      ],
      stargaze: [
        '外面在下雨呢，不过在双子星海里，每一滴雨都会变成亮晶晶的流星屑哦。',
        '仰望星雨的时候，烦恼都会被紫瞳悄悄收进星海口袋里~',
      ],
      snack: [
        '哇——是特调星海风味小鱼干！本小姐勉为其难、全部笑纳咯喵♪',
        '捕获星光小鱼干！咔嚓咔嚓……好香，干劲瞬间充满喵！',
      ],
      sleep: [
        '哈啊……有点困了呢。让我蜷在地板上打个小盹……有急事再点我叫醒哦……Zzz',
        '进入低功耗蜷睡模式……才不是偷懒，是在给双子星核充电……Zzz',
      ],
      wake: [
        '唔嗯……伸个大懒腰~ 刚刚蜷在地板上睡得好香喵！',
        '呼哇……星海核心重连完毕！伸个懒腰继续帮你守着桌面~',
      ],
      poke: [
        '干嘛一直戳本小姐呀！再戳的话……再戳我就真的要把光标咬住咯！',
        '喂喂！猫耳敏感带可不是让你连击拿来当解压玩具的呀💢',
      ],
      focus: [
        '25 分钟专注协定生效！我负责安静守护领地、挡掉分心杂音，冲呀！',
        '进入专注守望状态~ 这段时间只留淡淡星光陪着你。',
      ],
      moodLabel: {
        idle: '星海待机',
        running: '算力扫描',
        review: '异色瞳观测',
        waiting: '等你回应',
        jumping: '得意雀跃',
        waving: '害羞挥手',
        failed: '风扇过载',
        music: '听歌律动',
        stargaze: '听雨观星',
        sleeping: '蜷缩安睡',
        waking: '伸懒腰苏醒',
        patrol: '巡视领地',
        snack: '追逐零食',
        poke: '鼓脸抗议',
        focus: '专注守望',
        peek: '贴屏端详',
      },
    };
  }
  return {
    greet: [
      'Hmph, finally checking in? I have been guarding this desktop territory for you.',
      'Starlight Twin mode online — blue eye scans for bugs, violet eye watches your mood.',
    ],
    aiBusy: [
      'Left eye scanning the data stream... do not forget that closing parenthesis on line 42!',
      'AI session crunching hard! Do not worry, I am supervising every token for you.',
    ],
    aiDone: [
      'Nailed it! Since that cost my precious compute, let me nap on the brightest spot of your taskbar for ten minutes.',
      'All done! Come on, praise me already — my tail is practically wagging into orbit.',
    ],
    aiWait: [
      'Hey! An AI approval is waiting for you. Even my violet eye is getting sleepy waiting.',
      'Action needed! Tap Allow before I start pacing across your cursor.',
    ],
    hotLoad: [
      'Whoa... my cooling fans are spinning out! How many processes did you open?!',
      'Warning: CPU load spiking! Keep pushing it and my cat ears will overheat!',
    ],
    neglect: [
      '...Hey. I am only patrolling my territory and checking if your mouse broke — why has it not clicked my head yet?',
      'I-It is not like I missed you! I just happened to stroll past your cursor.',
    ],
    night: [
      'It is getting late — even my background clock says sleep mode. How can a carbon-based human stay up later than a digital cat?',
      'Cannot sleep yet? Fine, I will sit right here and zone out with you for five minutes. Whenever you wake the screen, I am here.',
    ],
    pat: [
      '...W-Who is jealous?! My hair just got messy and needed smoothing! Keep patting... fine, forgiven. Meow.',
      'Mmm... you messed up my ahoge! Though... your hand is warm enough. One more pat allowed, nya.',
      'Hmph, since you are trying so hard, I grant you official headpat privileges.',
    ],
    combo: [
      'Purrr... so many pats in a row, I am melting into starlight... do not stop, nya♥',
    ],
    scan: (cpu, ram, mood, nextMood) =>
      `Blue eye: CPU ${cpu}% · RAM ${ram}%. Violet eye: mood ${mood}/100 — casting Starlight Cat Heal, boosted to ${nextMood}!`,
    praise: [
      'W-What are you saying all of a sudden?! Do not drop compliments with zero warning — my fans are overheating!',
      '...Hmph, good taste! Next time pick a starry dark wallpaper so it matches my dress, nya!',
    ],
    music: ['This beat is catchy♪ My tail already synced to the BPM!'],
    stargaze: ['Raindrops outside turn into starlight dust inside the twin constellation~'],
    snack: ['Starlight dried fish! Crunch crunch... energy restored, nya♪'],
    sleep: ['Yawn... curling up on the floor for a quick catnap... tap me if you need anything... Zzz'],
    wake: ['Mmh... big stretch! That floor nap felt surprisingly cozy, nya!'],
    poke: ['Hey, stop poking me so much or I will bite your cursor💢'],
    focus: ['25-minute focus pact active! I will guard your desk quietly.'],
    moodLabel: {
      idle: 'Starlight Idle',
      running: 'Computing',
      review: 'Twin-Eye Scan',
      waiting: 'Waiting',
      jumping: 'Proud Hop',
      waving: 'Blushing',
      failed: 'Overheated',
      music: 'Grooving',
      stargaze: 'Stargazing',
      sleeping: 'Curled Nap',
      waking: 'Stretching Awake',
      patrol: 'Patrolling',
      snack: 'Snack Chase',
      poke: 'Pouting',
      focus: 'Focus Watch',
      peek: 'Inspecting',
    },
  };
}

function genericLines(zh, name) {
  if (zh) {
    return {
      greet: [`${name} 精神满满地向你挥挥手！`],
      aiBusy: [`${name} 正在专注帮你盯着任务进度。`],
      aiDone: [`任务完成！${name} 开心地蹦了起来！`],
      aiWait: ['有任务正在等待你的确认哦。'],
      hotLoad: ['电脑负载有点高，注意散热哦！'],
      neglect: [`${name} 在屏幕里悄悄踱步等你互动~`],
      night: [`夜深了，${name} 陪着你一起早点休息吧。`],
      pat: [`${name} 眯起眼睛开心地蹭了蹭你的指尖！`],
      combo: [`${name} 被你顺毛顺得超满足~`],
      scan: (cpu, ram, mood, nextMood) => `系统状态：CPU ${cpu}% · 内存 ${ram}% · 亲密度 ${nextMood}`,
      praise: [`${name} 收到你的夸奖，开心得转了个圈！`],
      music: [`${name} 跟着旋律摇摆了起来♪`],
      stargaze: [`${name} 正在静静看着窗外的星雨~`],
      snack: [`${name} 开心接住了小鱼干！`],
      sleep: [`${name} 蜷缩躺下打个小盹……Zzz`],
      wake: [`${name} 伸了个懒腰醒过来啦！`],
      poke: [`${name} 鼓起脸表示抗议💢`],
      focus: [`${name} 正在安静陪你专注倒计时~`],
      moodLabel: {
        idle: '待机中', running: '忙碌中', review: '观察中', waiting: '等待中',
        jumping: '雀跃', waving: '打招呼', failed: '忙碌过高',
        music: '听歌中', stargaze: '观星中', sleeping: '安睡中', waking: '苏醒中',
        patrol: '踱步中', snack: '吃零食', poke: '抗议中', focus: '专注中', peek: '观察中',
      },
    };
  }
  return {
    greet: [`${name} waves cheerfully from your desk!`],
    aiBusy: [`${name} is keeping an eye on your active AI task.`],
    aiDone: [`Task finished! ${name} hops in celebration!`],
    aiWait: ['Something is waiting for your confirmation.'],
    hotLoad: ['System load is running warm right now!'],
    neglect: [`${name} strolls around hoping for a quick pat.`],
    night: [`Late night already — ${name} is keeping you company.`],
    pat: [`${name} leans happily into your headpat!`],
    combo: [`${name} purrs happily at the headpat combo!`],
    scan: (cpu, ram, mood, nextMood) => `PC status: CPU ${cpu}% · RAM ${ram}% · Bond ${nextMood}`,
    praise: [`${name} beams at your compliment!`],
    music: [`${name} sways happily with the music♪`],
    stargaze: [`${name} gazes softly at the starry sky~`],
    snack: [`${name} caught the snack happily!`],
    sleep: [`${name} curls up for a peaceful nap... Zzz`],
    wake: [`${name} stretches awake!`],
    poke: [`${name} puffs up in protest💢`],
    focus: [`${name} keeps quiet watch for your focus session.`],
    moodLabel: {
      idle: 'Idle', running: 'Busy', review: 'Inspecting', waiting: 'Waiting',
      jumping: 'Happy', waving: 'Waving', failed: 'High Load',
      music: 'Grooving', stargaze: 'Stargazing', sleeping: 'Sleeping', waking: 'Waking',
      patrol: 'Patrol', snack: 'Snack', poke: 'Pouting', focus: 'Focus', peek: 'Inspecting',
    },
  };
}

function localOfflineReply(text, petId, name, affection, isSleeping) {
  const zh = isZh();
  const s = text.trim();
  const lower = s.toLowerCase();
  const cpu = Math.round(D.state?.pc?.cpu ?? 0);
  const ramPct = D.state?.pc?.ramTotalGb ? Math.round((D.state.pc.ramUsedGb / D.state.pc.ramTotalGb) * 100) : 0;

  if (/(鱼|小鱼干|投喂|零食|fish|snack|feed)/i.test(lower)) {
    return {
      action: 'snack',
      mood: 'jumping',
      reply: zh
        ? '哇——是特调星海风味小鱼干！本小姐勉为其难、全部笑纳咯喵♪'
        : 'Starlight dried fish! Crunch crunch... energy restored, nya♪',
    };
  }
  if (isSleeping && /(醒|起床|起来|wake|get up)/i.test(lower)) {
    return {
      action: 'wake',
      mood: 'waking',
      reply: zh
        ? '唔嗯……伸个大懒腰~ 刚刚蜷在地板上睡得好香喵！'
        : 'Mmh... big stretch! That floor nap felt super cozy, nya!',
    };
  }
  if (/(休眠|午睡|去睡|睡觉|晚安|打盹|nap|goodnight)/i.test(lower)) {
    return {
      action: 'sleep',
      mood: 'sleeping',
      reply: zh
        ? '哈啊……那我先蜷在地板上打个小盹咯，有事再点我叫醒……Zzz'
        : 'Yawn... curling up on the floor for a quick nap... Zzz',
    };
  }
  if (/(专注|番茄|focus|pomodoro)/i.test(lower)) {
    return {
      action: 'focus',
      mood: 'focus',
      reply: zh
        ? '25 分钟专注协定生效！我负责安静守护领地、挡掉分心杂音，冲呀！'
        : '25-minute focus pact active! I will guard your desk quietly.',
    };
  }
  if (/(雨|观星|星星|流星|rain|stargaze|meteor)/i.test(lower)) {
    return {
      action: 'stargaze',
      mood: 'stargaze',
      reply: zh
        ? '在双子星海里，每一滴雨都会变成亮晶晶的流星屑哦~'
        : 'In the starlight ocean, every raindrop turns into stardust~',
    };
  }
  if (/(戳|咬|抗议|poke)/i.test(lower)) {
    return {
      action: 'poke',
      mood: 'poke',
      reply: zh
        ? '干嘛一直戳本小姐呀！再戳我就真的要把光标咬住咯💢'
        : 'Stop poking me or I will bite your cursor💢',
    };
  }

  if (petId !== BUILTIN_ID) {
    if (/(可爱|好看|棒|cute|pretty|good)/i.test(s)) return { mood: 'waving', reply: zh ? `${name} 开心地挥了挥手！` : `${name} waves happily!` };
    if (/(困|睡|熬夜|sleep|tired|night)/i.test(s)) return { mood: 'waiting', reply: zh ? `${name} 提醒你早点休息哦~` : `${name} reminds you to get some rest.` };
    return { mood: 'jumping', reply: zh ? `${name} 听到了“${s.slice(0, 20)}”，元气满满地点了点头！` : `${name} heard you and nodded brightly!` };
  }

  if (/(bug|报错|error|代码|code|fix|debug|卡|慢)/i.test(lower)) {
    return {
      mood: 'review',
      reply: zh
        ? '哼哼，把报错交给我左眼吧——先检查拼写、括号和边界条件，本小姐只扫 0.01 秒就能抓出它！'
        : 'Leave that bug to my blue eye! Check brackets and edge cases first — I spotted three clues in 0.01 seconds.',
    };
  }
  if (/(好看|可爱|漂亮|喜欢|厉害|聪明|棒|cute|pretty|smart|love|best)/i.test(lower)) {
    return {
      mood: 'waving',
      reply: zh
        ? '突、突然这么直球地夸我干嘛！散热风扇都要转不过来了……哼，看在你这么诚实的份上勉强收下啦喵！'
        : 'D-Do not compliment me out of nowhere like that! My cooling fans are spinning overtime... hmph, fine, I accept, nya!',
    };
  }
  if (/(困|睡|累|sleep|tired|bed)/i.test(lower)) {
    return {
      mood: 'waiting',
      reply: zh
        ? '那先别逼自己立刻睡着嘛，留我陪你发呆五分钟。不过说好了，五分钟一到必须乖乖闭眼哦。'
        : 'Do not force yourself right away — zone out with me for five minutes first, then promise you will rest your eyes.',
    };
  }
  if (/(瞳|眼睛|心情|状态|扫描|eye|mood|status|scan)/i.test(lower)) {
    return {
      mood: 'review',
      reply: zh
        ? `蓝瞳扫描：CPU ${cpu}%、内存 ${ramPct}%；紫瞳观测你的心情指数 ${affection} 分，正为你充能呢！`
        : `Blue eye: CPU ${cpu}%, RAM ${ramPct}%. Violet eye reads your mood at ${affection}/100 — sending starlight energy!`,
    };
  }
  if (/(摸|抱|蹭|猫|喵|pat|pet|cat|meow)/i.test(lower)) {
    return {
      mood: 'jumping',
      reply: zh
        ? '才不是特意凑过来给你摸的呢……只是头发有点乱了，再多顺两下本小姐就原谅你了喵。'
        : 'I did not lean closer on purpose... my hair just needed smoothing. Two more pats and I forgive you, nya.',
    };
  }
  return {
    mood: 'waving',
    reply: zh
      ? `收到信号“${s.slice(0, 18)}”！我的星海双子核心一直在线，想聊代码、摸鱼还是求治愈都尽管找我吧。`
      : `Signal received: "${s.slice(0, 18)}". My starlight twin core is online whenever you want code banter or company!`,
  };
}

function analyzeFrames(img, rows) {
  const cellW = Math.floor(img.naturalWidth / COLS);
  const cellH = Math.floor(img.naturalHeight / rows);
  const frameMap = [];
  if (cellW <= 0 || cellH <= 0) {
    for (let r = 0; r < rows; r++) frameMap.push([0]);
    return { cellW: 192, cellH: 208, frameMap };
  }
  const off = document.createElement('canvas');
  off.width = cellW;
  off.height = cellH;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  for (let r = 0; r < rows; r++) {
    const active = [];
    for (let c = 0; c < COLS; c++) {
      ctx.clearRect(0, 0, cellW, cellH);
      ctx.drawImage(img, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH);
      const data = ctx.getImageData(0, 0, cellW, cellH).data;
      let hasPixel = false;
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] > 12) { hasPixel = true; break; }
      }
      if (hasPixel) active.push(c);
    }
    frameMap.push(active.length ? active : [0]);
  }
  return { cellW, cellH, frameMap };
}

const atlasCache = new Map();

async function loadPetAtlas(petId, petsRev) {
  const key = `${petId}@${petsRev || 0}`;
  if (atlasCache.has(key)) return atlasCache.get(key);

  const loadPromise = (async () => {
    let manifest = { id: BUILTIN_ID, displayName: 'Gemini娘', spriteVersionNumber: 2, kind: 'person', builtin: true };
    let imgSrc = `pets/${BUILTIN_ID}/spritesheet.webp`;
    let objectUrl = null;

    if (petId && petId !== BUILTIN_ID) {
      try {
        const listData = await api('/pets', 'GET', 6000);
        const found = (listData?.pets || []).find((p) => p.id === petId);
        if (found) {
          manifest = found;
          const res = await fetch(`${API}/pets/spritesheet?id=${encodeURIComponent(petId)}&v=${encodeURIComponent(found.rev)}`, {
            headers: PANEL_HEADERS,
          });
          if (res.ok) {
            const blob = await res.blob();
            objectUrl = URL.createObjectURL(blob);
            imgSrc = objectUrl;
          } else {
            manifest = { id: BUILTIN_ID, displayName: 'Gemini娘', spriteVersionNumber: 2, kind: 'person', builtin: true };
          }
        }
      } catch (_) {
        // Offline or unreachable: fall back smoothly to built-in Gemini娘
      }
    } else {
      try {
        const r = await fetch(`pets/${BUILTIN_ID}/pet.json`);
        if (r.ok) manifest = await r.json();
      } catch (_) {}
    }

    const img = new Image();
    img.decoding = 'async';
    await new Promise((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load pet spritesheet'));
      img.src = imgSrc;
    });

    const is60f = Boolean(
      manifest.framesPerAction === 60
      || (img.naturalWidth >= 1500 && img.naturalWidth % 30 === 0 && img.naturalHeight % 28 === 0),
    );
    if (is60f) {
      const atlasCols = manifest.atlasCols || 30;
      const subRows = manifest.subRows || 2;
      const actions = manifest.actions || 14;
      const rows = actions * subRows;
      const cellW = Math.floor(img.naturalWidth / atlasCols);
      const cellH = Math.floor(img.naturalHeight / rows);
      return {
        id: manifest.id || BUILTIN_ID,
        displayName: manifest.displayName || 'Gemini娘',
        is60f: true,
        framesPerAct: manifest.framesPerAction || 60,
        atlasCols,
        subRows,
        rows,
        img,
        objectUrl,
        cellW,
        cellH,
        frameMap: null,
      };
    }

    const aspectRows = img.naturalWidth ? Math.round((img.naturalHeight / img.naturalWidth) * COLS) : 11;
    const rows = (manifest.spriteVersionNumber >= 2 || aspectRows >= 11) ? 11 : 9;
    const analyzed = analyzeFrames(img, rows);
    return {
      id: manifest.id || BUILTIN_ID,
      displayName: manifest.displayName || 'Gemini娘',
      is60f: false,
      framesPerAct: 8,
      atlasCols: COLS,
      subRows: 1,
      rows,
      img,
      objectUrl,
      cellW: analyzed.cellW,
      cellH: analyzed.cellH,
      frameMap: analyzed.frameMap,
    };
  })().catch((err) => {
    atlasCache.delete(key);
    throw err;
  });

  atlasCache.set(key, loadPromise);
  return loadPromise;
}

W.pet = {
  needs: ['state', 'work', 'weather', 'tick'],
  create(box, { w, o, page }) {
    box.classList.add('w-pet');
    const widgetKey = `${page.id}/${w.id}`;

    const head = h('div', 'pet-head');
    const nameEl = h('span', 'pet-name', 'Gemini娘');
    const moodEl = h('span', 'pet-mood', '');
    const focusBadge = h('span', 'pet-badge', '🍅 25:00');
    focusBadge.hidden = true;
    const comboBadge = h('span', 'pet-badge combo', '');
    comboBadge.hidden = true;
    const bondEl = h('span', 'pet-bond', '');
    head.append(nameEl, moodEl, focusBadge, comboBadge, bondEl);

    const stage = h('div', 'pet-stage');
    const stars = h('div', 'pet-stars');
    const bubble = h('div', 'pet-bubble');
    bubble.hidden = true;
    const svgNs = 'http://www.w3.org/2000/svg';
    const uid = widgetKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    const bgGradId = `petBg_${uid}`;
    const strokeGradId = `petStroke_${uid}`;
    const mkSvg = (tag, attrs) => {
      const el = document.createElementNS(svgNs, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      return el;
    };
    const bubbleSvg = mkSvg('svg', { class: 'pet-bubble-svg', 'aria-hidden': 'true' });
    const defs = document.createElementNS(svgNs, 'defs');
    const bgGrad = mkSvg('linearGradient', { id: bgGradId, x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
    bgGrad.append(
      mkSvg('stop', { offset: '0%', 'stop-color': '#0f172a', 'stop-opacity': '0.90' }),
      mkSvg('stop', { offset: '100%', 'stop-color': '#1e1b4b', 'stop-opacity': '0.92' }),
    );
    const strokeGrad = mkSvg('linearGradient', { id: strokeGradId, x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
    strokeGrad.append(
      mkSvg('stop', { offset: '0%', 'stop-color': '#c4b5fd', 'stop-opacity': '0.68' }),
      mkSvg('stop', { offset: '50%', 'stop-color': '#a78bfa', 'stop-opacity': '0.54' }),
      mkSvg('stop', { offset: '100%', 'stop-color': '#7dd3fc', 'stop-opacity': '0.50' }),
    );
    defs.append(bgGrad, strokeGrad);
    const bubbleGlow = mkSvg('path', { class: 'pet-bubble-glow' });
    const bubbleBody = mkSvg('path', { class: 'pet-bubble-body', fill: `url(#${bgGradId})`, stroke: `url(#${strokeGradId})` });
    bubbleSvg.append(defs, bubbleGlow, bubbleBody);
    const bubbleText = h('div', 'pet-bubble-text', '');
    bubble.append(bubbleSvg, bubbleText);

    const fxLayer = h('div', 'pet-fx');
    const snackEl = h('span', 'pet-snack', '🐟');
    snackEl.hidden = true;
    const lureEl = h('span', 'pet-lure', '🪄');
    lureEl.hidden = true;
    fxLayer.append(snackEl, lureEl);

    const canvas = document.createElement('canvas');
    canvas.className = 'pet-canvas';
    stage.append(stars, bubble, canvas, fxLayer);

    const actions = h('div', 'pet-actions');
    const btnPat = h('button', 'pet-btn', tp('Pat'));
    const btnScan = h('button', 'pet-btn', tp('Scan'));
    const btnPraise = h('button', 'pet-btn', tp('Praise'));
    const btnSnack = h('button', 'pet-btn pet-btn-icon', '🐟');
    const btnNap = h('button', 'pet-btn pet-btn-icon', '💤');
    const btnChat = h('button', 'pet-btn pet-btn-chat', tp('Chat'));
    for (const b of [btnPat, btnScan, btnPraise, btnSnack, btnNap, btnChat]) b.type = 'button';
    actions.append(btnPat, btnScan, btnPraise, btnSnack, btnNap, btnChat);

    const chatBar = h('form', 'pet-chat');
    chatBar.hidden = true;
    const chatInput = document.createElement('input');
    chatInput.type = 'text';
    chatInput.className = 'pet-input';
    chatInput.maxLength = 240;
    chatInput.autocomplete = 'off';
    chatInput.placeholder = t('w.pet.askPlaceholder');
    const chatSend = h('button', 'pet-send', tp('Send'));
    chatSend.type = 'submit';
    chatBar.append(chatInput, chatSend);

    box.append(head, stage, actions, chatBar);

    let alive = true;
    let atlas = null;
    let loadedKey = '';
    let animState = 'idle';
    let overrideKind = '';
    let overrideUntil = 0;
    let overrideSec = 0;
    let lastInteraction = Date.now();
    let roamX = 0; // -1 .. +1 normalized stage offset
    let roamDir = 1;
    let roamUntil = Date.now() + 4500;
    let roamWalking = false;
    let patrolPeekUntil = 0;
    let gazeIdx = null;
    let smoothGazeIdx = 30;
    let gazeUntil = 0;
    let wandActive = false;
    let wandX = 0.5;
    let wandY = 0.38;
    let prevBusyCount = 0;
    let lastNightLineAt = 0;
    let lastHotLineAt = 0;
    let lastAiLineAt = 0;
    let lastMusicLineAt = 0;
    let lastRainLineAt = 0;
    let lastNeglectAt = 0;
    let bubbleTimer = 0;
    let rafId = 0;
    let lastFrameAt = 0;
    let animSec = 0;
    let legacyLastStep = 0;
    let frameTick = 0;
    let sendingChat = false;

    let comboCount = 0;
    let lastPatAt = 0;
    let sleepPhase = 'none'; // 'none' | 'entering' | 'loop' | 'waking'
    let sleepPhaseSec = 0;
    let snack = { active: false, phase: 'drop', x: 0.72, y: 0.12, vy: 0, timer: 0 };
    let focusActive = false;
    let focusSec = 25 * 60;
    let focusAcc = 0;
    let lastFxSec = 0;

    let affection = clamp(Number(store.get('pb:pet:affection', 75)) || 75, 0, 100);
    const updateBond = (delta) => {
      if (delta) {
        affection = clamp(affection + delta, 0, 100);
        store.set('pb:pet:affection', affection);
      }
      bondEl.textContent = `♥ ${affection}`;
    };
    updateBond(0);

    const visible = () => !document.body.classList.contains('night') && pages[curPage] === page && !box.closest('.stack-item:not(.active)');

    const lines = () => {
      const zh = isZh();
      const id = atlas?.id || BUILTIN_ID;
      btnSnack.title = zh ? '投喂小鱼干' : 'Feed snack';
      btnNap.title = zh ? '哄睡 / 唤醒' : 'Sleep / Wake';
      moodEl.title = zh ? '点击切换 25 分钟专注伴学' : 'Click to toggle 25m focus companion';
      return id === BUILTIN_ID ? geminiLines(zh) : genericLines(zh, atlas?.displayName || id);
    };

    const petCssBox = (rect) => {
      const scaleFactor = box.dataset.scale === 'compact' ? 0.74 : box.dataset.scale === 'large' ? 0.94 : 0.86;
      const cellAspect = atlas ? (atlas.cellW / atlas.cellH) : (128 / 138);
      const targetH = rect.height * scaleFactor;
      const targetW = targetH * cellAspect;
      const drawW = Math.min(rect.width * 0.72, targetW);
      const drawH = drawW / cellAspect;
      const maxOffset = Math.max(0, (rect.width - drawW) * 0.36);
      const dx = (rect.width - drawW) * 0.5 + roamX * maxOffset;
      const dy = rect.height - drawH - 2;
      return { x: dx, y: dy, w: drawW, h: drawH };
    };

    const buildBubblePath = (bw, bh, side, relTailX, relTailY, pad) => {
      const x0 = pad;
      const y0 = pad;
      const x1 = pad + bw;
      const y1 = pad + bh;
      const r = clamp(Math.min(bw, bh) * 0.26, 9, 13);
      const bow = clamp(Math.min(bw, bh) * 0.02, 1.0, 2.2);
      const tailLen = 10;
      let outTipX = pad + bw * 0.5;
      let outTipY = pad + bh * 0.5;

      let d = `M ${(x0 + r).toFixed(1)} ${y0.toFixed(1)}`;
      d += ` Q ${(x0 + bw * 0.5).toFixed(1)} ${(y0 - bow).toFixed(1)} ${(x1 - r).toFixed(1)} ${y0.toFixed(1)}`;
      d += ` Q ${x1.toFixed(1)} ${y0.toFixed(1)} ${x1.toFixed(1)} ${(y0 + r).toFixed(1)}`;

      if (side === 'left') {
        const vSpreadL = Math.min(6, Math.max(3, (y1 - y0 - 2 * r) * 0.45));
        const baseYL = y1 - r - vSpreadL <= y0 + r + vSpreadL ? (y0 + y1) * 0.5 : clamp(pad + relTailY, y0 + r + vSpreadL, y1 - r - vSpreadL);
        const t1L = Math.max(y0 + r, baseYL - vSpreadL);
        const t2L = Math.min(y1 - r, baseYL + vSpreadL);
        const tipXL = x1 + tailLen;
        const tipYL = clamp(pad + relTailY, baseYL - 7, baseYL + 7);
        outTipX = tipXL;
        outTipY = tipYL;
        d += ` L ${x1.toFixed(1)} ${t1L.toFixed(1)}`;
        d += ` Q ${(x1 + tailLen * 0.52).toFixed(1)} ${(t1L + 1).toFixed(1)} ${tipXL.toFixed(1)} ${tipYL.toFixed(1)}`;
        d += ` Q ${(x1 + tailLen * 0.48).toFixed(1)} ${(t2L + 1).toFixed(1)} ${x1.toFixed(1)} ${t2L.toFixed(1)}`;
        d += ` L ${x1.toFixed(1)} ${(y1 - r).toFixed(1)}`;
      } else {
        d += ` Q ${(x1 + bow).toFixed(1)} ${(y0 + bh * 0.5).toFixed(1)} ${x1.toFixed(1)} ${(y1 - r).toFixed(1)}`;
      }
      d += ` Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${(x1 - r).toFixed(1)} ${y1.toFixed(1)}`;

      if (side === 'top') {
        const hSpread = Math.min(7, Math.max(3.5, (x1 - x0 - 2 * r) * 0.4));
        const baseX = x1 - r - hSpread <= x0 + r + hSpread ? (x0 + x1) * 0.5 : clamp(pad + relTailX, x0 + r + hSpread, x1 - r - hSpread);
        const tR = Math.min(x1 - r, baseX + hSpread);
        const tL = Math.max(x0 + r, baseX - hSpread);
        const tipXT = clamp(pad + relTailX, baseX - 7, baseX + 7);
        const tipYT = y1 + tailLen;
        outTipX = tipXT;
        outTipY = tipYT;
        d += ` L ${tR.toFixed(1)} ${y1.toFixed(1)}`;
        d += ` Q ${(tR + (tipXT - tR) * 0.45).toFixed(1)} ${(y1 + tailLen * 0.55).toFixed(1)} ${tipXT.toFixed(1)} ${tipYT.toFixed(1)}`;
        d += ` Q ${(tL + (tipXT - tL) * 0.45).toFixed(1)} ${(y1 + tailLen * 0.48).toFixed(1)} ${tL.toFixed(1)} ${y1.toFixed(1)}`;
        d += ` L ${(x0 + r).toFixed(1)} ${y1.toFixed(1)}`;
      } else {
        d += ` Q ${(x0 + bw * 0.5).toFixed(1)} ${(y1 + bow).toFixed(1)} ${(x0 + r).toFixed(1)} ${y1.toFixed(1)}`;
      }
      d += ` Q ${x0.toFixed(1)} ${y1.toFixed(1)} ${x0.toFixed(1)} ${(y1 - r).toFixed(1)}`;

      if (side === 'right') {
        const vSpreadR = Math.min(6, Math.max(3, (y1 - y0 - 2 * r) * 0.45));
        const baseYR = y1 - r - vSpreadR <= y0 + r + vSpreadR ? (y0 + y1) * 0.5 : clamp(pad + relTailY, y0 + r + vSpreadR, y1 - r - vSpreadR);
        const tB = Math.min(y1 - r, baseYR + vSpreadR);
        const tT = Math.max(y0 + r, baseYR - vSpreadR);
        const tipXR = x0 - tailLen;
        const tipYR = clamp(pad + relTailY, baseYR - 7, baseYR + 7);
        outTipX = tipXR;
        outTipY = tipYR;
        d += ` L ${x0.toFixed(1)} ${tB.toFixed(1)}`;
        d += ` Q ${(x0 - tailLen * 0.52).toFixed(1)} ${(tB + 1).toFixed(1)} ${tipXR.toFixed(1)} ${tipYR.toFixed(1)}`;
        d += ` Q ${(x0 - tailLen * 0.48).toFixed(1)} ${(tT + 1).toFixed(1)} ${x0.toFixed(1)} ${tT.toFixed(1)}`;
        d += ` L ${x0.toFixed(1)} ${(y0 + r).toFixed(1)}`;
      } else {
        d += ` Q ${(x0 - bow).toFixed(1)} ${(y0 + bh * 0.5).toFixed(1)} ${x0.toFixed(1)} ${(y0 + r).toFixed(1)}`;
      }
      d += ` Q ${x0.toFixed(1)} ${y0.toFixed(1)} ${(x0 + r).toFixed(1)} ${y0.toFixed(1)} Z`;
      return { d, tipX: outTipX - pad, tipY: outTipY - pad };
    };

    const layoutBubble = () => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const W = rect.width;
      const H = rect.height;
      const pet = petCssBox(rect);
      const headLeft = pet.x + pet.w * 0.24;
      const headRight = pet.x + pet.w * 0.76;
      const headX = pet.x + pet.w * 0.5;
      const curled = sleepPhase === 'entering' || sleepPhase === 'loop';
      const headY = pet.y + pet.h * (curled ? 0.60 : 0.30);

      const rightAvail = W - headRight - 8;
      const leftAvail = headLeft - 8;
      const side = Math.max(rightAvail, leftAvail) >= 96 ? (rightAvail >= leftAvail ? 'right' : 'left') : 'top';
      let maxW;
      if (side === 'top') {
        maxW = clamp(W - 14, 92, 240);
      } else {
        const sideAvail = side === 'right' ? rightAvail : leftAvail;
        maxW = clamp(Math.max(sideAvail, Math.min(W * 0.52, sideAvail + pet.w * 0.14)), 92, Math.min(236, W - 14));
      }

      const padX = 12;
      const padY = 9;
      const maxH = side === 'top' ? Math.max(48, Math.floor(H * 0.54)) : Math.max(52, Math.floor(H - 12));
      const lh = parseFloat(window.getComputedStyle(bubbleText).lineHeight) || 15.5;
      const maxLines = clamp(Math.floor((maxH - padY * 2 + 2) / lh), 2, 6);
      bubbleText.style.webkitLineClamp = String(maxLines);

      bubble.style.visibility = 'hidden';
      bubble.hidden = false;
      bubble.style.left = '0px';
      bubble.style.top = '0px';
      bubble.style.width = 'auto';
      bubble.style.height = 'auto';
      bubble.style.padding = '0px';
      bubbleText.style.maxWidth = `${Math.max(60, Math.floor(maxW - padX * 2))}px`;
      const rawTw = bubbleText.getBoundingClientRect().width;
      const bw = clamp(Math.ceil(rawTw) + padX * 2 + 4, 68, Math.max(68, Math.floor(maxW)));

      bubble.style.width = `${bw}px`;
      bubble.style.height = 'auto';
      bubble.style.padding = `${padY}px ${padX}px`;
      bubbleText.style.maxWidth = 'none';
      const bh = Math.max(34, Math.ceil(bubble.getBoundingClientRect().height) + 1);
      bubble.style.height = `${bh}px`;

      let bx;
      let by;
      let tailX;
      let tailY;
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

      const pad = 18;
      const geom = buildBubblePath(bw, bh, side, tailX - bx, tailY - by, pad);
      bubble.style.left = `${bx}px`;
      bubble.style.top = `${by}px`;
      bubble.style.transformOrigin = `${Math.round(geom.tipX)}px ${Math.round(geom.tipY)}px`;

      bubbleSvg.style.left = `${-pad}px`;
      bubbleSvg.style.top = `${-pad}px`;
      bubbleSvg.setAttribute('width', String(bw + pad * 2));
      bubbleSvg.setAttribute('height', String(bh + pad * 2));
      bubbleSvg.setAttribute('viewBox', `0 0 ${bw + pad * 2} ${bh + pad * 2}`);
      bubbleGlow.setAttribute('d', geom.d);
      bubbleBody.setAttribute('d', geom.d);
      bubble.style.visibility = '';
    };

    const say = (text, holdMs = 7000) => {
      if (o.showBubble === false || !text) {
        bubble.hidden = true;
        return;
      }
      bubble.classList.remove('pop');
      bubbleText.textContent = text;
      void bubble.offsetWidth;
      layoutBubble();
      void bubble.offsetWidth;
      bubble.classList.add('pop');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => {
        if (alive) bubble.hidden = true;
      }, holdMs);
    };

    const spawnFx = (symbols, yOffsetPct = 34) => {
      const rect = stage.getBoundingClientRect();
      const pet = rect.width ? petCssBox(rect) : null;
      const baseLeft = pet && rect.width ? ((pet.x + pet.w * 0.5) / rect.width) * 100 : 50;
      for (let i = 0; i < symbols.length; i++) {
        const sp = h('span', 'pet-spark', symbols[i]);
        const left = clamp(baseLeft + (Math.random() * 14 - 7), 8, 92);
        const top = clamp(yOffsetPct + (Math.random() * 14 - 7), 10, 86);
        sp.style.left = `${left}%`;
        sp.style.top = `${top}%`;
        sp.style.animationDelay = `${i * 70}ms`;
        fxLayer.appendChild(sp);
        setTimeout(() => sp.remove(), 1100);
      }
    };

    const setOverride = (state, durationMs, kind = '') => {
      animState = state;
      overrideKind = kind;
      overrideSec = 0;
      overrideUntil = Date.now() + durationMs;
      frameTick = 0;
    };

    const refreshMoodLabel = () => {
      const l = lines().moodLabel;
      let key = animState;
      if (sleepPhase === 'entering' || sleepPhase === 'loop') key = 'sleeping';
      else if (sleepPhase === 'waking') key = 'waking';
      else if (snack.active) key = 'snack';
      else if (overrideKind) key = overrideKind;
      else if (animState === 'idle' && roamWalking) key = 'patrol';
      else if (animState === 'idle' && focusActive) key = 'focus';
      else if (animState === 'running-left' || animState === 'running-right') key = 'running';

      moodEl.textContent = l[key] || l.idle;
      box.classList.toggle('pet-shy', animState === 'waving' || overrideKind === 'praise');
      box.classList.toggle('pet-nap', sleepPhase === 'entering' || sleepPhase === 'loop');
      box.classList.toggle('pet-night', isLateNight(new Date()));
    };

    const enterSleep = (silent = false) => {
      if (sleepPhase === 'entering' || sleepPhase === 'loop') return;
      snack.active = false;
      snackEl.hidden = true;
      roamWalking = false;
      overrideUntil = 0;
      overrideKind = '';
      sleepPhase = 'entering';
      sleepPhaseSec = 0;
      animState = 'sleeping';
      refreshMoodLabel();
      if (!silent) {
        spawnFx(['Zzz'], 50);
        say(pick(lines().sleep), 7500);
      }
    };

    const wakeFromSleep = (silent = false) => {
      if (sleepPhase !== 'entering' && sleepPhase !== 'loop') return;
      sleepPhase = 'waking';
      sleepPhaseSec = 0;
      animState = 'waking';
      refreshMoodLabel();
      if (!silent) {
        spawnFx(['✦', '♥'], 48);
        say(pick(lines().wake), 6500);
      }
    };

    const toggleFocus = (silent = false) => {
      focusActive = !focusActive;
      if (focusActive) {
        focusSec = 25 * 60;
        focusAcc = 0;
        focusBadge.textContent = '🍅 25:00';
        focusBadge.hidden = false;
        if (!silent) {
          spawnFx(['✦'], 32);
          say(pick(lines().focus), 6500);
        }
      } else {
        focusBadge.hidden = true;
      }
      refreshMoodLabel();
    };

    const ensureAtlas = () => {
      const targetId = (o.petId || '').trim() || cfg.pet?.defaultPetId || BUILTIN_ID;
      const rev = cfg.pet?.petsRev || '0';
      const nextKey = `${targetId}@${rev}`;
      if (nextKey === loadedKey) return;
      loadedKey = nextKey;
      loadPetAtlas(targetId, rev).then((loaded) => {
        if (!alive || nextKey !== loadedKey) return;
        atlas = loaded;
        nameEl.textContent = loaded.displayName || BUILTIN_ID;
        refreshMoodLabel();
        if (!bubbleText.textContent) say(pick(lines().greet), 5500);
      }).catch(() => {
        if (!alive) return;
        nameEl.textContent = targetId;
      });
    };

    const pokeTsundere = () => {
      comboCount = 0;
      comboBadge.hidden = true;
      roamWalking = false;
      setOverride('poke', 2600, 'poke');
      spawnFx(['💢'], 24);
      say(pick(lines().poke), 6500);
      refreshMoodLabel();
    };

    const doPat = (fromCanvas = false) => {
      haptic();
      const nowMs = Date.now();
      lastInteraction = nowMs;
      gazeUntil = 0;

      if (sleepPhase === 'entering' || sleepPhase === 'loop') {
        updateBond(1);
        wakeFromSleep(false);
        return;
      }
      if (sleepPhase === 'waking') return;

      comboCount = (nowMs - lastPatAt < 2600) ? comboCount + 1 : 1;
      lastPatAt = nowMs;

      if (fromCanvas && comboCount >= 5) {
        updateBond(1);
        pokeTsundere();
        return;
      }

      if (comboCount >= 2) {
        comboBadge.textContent = `Combo x${comboCount}`;
        comboBadge.hidden = false;
      } else {
        comboBadge.hidden = true;
      }

      updateBond(2);
      if (comboCount >= 3) {
        setOverride('review', 3000, 'combo');
        spawnFx(['♥', '♥', '✦', '✧']);
        say(pick(lines().combo), 6500);
      } else {
        setOverride(Math.random() < 0.3 ? 'jumping' : 'waving', 2800, 'pat');
        spawnFx(['✦', '♥', '✧']);
        say(pick(lines().pat), 6500);
      }
      refreshMoodLabel();
    };

    const doScan = () => {
      haptic();
      lastInteraction = Date.now();
      gazeUntil = 0;
      if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(true);
      const cpu = Math.round(D.state?.pc?.cpu ?? 0);
      const pc = D.state?.pc;
      const ram = pc?.ramTotalGb ? Math.round((pc.ramUsedGb / pc.ramTotalGb) * 100) : 0;
      const prev = affection;
      updateBond(1);
      // Keep Scan horizontally in place (no roamX change) for zero teleportation
      setOverride('review', 3600, 'scan');
      spawnFx(['✦', '◈']);
      say(lines().scan(cpu, ram, prev, affection), 7500);
      refreshMoodLabel();
    };

    const doPraise = () => {
      haptic();
      lastInteraction = Date.now();
      gazeUntil = 0;
      if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(true);
      updateBond(3);
      setOverride('waving', 3400, 'praise');
      spawnFx(['♥', '✦', '♥']);
      say(pick(lines().praise), 7000);
      refreshMoodLabel();
    };

    const doSnack = () => {
      haptic();
      lastInteraction = Date.now();
      gazeUntil = 0;
      if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(true);
      snack = {
        active: true,
        phase: 'drop',
        x: roamX >= 0 ? 0.24 : 0.76,
        y: 0.10,
        vy: 0,
        timer: 0,
      };
      snackEl.style.left = `${snack.x * 100}%`;
      snackEl.style.top = `${snack.y * 100}%`;
      snackEl.hidden = false;
      overrideUntil = 0;
      overrideKind = '';
      updateBond(2);
      say(pick(lines().snack), 6500);
      refreshMoodLabel();
    };

    const doNapToggle = () => {
      haptic();
      lastInteraction = Date.now();
      gazeUntil = 0;
      if (sleepPhase === 'entering' || sleepPhase === 'loop') {
        wakeFromSleep(false);
      } else {
        enterSleep(false);
      }
    };

    const updatePointerGaze = (clientX, clientY) => {
      if (!atlas || atlas.rows < 11) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const pet = petCssBox(rect);
      const cx = rect.left + pet.x + pet.w * 0.5;
      const cy = rect.top + pet.y + pet.h * 0.52;
      const dx = clientX - cx;
      const dy = clientY - cy;
      if (Math.hypot(dx, dy) < 10) return;
      const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      const target60 = (deg / 360) * 60;
      const diff60 = ((target60 - smoothGazeIdx + 90) % 60) - 30;
      smoothGazeIdx = (smoothGazeIdx + diff60 * 0.35 + 60) % 60;
      gazeIdx = Math.round(deg / 22.5) % 16;
      gazeUntil = Date.now() + 2400;
      if (wandActive) {
        wandX = clamp((clientX - rect.left) / rect.width, 0.1, 0.9);
        wandY = clamp((clientY - rect.top) / rect.height, 0.12, 0.78);
        lureEl.style.left = `${wandX * 100}%`;
        lureEl.style.top = `${wandY * 100}%`;
        lureEl.hidden = false;
      }
    };

    stage.addEventListener('pointerdown', (e) => {
      if (e.target !== stage && e.target !== canvas) return;
      wandActive = true;
      updatePointerGaze(e.clientX, e.clientY);
    });
    stage.addEventListener('pointermove', (e) => updatePointerGaze(e.clientX, e.clientY));
    const endWand = () => {
      wandActive = false;
      lureEl.hidden = true;
    };
    stage.addEventListener('pointerup', endWand);
    stage.addEventListener('pointerleave', endWand);
    stage.addEventListener('pointercancel', endWand);

    canvas.addEventListener('click', (e) => {
      e.stopPropagation();
      doPat(true);
    });
    moodEl.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      toggleFocus(false);
    });
    btnPat.addEventListener('click', (e) => { e.stopPropagation(); doPat(false); });
    btnScan.addEventListener('click', (e) => { e.stopPropagation(); doScan(); });
    btnPraise.addEventListener('click', (e) => { e.stopPropagation(); doPraise(); });
    btnSnack.addEventListener('click', (e) => { e.stopPropagation(); doSnack(); });
    btnNap.addEventListener('click', (e) => { e.stopPropagation(); doNapToggle(); });
    btnChat.addEventListener('click', (e) => {
      e.stopPropagation();
      haptic();
      chatBar.hidden = !chatBar.hidden;
      box.classList.toggle('pet-chat-open', !chatBar.hidden);
      if (!bubble.hidden) requestAnimationFrame(layoutBubble);
      if (!chatBar.hidden) setTimeout(() => chatInput.focus(), 40);
    });

    chatBar.addEventListener('submit', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const text = chatInput.value.trim();
      if (!text || sendingChat) return;
      haptic();
      lastInteraction = Date.now();
      chatInput.value = '';
      sendingChat = true;
      chatSend.disabled = true;
      if (sleepPhase === 'none') {
        setOverride('review', 5000);
        refreshMoodLabel();
      }
      say(t('w.pet.thinking'), 8000);

      const petId = atlas?.id || BUILTIN_ID;
      const pc = D.state?.pc;
      const cpu = Math.round(pc?.cpu ?? 0);
      const ram = pc?.ramTotalGb ? Math.round((pc.ramUsedGb / pc.ramTotalGb) * 100) : 0;
      const busy = (D.work?.sessions || []).filter((s) => s.status === 'busy' || s.status === 'shell').length;
      const ctxText = `CPU:${cpu}% RAM:${ram}% AI活跃:${busy} 亲密度:${affection} 时间:${new Date().toTimeString().slice(0, 5)}`;

      let replied = null;
      if (cfg.pet && cfg.pet.llmEnabled) {
        try {
          const qs = `widget=${encodeURIComponent(widgetKey)}&pet=${encodeURIComponent(petId)}&text=${encodeURIComponent(text)}&context=${encodeURIComponent(ctxText)}`;
          const res = await api(`/pets/chat?${qs}`, 'POST', 16000);
          if (res && res.ok && res.reply) replied = { mood: res.mood || 'waving', reply: res.reply };
        } catch (_) {}
      }

      if (!alive) return;
      if (!replied) replied = localOfflineReply(text, petId, atlas?.displayName || petId, affection, sleepPhase === 'entering' || sleepPhase === 'loop');
      updateBond(1);

      if (replied.action === 'snack') {
        doSnack();
        say(replied.reply, 8500);
      } else if (replied.action === 'sleep' || replied.mood === 'sleeping') {
        enterSleep(true);
        say(replied.reply, 8500);
      } else if (replied.action === 'wake') {
        wakeFromSleep(true);
        say(replied.reply, 8500);
      } else if (replied.action === 'focus') {
        if (!focusActive) toggleFocus(true);
        say(replied.reply, 8500);
      } else if (replied.action === 'poke') {
        pokeTsundere();
        say(replied.reply, 8500);
      } else if (replied.action === 'stargaze' || replied.mood === 'stargaze') {
        setOverride('stargaze', 5200, 'stargaze');
        spawnFx(['✦']);
        say(replied.reply, 9000);
      } else {
        if (sleepPhase === 'entering' || sleepPhase === 'loop') wakeFromSleep(true);
        setOverride(ROW_BY_STATE[replied.mood] != null ? replied.mood : 'waving', 3800);
        spawnFx(['✦']);
        say(replied.reply, 9000);
      }
      refreshMoodLabel();
      sendingChat = false;
      chatSend.disabled = false;
    });

    const applyVisibilityOptions = () => {
      const chatAllowed = o.allowChat !== false;
      btnChat.hidden = !chatAllowed;
      if (!chatAllowed) {
        chatBar.hidden = true;
        box.classList.remove('pet-chat-open');
      }
      if (o.showBubble === false) bubble.hidden = true;
      box.dataset.scale = o.scale === 'compact' || o.scale === 'large' ? o.scale : 'normal';
    };

    const drawFrame = (ts) => {
      if (!alive) return;
      if (!visible()) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(drawFrame);

      const is60 = Boolean(atlas && atlas.is60f);
      if (!is60 && ts - lastFrameAt < 140) return;

      const dt = lastFrameAt ? Math.min(is60 ? 0.05 : 0.4, (ts - lastFrameAt) / 1000) : (is60 ? 0.016 : 0.14);
      lastFrameAt = ts;
      animSec += dt;
      if (overrideKind) overrideSec += dt;
      if (comboCount > 0 && Date.now() - lastPatAt > 2600) {
        comboCount = 0;
        comboBadge.hidden = true;
      }
      if (focusActive) {
        focusAcc += dt;
        if (focusAcc >= 1) {
          focusAcc -= 1;
          focusSec = Math.max(0, focusSec - 1);
          const m = Math.floor(focusSec / 60);
          const s = focusSec % 60;
          focusBadge.textContent = `🍅 ${m}:${s < 10 ? '0' : ''}${s}`;
          if (focusSec === 0) toggleFocus(true);
        }
      }

      const nowMs = Date.now();
      if (overrideKind && nowMs >= overrideUntil) {
        overrideKind = '';
      }

      // Autonomous roaming & wand/snack motion
      if (snack.active) {
        roamWalking = false;
        if (snack.phase === 'drop') {
          snack.vy += dt * 0.95;
          snack.y = Math.min(0.68, snack.y + snack.vy * dt);
          snackEl.style.top = `${snack.y * 100}%`;
          const curNormX = 0.5 + roamX * 0.25;
          const dist = snack.x - curNormX;
          if (Math.abs(dist) > 0.04) {
            roamDir = dist > 0 ? 1 : -1;
            roamX = clamp(roamX + roamDir * dt * 1.15, -0.9, 0.9);
          } else {
            snack.phase = 'eat';
            snack.timer = 0;
            snackEl.hidden = true;
            spawnFx(['♥', '♪'], 40);
          }
        } else {
          snack.timer += dt;
          if (snack.timer >= 2.2) {
            snack.active = false;
            snackEl.hidden = true;
            refreshMoodLabel();
          }
        }
      } else if (wandActive && sleepPhase === 'none' && nowMs >= overrideUntil) {
        const curNormX = 0.5 + roamX * 0.25;
        const diff = wandX - curNormX;
        if (Math.abs(diff) > 0.06) {
          roamDir = diff > 0 ? 1 : -1;
          roamWalking = true;
          roamX = clamp(roamX + roamDir * dt * 0.85, -0.9, 0.9);
        } else {
          roamWalking = false;
        }
      } else if (sleepPhase === 'none' && nowMs >= overrideUntil) {
        if (o.roam !== false && animState === 'idle' && bubble.hidden) {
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
          if (o.roam === false) roamX = 0;
        }
      }

      if (!atlas) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 4);
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const ctx2d = canvas.getContext('2d');
      ctx2d.clearRect(0, 0, cw, ch);
      ctx2d.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in ctx2d) ctx2d.imageSmoothingQuality = 'high';

      const pet = petCssBox(rect);
      let drawW = Math.round(pet.w * dpr);
      let drawH = Math.round(pet.h * dpr);
      let dx = Math.round(pet.x * dpr);
      let dy = Math.round(pet.y * dpr);

      if (is60) {
        const F = atlas.framesPerAct || 60;
        const f60 = (sec, fps) => Math.floor(sec * (fps || 60)) % F;
        let act = ACT_60.idle;
        let frame = 0;
        let offX = 0;
        let offY = 0;
        let scaleX = 1;
        let scaleY = 1;
        let rot = 0;
        let shadowRatio = 0.24;

        if (sleepPhase !== 'none') {
          sleepPhaseSec += dt;
          if (sleepPhase === 'entering') {
            const un = clamp(sleepPhaseSec / 1.35, 0, 1);
            act = ACT_60.sleepEnter;
            frame = Math.min(F - 1, Math.floor(un * (F - 1)));
            shadowRatio = 0.24 + un * 0.18;
            if (un >= 1) {
              sleepPhase = 'loop';
              sleepPhaseSec = 0;
              animState = 'sleeping';
            }
          } else if (sleepPhase === 'loop') {
            act = ACT_60.sleepLoop;
            frame = f60(sleepPhaseSec, 36);
            const br = Math.sin(sleepPhaseSec * 1.7);
            scaleY = 1 + br * 0.016;
            scaleX = 1 - br * 0.007;
            shadowRatio = 0.42;
            if (animSec - lastFxSec >= 1.1) {
              lastFxSec = animSec;
              spawnFx(['Zzz'], 54);
            }
          } else if (sleepPhase === 'waking') {
            const uw = clamp(sleepPhaseSec / 2.85, 0, 1);
            if (uw < 1) {
              const uwEased = uw < 0.5 ? uw : 0.5 + 0.5 * (1 - Math.pow(1 - (uw - 0.5) * 2, 1.35));
              act = ACT_60.sleepWake;
              frame = Math.min(F - 1, Math.floor(uwEased * F));
              shadowRatio = 0.42 - uwEased * 0.18;
            } else {
              sleepPhase = 'none';
              animState = 'idle';
              act = ACT_60.idle;
              frame = f60(animSec, 42);
              refreshMoodLabel();
            }
          }
        } else if (snack.active) {
          if (snack.phase === 'drop') {
            act = roamDir > 0 ? ACT_60['running-right'] : ACT_60['running-left'];
            frame = f60(animSec, 60);
          } else if (snack.timer < 0.55) {
            act = ACT_60.jumping;
            frame = f60(snack.timer, 60);
            offY = -Math.sin((snack.timer / 0.55) * Math.PI) * 14 * dpr;
          } else {
            act = ACT_60.review;
            frame = f60(snack.timer - 0.55, 52);
          }
        } else if (overrideKind === 'poke') {
          if (overrideSec < 0.45) {
            act = ACT_60['running-left'];
            frame = f60(overrideSec, 56);
            offX = -(overrideSec / 0.45) * 18 * dpr;
          } else if (overrideSec < 1.95) {
            act = ACT_60.waiting;
            frame = f60(overrideSec - 0.45, 42);
            offX = -18 * dpr;
            rot = -0.032;
          } else {
            const back = clamp((overrideSec - 1.95) / 0.65, 0, 1);
            act = back < 1 ? ACT_60['running-right'] : ACT_60.idle;
            frame = f60(overrideSec - 1.95, 56);
            offX = -18 * (1 - back) * dpr;
          }
        } else if (overrideKind === 'praise') {
          if (overrideSec < 0.45) {
            act = ACT_60.jumping;
            frame = f60(overrideSec, 54);
            offY = -Math.sin((overrideSec / 0.45) * Math.PI) * 9 * dpr;
          } else if (overrideSec < 2.2) {
            act = ACT_60.waving;
            frame = f60(overrideSec - 0.45, 52);
            rot = Math.sin(animSec * 2.6) * 0.028;
          } else {
            act = ACT_60.gaze;
            frame = 48;
            rot = Math.sin(animSec * 1.8) * 0.02;
          }
        } else if (overrideKind === 'pat' || overrideKind === 'combo') {
          const squish = overrideSec < 0.25 ? Math.sin((overrideSec / 0.25) * Math.PI) * 0.10 : 0;
          scaleY = 1 - squish;
          scaleX = 1 + squish * 0.65;
          rot = Math.sin(animSec * 3.5) * 0.032;
          act = overrideKind === 'combo' ? ACT_60.review : (ACT_60[animState] ?? ACT_60.waving);
          frame = f60(animSec, 54);
        } else if (animState === 'idle' && !roamWalking && (wandActive || (nowMs < gazeUntil && gazeIdx !== null))) {
          act = ACT_60.gaze;
          frame = Math.floor(smoothGazeIdx) % F;
        } else if (animState === 'idle' && !roamWalking && nowMs < patrolPeekUntil) {
          act = ACT_60.gaze;
          frame = roamDir > 0 ? 45 : 15;
        } else if (animState === 'idle' && roamWalking && nowMs >= overrideUntil) {
          act = roamDir > 0 ? ACT_60['running-right'] : ACT_60['running-left'];
          frame = f60(animSec, 60);
        } else if (animState === 'music') {
          const beat = Math.sin(animSec * 5.2);
          rot = beat * 0.048;
          scaleY = 1 + Math.abs(beat) * 0.035;
          scaleX = 1 / scaleY;
          offY = -Math.abs(beat) * 4.5 * dpr;
          act = ACT_60.waving;
          frame = f60(animSec, 52);
          if (animSec - lastFxSec >= 0.65) {
            lastFxSec = animSec;
            spawnFx([Math.random() < 0.5 ? '♪' : '♫'], 34);
          }
        } else if (animState === 'stargaze') {
          act = ACT_60.stargaze;
          frame = Math.floor(((animSec % 2.8) / 2.8) * F) % F;
          offY = Math.sin(animSec * 1.8) * 1.3 * dpr;
        } else if (animState === 'peek') {
          act = ACT_60.review;
          frame = f60(animSec, 46);
          const zoom = 1.12;
          scaleX = zoom;
          scaleY = zoom;
          offY = Math.sin(animSec * 2.4) * 1.6 * dpr;
        } else if (animState === 'running') {
          act = ACT_60.running;
          frame = f60(animSec, 60);
          offY = (-6 + Math.sin(animSec * 3.8) * 3.5) * dpr;
          rot = Math.sin(animSec * 3.8) * 0.022;
        } else if (animState === 'jumping') {
          const jp = animSec % 1.0;
          const arc = Math.sin(jp * Math.PI);
          act = ACT_60.jumping;
          frame = Math.floor(jp * F) % F;
          offY = -arc * 14 * dpr;
          scaleY = jp < 0.14 ? 0.92 : 1 + arc * 0.04;
          scaleX = 1 / scaleY;
        } else if (animState === 'failed') {
          act = ACT_60.failed;
          frame = f60(animSec, 60);
          offX = Math.sin(animSec * 26) * 2.0 * dpr;
          rot = Math.sin(animSec * 22) * 0.022;
          if (animSec - lastFxSec >= 0.55) {
            lastFxSec = animSec;
            spawnFx(['♨'], 26);
          }
        } else {
          act = ACT_60[animState] != null ? ACT_60[animState] : ACT_60.idle;
          frame = f60(animSec, act === ACT_60.idle || act === ACT_60.waiting ? 42 : 54);
        }

        // Low-alpha (<80/255) background FX so spritePixelXBounds remains clean
        if (animState === 'music') {
          const bars = 16;
          const bwBar = cw / bars;
          ctx2d.fillStyle = 'rgba(139, 92, 246, 0.24)';
          for (let b = 0; b < bars; b++) {
            const amp = (0.35 + 0.65 * Math.abs(Math.sin(animSec * 5.2 + b * 0.6))) * ch * 0.12;
            ctx2d.fillRect(b * bwBar + 2 * dpr, ch - amp, Math.max(2 * dpr, bwBar - 4 * dpr), amp);
          }
        } else if (animState === 'stargaze') {
          ctx2d.strokeStyle = 'rgba(125, 211, 252, 0.22)';
          ctx2d.lineWidth = Math.max(1, dpr);
          for (let r = 0; r < 10; r++) {
            const rx = ((r * 61 * dpr + animSec * 50 * dpr) % (cw + 20 * dpr)) - 10 * dpr;
            const ry = ((r * 43 * dpr + animSec * 190 * dpr) % (ch + 16 * dpr)) - 8 * dpr;
            ctx2d.beginPath();
            ctx2d.moveTo(rx, ry);
            ctx2d.lineTo(rx - 3 * dpr, ry + 9 * dpr);
            ctx2d.stroke();
          }
        } else if (overrideKind === 'scan' || animState === 'peek') {
          const wave = (animSec % 1.4) / 1.4;
          ctx2d.strokeStyle = `rgba(125, 211, 252, ${(0.24 * (1 - wave)).toFixed(2)})`;
          ctx2d.lineWidth = 1.6 * dpr;
          ctx2d.beginPath();
          ctx2d.arc(dx + drawW * 0.5, dy + drawH * 0.44, (14 + wave * 38) * dpr, 0, Math.PI * 2);
          ctx2d.stroke();
        } else if (focusActive) {
          ctx2d.strokeStyle = `rgba(167, 139, 250, ${(0.18 + 0.08 * Math.sin(animSec * 2)).toFixed(2)})`;
          ctx2d.lineWidth = 1.5 * dpr;
          ctx2d.beginPath();
          ctx2d.arc(dx + drawW * 0.5, dy + drawH * 0.52, drawH * 0.44, 0, Math.PI * 2);
          ctx2d.stroke();
        }

        // Ground shadow (low alpha below y=0.90)
        ctx2d.save();
        ctx2d.fillStyle = 'rgba(10, 12, 24, 0.34)';
        ctx2d.beginPath();
        ctx2d.ellipse(
          Math.round(dx + drawW * 0.5 + offX),
          Math.round(ch - 4 * dpr),
          Math.max(2, Math.round(drawW * shadowRatio * (1 - Math.abs(offY) / Math.max(1, ch * 2)))),
          Math.max(2, Math.round(drawH * 0.035)),
          0, 0, Math.PI * 2,
        );
        ctx2d.fill();
        ctx2d.restore();

        const atlasCol = frame % atlas.atlasCols;
        const atlasRow = act * atlas.subRows + Math.floor(frame / atlas.atlasCols);
        ctx2d.save();
        ctx2d.translate(dx + drawW * 0.5 + offX, dy + drawH + offY);
        ctx2d.rotate(rot);
        ctx2d.scale(scaleX, scaleY);
        ctx2d.drawImage(
          atlas.img,
          atlasCol * atlas.cellW, atlasRow * atlas.cellH, atlas.cellW, atlas.cellH,
          -drawW * 0.5, -drawH, drawW, drawH,
        );
        ctx2d.restore();
      } else {
        let row = ROW_BY_STATE[animState] != null ? ROW_BY_STATE[animState] : 0;
        let col = 0;
        const showGaze = animState === 'idle' && !roamWalking && nowMs < gazeUntil && gazeIdx !== null && atlas.rows >= 11;
        if (showGaze) {
          row = 9 + Math.floor(gazeIdx / COLS);
          col = gazeIdx % COLS;
        } else {
          if (animState === 'idle' && roamWalking && nowMs >= overrideUntil) {
            row = roamDir > 0 ? ROW_BY_STATE['running-right'] : ROW_BY_STATE['running-left'];
          }
          const activeCols = atlas.frameMap[row] || [0];
          if (ts - legacyLastStep >= 140) {
            legacyLastStep = ts;
            frameTick++;
          }
          col = activeCols[frameTick % activeCols.length];
        }
        ctx2d.save();
        ctx2d.fillStyle = 'rgba(10, 12, 24, 0.36)';
        ctx2d.beginPath();
        ctx2d.ellipse(Math.round(dx + drawW * 0.5), Math.round(ch - 4 * dpr), Math.max(2, Math.round(drawW * 0.24)), Math.max(2, Math.round(drawH * 0.035)), 0, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.restore();
        ctx2d.drawImage(
          atlas.img,
          col * atlas.cellW, row * atlas.cellH, atlas.cellW, atlas.cellH,
          dx, dy, drawW, drawH,
        );
      }
    };

    const ensureLoop = () => {
      if (alive && visible() && !rafId) {
        lastFrameAt = 0;
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const evaluateState = () => {
      const nowMs = Date.now();
      const now = new Date();
      const sessions = D.work?.sessions || [];
      const busyCount = sessions.filter((s) => s.status === 'busy' || s.status === 'shell').length;
      const waitingCount = sessions.filter((s) => s.status === 'waiting').length + (approvals?.length || 0);
      const cpu = D.state?.pc?.cpu ?? 0;
      const cpuTemp = D.state?.pc?.cpuTemp ?? 0;
      const playingMusic = D.state?.media?.playing === true;
      const weatherCode = D.weather?.current?.weather_code ?? 0;
      const rainyWeather = typeof weatherCode === 'number' && weatherCode >= 51;
      const l = lines();

      if (sleepPhase === 'entering' || sleepPhase === 'loop') {
        if (cpu >= 88 || cpuTemp >= 85 || waitingCount > 0) {
          wakeFromSleep(true);
        } else {
          refreshMoodLabel();
          return;
        }
      }

      if (o.reactAi !== false) {
        if (prevBusyCount > 0 && busyCount === 0 && waitingCount === 0) {
          setOverride('jumping', 4500, 'victory');
          spawnFx(['✦', '★']);
          say(pick(l.aiDone), 7500);
        }
        prevBusyCount = busyCount;

        if (nowMs >= overrideUntil && sleepPhase === 'none' && !snack.active) {
          if (cpu >= 88 || cpuTemp >= 85) {
            animState = 'failed';
            if (nowMs - lastHotLineAt > 45_000) {
              lastHotLineAt = nowMs;
              say(pick(l.hotLoad), 7000);
            }
          } else if (waitingCount > 0) {
            animState = 'waiting';
            if (nowMs - lastAiLineAt > 35_000) {
              lastAiLineAt = nowMs;
              say(pick(l.aiWait), 7000);
            }
          } else if (busyCount > 0) {
            animState = Math.floor(nowMs / 12_000) % 2 === 0 ? 'running' : 'peek';
            if (nowMs - lastAiLineAt > 40_000) {
              lastAiLineAt = nowMs;
              say(pick(l.aiBusy), 7000);
            }
          } else if (playingMusic) {
            animState = 'music';
            if (nowMs - lastMusicLineAt > 60_000) {
              lastMusicLineAt = nowMs;
              say(pick(l.music), 6500);
            }
          } else if (rainyWeather) {
            animState = 'stargaze';
            if (nowMs - lastRainLineAt > 90_000) {
              lastRainLineAt = nowMs;
              say(pick(l.stargaze), 7000);
            }
          } else {
            animState = 'idle';
          }
        }
      } else if (nowMs >= overrideUntil && sleepPhase === 'none' && !snack.active) {
        animState = 'idle';
      }

      if (animState === 'idle' && sleepPhase === 'none' && !snack.active) {
        if (isLateNight(now) && nowMs - lastInteraction > 45_000) {
          enterSleep(nowMs - lastNightLineAt <= 120_000);
          if (nowMs - lastNightLineAt > 120_000) {
            lastNightLineAt = nowMs;
            say(pick(l.night), 9000);
          }
        } else if (nowMs - lastInteraction > 180_000 && nowMs - lastNeglectAt > 120_000) {
          lastNeglectAt = nowMs;
          roamWalking = true;
          roamUntil = nowMs + 4000;
          say(pick(l.neglect), 8000);
        }
      }

      refreshMoodLabel();
    };

    applyVisibilityOptions();
    ensureAtlas();
    ensureLoop();

    return {
      update() {
        if (!alive) return;
        applyVisibilityOptions();
        ensureAtlas();
        evaluateState();
        ensureLoop();
      },
      destroy() {
        alive = false;
        clearTimeout(bubbleTimer);
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      },
    };
  },
};
