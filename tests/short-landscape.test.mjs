// Short landscape frames: the website's landscape player on a phone held sideways is about 863x256 CSS px (844x300 on others).
// The compact HUD fills the left column there, so the tray moves to its own column at the right and the board sits between the two
// (REPORT "Fix: short-landscape layout (2026-12-11)"). Before, the tray covered the HUD's star bar, score and "Next star at" text.
const SIZES = [[863, 256], [844, 300]];
const GUARD = 32; // Android's Back-gesture strip (see android-edge.test.mjs)
const TRAY = ['#btn-pause', '#btn-mute', '.booster[data-booster=hammer]', '.booster[data-booster=line]', '.booster[data-booster=shuffle]', '.booster[data-booster=plus5]'];
const HUD = ['.hud-moves', '.hud-level', '.hud-goals', '.thermo', '.hud-score-n', '#hud-next'];

const settle = (t, ms = 150) => t.page.waitForTimeout(ms);
async function sizeTo(t, w, h) {
  await t.page.setViewportSize({ width: w, height: h });
  await t.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await settle(t, 200);
}
const boxes = (t, sels) => t.page.evaluate((sels) => Object.fromEntries(sels.map((s) => {
  const e = document.querySelector(s);
  if (!e || !e.getClientRects().length) return [s, null];
  const q = e.getBoundingClientRect();
  return [s, { l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height }];
})), sels);
const overlap = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
const fmt = (q) => `${q.l.toFixed(0)},${q.t.toFixed(0)} ${q.w.toFixed(0)}x${q.h.toFixed(0)}`;

async function checkPlay(t, tag, android) {
  const { innerWidth: W, innerHeight: H } = await t.page.evaluate(() => ({ innerWidth, innerHeight }));
  const B = await boxes(t, ['#hud', '#tray', ...HUD, ...TRAY]);
  const L = (await t.state()).layout;
  const board = { l: L.bx, t: L.by, r: L.bx + L.cell * L.cols, b: L.by + L.cell * L.rows };
  t.expect(!overlap(B['#hud'], B['#tray']), `${tag}: HUD panel (${fmt(B['#hud'])}) and tray panel (${fmt(B['#tray'])}) do not overlap`);
  t.expect(!overlap(B['#hud'], board) && !overlap(B['#tray'], board), `${tag}: the board (${board.l}-${board.r}) sits between the HUD (right ${B['#hud'].r.toFixed(0)}) and the tray (left ${B['#tray'].l.toFixed(0)})`);
  t.expect(B['#hud'].b <= H + 0.5, `${tag}: the HUD fits the height (bottom ${B['#hud'].b.toFixed(0)} of ${H})`);
  t.expect(L.cell >= 24, `${tag}: pieces stay big enough to read and tap (cell ${L.cell})`);
  for (const s of TRAY) {
    const q = B[s];
    t.expect(q && q.l >= -0.5 && q.t >= -0.5 && q.r <= W + 0.5 && q.b <= H + 0.5, `${tag}: ${s} fully inside the window (${q && fmt(q)})`);
    t.expect(Math.min(q.w, q.h) >= 40, `${tag}: ${s} keeps a usable size (${q.w.toFixed(0)}x${q.h.toFixed(0)})`);
    for (const h of HUD) if (B[h]) t.expect(!overlap(B[h], q), `${tag}: ${s} does not cover ${h}`);
    for (const o of TRAY) if (o < s) t.expect(!overlap(B[o], q), `${tag}: ${s} and ${o} do not overlap`);
    if (android) t.expect(q.l >= GUARD - 0.5 && W - q.r >= GUARD - 0.5, `${tag}: ${s} clears both Back strips (left ${q.l.toFixed(0)}, right ${(W - q.r).toFixed(0)})`);
  }
  if (android) t.expect(board.l >= GUARD && W - board.r >= GUARD, `${tag}: the board's pieces clear both Back strips (left ${board.l}, right ${W - board.r})`);
  await t.checkLayout();
}
// The action buttons of a card (or the map's top bar) are fully on screen without scrolling.
async function checkInView(t, tag, sel) {
  const r = await t.page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length)
    .map((e) => { const q = e.getBoundingClientRect(); return { n: e.dataset.act || e.className.split(' ')[0], t: q.top, b: q.bottom, l: q.left, r: q.right, W: innerWidth, H: innerHeight }; }), sel);
  t.expect(r.length > 0, `${tag}: buttons found (${sel})`);
  for (const c of r) t.expect(c.t >= -0.5 && c.b <= c.H + 0.5 && c.l >= -0.5 && c.r <= c.W + 0.5, `${tag}: ${c.n} on screen (top ${c.t.toFixed(0)}, bottom ${c.b.toFixed(0)})`);
}

