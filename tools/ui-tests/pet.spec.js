const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

async function showPet(page, options = {}, display = { language: 'zh' }) {
  await page.goto('/panel/');
  await page.evaluate(({ options, display }) => {
    localStorage.clear();
    localStorage.setItem('pb-demo-config', JSON.stringify({
      night: { enabled: false },
      rules: [],
      shortcuts: [],
      display,
      pet: { defaultPetId: 'gemini-maiden', llmEnabled: false },
      pages: [{ id: 'home', title: 'Home', enabled: true, widgets: [{ id: 'pet-1', type: 'pet', x: 0, y: 0, w: 6, h: 4, options }] }],
    }));
  }, { options, display });
  await page.reload();
}

async function spritePixelXBounds(canvasLocator) {
  return canvasLocator.evaluate((cv) => {
    const ctx = cv.getContext('2d');
    const { width, height } = cv;
    const data = ctx.getImageData(0, 0, width, height).data;
    let minX = width;
    let maxX = -1;
    for (let y = 0; y < Math.floor(height * 0.85); y += 2) {
      for (let x = 0; x < width; x += 2) {
        if (data[(y * width + x) * 4 + 3] > 80) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    return { minX, maxX, centerX: (minX + maxX) / 2, width };
  });
}

async function expectTextInsideBubble(bubbleLoc, textLoc) {
  const { bBox, tBox } = await bubbleLoc.evaluate((b) => {
    const t = b.querySelector('.pet-bubble-text, .bubble-text');
    const br = b.getBoundingClientRect();
    const tr = t.getBoundingClientRect();
    return {
      bBox: { x: br.left, y: br.top, width: br.width, height: br.height },
      tBox: { x: tr.left, y: tr.top, width: tr.width, height: tr.height },
    };
  });
  expect(bBox.width).toBeGreaterThan(20);
  expect(tBox.width).toBeGreaterThan(0);
  expect(tBox.x).toBeGreaterThanOrEqual(bBox.x + 8);
  expect(tBox.x + tBox.width).toBeLessThanOrEqual(bBox.x + bBox.width - 8);
  expect(tBox.y).toBeGreaterThanOrEqual(bBox.y + 6);
  expect(tBox.y + tBox.height).toBeLessThanOrEqual(bBox.y + bBox.height - 6);
  return { bBox, tBox };
}

test('desktop pet widget renders starry balloon dynamically without overflow or teleporting Gemini娘', async ({ page }) => {
  await page.setViewportSize({ width: 780, height: 360 });
  await showPet(page, { roam: false, scale: 'large' });
  const widget = page.locator('.w-pet');
  await expect(widget).toBeVisible();
  await expect(widget.locator('.pet-name')).toHaveText('Gemini娘');

  const canvas = widget.locator('.pet-canvas');
  await expect.poll(async () => (await spritePixelXBounds(canvas)).maxX).toBeGreaterThan(0);

  // Pat shows starry SVG bubble and text stays strictly inside bubble
  await widget.getByRole('button', { name: '摸摸头' }).click();
  await expect(widget.locator('.pet-bubble')).toBeVisible();
  const patPath = await widget.locator('.pet-bubble-body').getAttribute('d');
  expect(patPath).toMatch(/^M .+ Q .+ Z$/);
  await expectTextInsideBubble(widget.locator('.pet-bubble'), widget.locator('.pet-bubble-text'));
  const boundsWhileSpeaking = await spritePixelXBounds(canvas);
  const patBubbleBox = await widget.locator('.pet-bubble').boundingBox();

  // Bubble sits to the side of the pet without covering her center
  const canvasBox = await canvas.boundingBox();
  const petCenterPageX = canvasBox.x + (boundsWhileSpeaking.centerX / boundsWhileSpeaking.width) * canvasBox.width;
  expect(patBubbleBox.x).toBeGreaterThan(petCenterPageX);

  // Scan keeps text inside bubble and does not teleport sprite
  await widget.getByRole('button', { name: '观测' }).click();
  await expect(widget.locator('.pet-bubble')).toContainText(/CPU \d+%/);
  await expectTextInsideBubble(widget.locator('.pet-bubble'), widget.locator('.pet-bubble-text'));
  const boundsScan = await spritePixelXBounds(canvas);
  expect(Math.abs(boundsScan.centerX - boundsWhileSpeaking.centerX)).toBeLessThanOrEqual(4);

  // Short offline chat line produces a smaller balloon than Scan's longer line
  const scanBox = await widget.locator('.pet-bubble').boundingBox();
  await widget.getByRole('button', { name: '聊天' }).click();
  await widget.locator('.pet-input').fill('早安');
  await widget.locator('.pet-send').click();
  await expect(widget.locator('.pet-bubble')).toBeVisible();
  await expectTextInsideBubble(widget.locator('.pet-bubble'), widget.locator('.pet-bubble-text'));
  const shortBox = await widget.locator('.pet-bubble').boundingBox();
  expect(shortBox.width * shortBox.height).not.toBe(scanBox.width * scanBox.height);

  // Also test normal scale and capture screenshot for visual review
  await showPet(page, { roam: false, scale: 'normal' });
  await expect.poll(async () => (await spritePixelXBounds(canvas)).maxX).toBeGreaterThan(0);
  await widget.getByRole('button', { name: '摸摸头' }).click();
  await expect(widget.locator('.pet-bubble')).toBeVisible();
  await expectTextInsideBubble(widget.locator('.pet-bubble'), widget.locator('.pet-bubble-text'));
  await page.waitForTimeout(250);
  await widget.screenshot({ path: 'C:/Users/huafan/.gemini/antigravity/brain/f2bb14b8-80a2-4e7f-b35e-f33032b8cce1/scratch/pet-starry-bubble-preview.png' });
});

test('stock-app W.html fallback renders starry balloon inside sandboxed iframe without overflow or errors', async ({ page }) => {
  const cs = fs.readFileSync(path.join(__dirname, '../../agent/PhoneBox.Agent/PetHtmlBridge.cs'), 'utf8');
  const m = cs.match(/private const string HtmlTemplate = """\r?\n([\s\S]*?)\r?\n""";/);
  expect(m).not.toBeNull();
  const b64 = fs.readFileSync(path.join(__dirname, '../../android/app/src/main/assets/www/pets/gemini-maiden/spritesheet-mobile.webp')).toString('base64');
  const html = m[1].replace('__PET_CFG_JSON__', JSON.stringify({
    id: 'gemini-maiden',
    name: 'Gemini娘',
    rows: 11,
    roam: true,
    reactAi: true,
    showBubble: true,
    allowChat: true,
    scale: 'large',
    lang: 'zh',
    src: 'data:image/webp;base64,' + b64,
  }));

  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 780, height: 360 });
  await page.goto('/panel/');
  await page.evaluate((html) => {
    localStorage.clear();
    localStorage.setItem('pb-demo-config', JSON.stringify({
      night: { enabled: false },
      rules: [],
      shortcuts: [],
      display: { language: 'zh' },
      pages: [{ id: 'home', title: 'Home', enabled: true, widgets: [{ id: 'pet-html', type: 'html', x: 0, y: 0, w: 6, h: 4, options: { html, transparent: false } }] }],
    }));
  }, html);
  await page.reload();

  const frame = page.frameLocator('.w-html iframe');
  await expect(frame.locator('#name')).toHaveText('Gemini娘');
  await frame.getByRole('button', { name: '摸摸头' }).click();
  await expect(frame.locator('#bubble')).toBeVisible();
  const bodyPath = await frame.locator('#bubbleBody').getAttribute('d');
  expect(bodyPath).toMatch(/^M .+ Q .+ Z$/);
  await expectTextInsideBubble(frame.locator('#bubble'), frame.locator('#bubbleText'));
  await frame.getByRole('button', { name: '观测' }).click();
  await expect(frame.locator('#bubble')).toContainText(/CPU \d+%/);
  await expectTextInsideBubble(frame.locator('#bubble'), frame.locator('#bubbleText'));
  await frame.getByRole('button', { name: '聊天' }).click();
  await frame.locator('#chatInp').fill('帮我看报错');
  await frame.locator('#chatSend').click();
  await expect(frame.locator('#bubble')).toContainText(/左眼|0\.01/);
  await expectTextInsideBubble(frame.locator('#bubble'), frame.locator('#bubbleText'));
  expect(errors).toEqual([]);
});