export const tests = [
  {
    name: 'short-01 short landscape: the tray, HUD and board do not overlap, with and without the Android insets',
    viewports: ['desktop'],
    async run(t) {
      await t.waitIdle();
      await t.game('act', 'progress', { 'w1-01': { stars: 3, best: 9000 } });
      for (const android of [false, true]) {
        await t.game('backGuard', { android });
        for (const [w, h] of SIZES) {
          const tag = `${w}x${h}${android ? ' android' : ''}`;
          await sizeTo(t, w, h);
          for (const level of ['w1-02', 'w1-07', 'w6-10']) { // 8 wide with a shaped outline, a full 9x9, a world-6 HUD
            await t.game('newGame', { level, seed: 3, tips: false }); await t.waitIdle();
            await checkPlay(t, `${tag} ${level}`, android);
            if (level === 'w1-07') await t.shot(`short-play-${w}x${h}${android ? '-android' : ''}`);
          }
          await t.game('scene', 'freesoak'); await t.waitIdle(); // no star bar, no move limit
          await checkPlay(t, `${tag} free soak`, android);
          await t.game('newGame', { level: 'w1-01', seed: 3, tips: false }); await t.waitIdle();
          await t.game('act', 'tip', 'basics'); await settle(t, 200);
          await checkInView(t, `${tag} tip`, '#tip button');
          await t.game('scene', 'map'); await t.waitIdle();
          await checkInView(t, `${tag} map`, '.map-top button');
          await t.game('newGame', { level: 'w1-07', seed: 3, tips: false }); await t.waitIdle();
          await t.game('scene', 'win'); await t.waitIdle(); await settle(t, 1200);
          await checkInView(t, `${tag} win card`, '#modal [data-act]');
          await t.game('newGame', { level: 'w1-07', seed: 3, tips: false }); await t.waitIdle();
          await t.game('scene', 'lose'); await t.waitIdle(); await settle(t, 600);
          await checkInView(t, `${tag} lose card`, '#modal [data-act]');
          if (!android) await t.shot(`short-lose-${w}x${h}`);
        }
      }
      await t.game('backGuard', { android: false });
    },
  },
  {
    name: 'short-02 the right-hand tray is for short frames only: a 412 px tall landscape keeps the tray under the HUD',
    viewports: ['desktop'],
    async run(t) {
      await t.waitIdle();
      for (const [w, h, right] of [[863, 256, true], [844, 300, true], [915, 412, false], [844, 390, false]]) {
        await sizeTo(t, w, h);
        await t.game('newGame', { level: 'w1-07', seed: 3, tips: false }); await t.waitIdle();
        const B = await boxes(t, ['#hud', '#tray']);
        const L = (await t.state()).layout;
        if (right) {
          t.expect(Math.abs(w - B['#tray'].r - 24) < 1 && B['#tray'].l > L.bx + L.cell * L.cols, `${w}x${h}: the tray is a column at the right, past the board (${fmt(B['#tray'])})`);
        } else {
          t.expect(Math.abs(B['#tray'].l - 24) < 1 && B['#tray'].t >= B['#hud'].b - 0.5, `${w}x${h}: the tray stays at the left, under the HUD (${fmt(B['#tray'])})`);
          t.equal(L.bx, Math.round(292 + (w - 292 - L.cell * L.cols) / 2), `${w}x${h}: the board is centred right of the HUD column, as before`);
        }
      }
    },
  },
];