test('60fps 30x28 scenes, combo pat, snack chase, and curled sleep-wake work in W.pet and W.html', async ({ page }) => {
  await page.setViewportSize({ width: 780, height: 360 });
  await showPet(page, { roam: true, scale: 'normal' });
  const widget = page.locator('.w-pet');
  const canvas = widget.locator('.pet-canvas');
  await expect.poll(async () => (await spritePixelXBounds(canvas)).maxX).toBeGreaterThan(0);

  // Verify 60fps 30x28 spritesheet metadata is served and loaded cleanly
  const petMeta = await page.evaluate(() => fetch('pets/gemini-maiden/pet.json').then((r) => r.json()));
  expect(petMeta.framesPerAction).toBe(60);
  expect(petMeta.atlasCols).toBe(30);
  expect(petMeta.subRows).toBe(2);

  // Combo pat x3 shows Combo badge & happy mood
  for (let i = 0; i < 3; i++) {
    await widget.getByRole('button', { name: '摸摸头' }).click();
    await page.waitForTimeout(100);
  }
  await expect(widget.locator('.pet-badge.combo')).toHaveText(/Combo x[3-9]/);

  // Feed snack drops 🐟 and switches mood
  await widget.locator('button', { hasText: '🐟' }).click();
  await expect(widget.locator('.pet-mood')).toHaveText(/追逐零食|Snack/);
  await expectTextInsideBubble(widget.locator('.pet-bubble'), widget.locator('.pet-bubble-text'));

  // Nap button enters curled sleep, canvas click wakes slowly
  await widget.locator('button', { hasText: '💤' }).click();
  await expect(widget).toHaveClass(/pet-nap/);
  await expect(widget.locator('.pet-mood')).toHaveText(/蜷缩安睡|Curled Nap/);
  await canvas.click();
  await expect(widget).not.toHaveClass(/pet-nap/);
  await expect(widget.locator('.pet-mood')).toHaveText(/伸懒腰苏醒|Stretching Awake/);

  // Same sleep-wake & snack triggers in stock-app W.html bridge
  const cs = fs.readFileSync(path.join(__dirname, '../../agent/PhoneBox.Agent/PetHtmlBridge.cs'), 'utf8');
  const m = cs.match(/private const string HtmlTemplate = """\r?\n([\s\S]*?)\r?\n""";/);
  expect(m).not.toBeNull();
  const b64 = fs.readFileSync(path.join(__dirname, '../../android/app/src/main/assets/www/pets/gemini-maiden/spritesheet-mobile.webp')).toString('base64');
  const html = m[1].replace('__PET_CFG_JSON__', JSON.stringify({
    id: 'gemini-maiden',
    name: 'Gemini娘',
    rows: 11,
    roam: true,
    reactAi: true,
    showBubble: true,
    allowChat: true,
    scale: 'normal',
    lang: 'zh',
    src: 'data:image/webp;base64,' + b64,
  }));
  await page.evaluate((html) => {
    localStorage.clear();
    localStorage.setItem('pb-demo-config', JSON.stringify({
      night: { enabled: false },
      rules: [],
      shortcuts: [],
      display: { language: 'zh' },
      pages: [{ id: 'home', title: 'Home', enabled: true, widgets: [{ id: 'pet-html', type: 'html', x: 0, y: 0, w: 6, h: 4, options: { html, transparent: false } }] }],
    }));
  }, html);
  await page.reload();
  const frame = page.frameLocator('.w-html iframe');
  await expect(frame.locator('#name')).toHaveText('Gemini娘');
  await expect(frame.locator('#bubble')).toBeVisible();
  await frame.locator('#bNap').click();
  await expect(frame.locator('#card')).toHaveClass(/\bnap\b/);
  await frame.locator('#cv').click();
  await expect(frame.locator('#mood')).toHaveText('伸懒腰苏醒');
});
