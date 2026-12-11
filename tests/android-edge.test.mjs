// Android: a tap or a drag that starts inside the system Back-gesture strip at either side edge is read as Back and leaves the game
// (REPORT 2026-12-10). On Android no button starts inside that strip, the board keeps its pieces out of it, and one stray Back
// while a level is being played is caught: it closes an open dialog or says how to leave, and the next Back leaves.
const GUARD = 32; // CSS px kept clear at each side edge (Android's strip is 24 dp by default, ~32 dp at high sensitivity)
const SIZES = [[412, 915], [915, 412], [863, 256]]; // portrait phone, the same phone on its side, the site's landscape player frame
const WIN_BOARD = ['a b a d e', 'c a c e d', 'd e b d c', 'e d c b e', 'b c e a d']; // (1,1) up to (1,0) lines up three of kind 0

const bg = (t, o) => t.game('backGuard', o);
const settle = (t, ms = 150) => t.page.waitForTimeout(ms);
async function sizeTo(t, w, h) {
  await t.page.setViewportSize({ width: w, height: h });
  await t.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await settle(t, 200);
}
// Every visible control on screen: its distance from each side edge, and whether it sits off the bottom or top of the window.
// Controls inside a scroller (the title menu and dialog cards on a short screen, the map) that are scrolled out of view are skipped.
const controls = (t) => t.page.evaluate(() => [...document.querySelectorAll('#tray button, #hud button, #screen button, #screen [role=button], #modal button, #tip button')]
  .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
  .map((e) => {
    const q = e.getBoundingClientRect();
    const name = e.id || e.dataset.act || e.dataset.booster || e.dataset.tab || e.dataset.toggle || e.className.split(' ')[0] || e.tagName;
    return { name, l: q.left, r: innerWidth - q.right, t: q.top, b: innerHeight - q.bottom, w: q.width, fixed: !!e.closest('#tray, #hud, .map-top') };
  })
  .filter((c) => c.w > 1 && c.t < innerHeight && c.b < innerHeight));
async function checkEdges(t, tag) {
  const vw = t.page.viewportSize().width;
  const cs = await controls(t);
  t.expect(cs.length > 0, `${tag}: controls found`);
  for (const c of cs) {
    const need = c.w > 0.6 * vw ? 12 : GUARD; // a full-width menu button may keep a smaller margin
    t.expect(c.l >= need - 0.5 && c.r >= need - 0.5, `${tag}: ${c.name} clears both side strips (left ${c.l.toFixed(0)}, right ${c.r.toFixed(0)}, need ${need})`);
    if (c.fixed) t.expect(c.t >= -0.5 && c.b >= -0.5, `${tag}: ${c.name} inside the window (top ${c.t.toFixed(0)}, bottom ${c.b.toFixed(0)})`);
  }
  await t.checkLayout();
}
async function checkBoard(t, tag, min = GUARD) {
  const s = await t.state(), L = s.layout, vw = t.page.viewportSize().width;
  const left = L.bx, right = vw - (L.bx + L.cell * L.cols);
  t.expect(left >= min && right >= min, `${tag}: the board's pieces clear both side strips (left ${left}, right ${right}, cell ${L.cell})`);
  return L;
}
// A press on the backdrop above the board: a user activation (the guard needs one before it may add a history entry) that touches no piece.
async function tapBackdrop(t) {
  const L = (await t.state()).layout;
  const p = L.portrait ? { x: L.W / 2, y: L.by - 10 } : { x: L.W - 6, y: 6 };
  await t.page.mouse.click(p.x, p.y);
  await settle(t);
}
async function freshBoard(t, opts = {}) {
  await t.game('newGame', { level: 'w1-01', seed: 3, tips: false });
  await t.game('act', 'board', WIN_BOARD, { moves: 6, goals: [{ type: 'score', need: 1e9 }], ...opts });
  await t.waitIdle();
}

export const tests = [
  {
    name: 'android-01 buttons and the board stay out of the Back-gesture strips',
    viewports: ['desktop'],
    async run(t) {
      await t.waitIdle();
      await bg(t, { android: true });
      await t.game('act', 'progress', { 'w1-01': { stars: 3, best: 9000 } });
      for (const [w, h] of SIZES) {
        const tag = `${w}x${h}`;
        await sizeTo(t, w, h);
        await t.game('scene', 'title'); await t.waitIdle();
        await checkEdges(t, `${tag} title`);
        await t.game('scene', 'map'); await t.waitIdle(); await settle(t, 300);
        await checkEdges(t, `${tag} map`);
        if (w === 412) await t.shot('android-map-412x915');
        for (const level of ['w1-02', 'w1-07']) { // an 8-wide board with a shaped outline and a full 9x9
          await t.game('newGame', { level, seed: 3, tips: false }); await t.waitIdle();
          await checkEdges(t, `${tag} ${level}`);
          await checkBoard(t, `${tag} ${level}`);
          if (level === 'w1-02') await t.shot(`android-play-${tag}`);
        }
        await t.game('scene', 'pause'); await t.waitIdle();
        await checkEdges(t, `${tag} pause`);
        await t.game('newGame', { level: 'w1-01', seed: 3 }); await t.waitIdle(); // the basics tip over the board
        await checkEdges(t, `${tag} tip`);
      }
      await bg(t, { android: false });
    },
  },
  {
    name: 'android-02 off Android the board and tray keep their layout',
    viewports: ['desktop'],
    async run(t) {
      await sizeTo(t, 412, 915);
      await t.game('newGame', { level: 'w1-07', seed: 3, tips: false }); await t.waitIdle();
      const off = (await t.state()).layout;
      const trayOff = await t.page.evaluate(() => document.querySelector('.booster').getBoundingClientRect().left);
      t.equal([off.cell, off.bx], [44, 8], '9x9 at 412 px: 44 px cells from 8 px, as before');
      t.expect(Math.abs(trayOff - 12) < 1, `the tray starts 12 px in, as before (${trayOff.toFixed(1)})`);
      await bg(t, { android: true }); await settle(t);
      const on = (await t.state()).layout;
      t.expect(on.cell < off.cell && on.bx >= GUARD, `on Android the board steps in (cell ${on.cell}, left ${on.bx})`);
      const b = await t.page.evaluate(() => [...document.querySelectorAll('#tray .booster')].map((e) => e.getBoundingClientRect()).map((q) => [q.width, q.height]));
      for (const [bw, bh] of b) t.expect(bw >= 44 && bh >= 44, `boosters stay at least 44 px (${bw.toFixed(0)}x${bh.toFixed(0)})`);
      await bg(t, { android: false }); await settle(t);
      t.equal((await t.state()).layout.bx, 8, 'turning Android off puts the board back');
    },
  },
  {
    name: 'android-03 one stray Back is caught while a level is live',
    viewports: ['desktop'],
    async run(t) {
      // Put a page before the game so a Back that is not caught has somewhere to go.
      const url = t.page.url();
      await t.page.goto('about:blank');
      await t.page.goto(url, { waitUntil: 'load' });
      await t.page.waitForFunction(() => !!window.__game, null, { timeout: 15000 });
      await t.waitIdle();
      await freshBoard(t);

      t.expect(!(await bg(t)).armed, 'off Android the guard never arms');
      await tapBackdrop(t);
      let g = await bg(t);
      t.expect(!g.armed && !g.onEntry, 'off Android a press adds no history entry');

      await bg(t, { android: true });
      t.expect(!(await bg(t)).armed, 'not armed before a press');
      await tapBackdrop(t);
      g = await bg(t);
      t.expect(g.armed && g.onEntry && g.arms === 1 && g.live, `a press on a live board arms the guard ${JSON.stringify(g)}`);
      const before = await t.state();

      await t.page.evaluate(() => history.back());
      await settle(t, 300);
      g = await bg(t);
      let s = await t.state();
      t.expect(g.caught === 1 && !g.armed, `the first Back is caught ${JSON.stringify(g)}`);
      t.equal(s.scene, 'game', 'still on the board after the first Back');
      t.equal([s.hash, s.movesUsed, s.movesLeft, s.score], [before.hash, before.movesUsed, before.movesLeft, before.score], 'the level is untouched');
      t.expect(/again to leave/.test(await t.page.evaluate(() => document.getElementById('toast').textContent)), 'a toast says how to leave');
      t.expect(await t.page.evaluate(() => document.getElementById('toast').classList.contains('show')), 'the toast is showing');
      await t.shot('android-back-caught', { wait: false });

      // Back closes an open dialog before anything else: Pause resumes.
      await t.page.click('#btn-pause');
      await t.waitIdle();
      t.equal((await t.state()).scene, 'pause', 'paused');
      t.expect((await bg(t)).armed, 'the press that opened Pause re-armed the guard');
      await t.page.evaluate(() => { document.getElementById('toast').classList.remove('show'); document.getElementById('toast').textContent = ''; });
      await t.page.evaluate(() => history.back());
      await settle(t, 300);
      s = await t.state();
      t.equal([s.scene, s.modal], ['game', false], 'Back closed the Pause card and stayed on the board');
      t.expect(!/again to leave/.test(await t.page.evaluate(() => document.getElementById('toast').textContent)), 'no toast when Back closed a dialog');
      t.equal((await bg(t)).caught, 2, 'counted as a caught Back');

      // A tip from Della is closed the same way.
      await tapBackdrop(t);
      await t.game('act', 'tip', 'cascade');
      t.expect((await t.state()).tip, 'tip open');
      t.expect((await bg(t)).armed, 'armed again');
      await t.page.evaluate(() => history.back());
      await settle(t, 300);
      s = await t.state();
      t.equal([s.tip, s.scene], [false, 'game'], 'Back closed the tip and stayed on the board');

      // Unarmed, Back leaves as usual.
      t.expect(!(await bg(t)).armed, 'not armed again until the next press');
      await t.page.evaluate(() => { setTimeout(() => history.back(), 0); }); // the page goes away under the call, so let it return first
      await t.page.waitForURL('about:blank', { timeout: 5000 });
      t.equal(t.page.url(), 'about:blank', 'the next Back leaves the page');
    },
  },
  {
    name: 'android-04 the guard steps aside on the title, the map and when a level ends',
    viewports: ['desktop'],
    async run(t) {
      await t.waitIdle();
      await bg(t, { android: true });
      await t.page.mouse.click(6, 6);
      await settle(t);
      t.expect(!(await bg(t)).armed, 'a press on the title screen does not arm');
      const len = await t.page.evaluate(() => history.length);

      await freshBoard(t);
      await tapBackdrop(t);
      t.expect((await bg(t)).armed, 'armed in a live level');
      await t.game('scene', 'title');
      await settle(t, 300);
      let g = await bg(t);
      t.expect(!g.armed && !g.onEntry && !g.live, `the title screen disarms and steps off the entry ${JSON.stringify(g)}`);
      t.equal(g.caught, 0, 'stepping off is not counted as a caught Back');
      t.equal(await t.page.evaluate(() => history.length), len + 1, 'one entry was added and is now forward history');

      await freshBoard(t);
      await tapBackdrop(t);
      t.expect((await bg(t)).armed, 'armed again');
      await t.game('scene', 'pause'); await t.waitIdle();
      await t.page.click('#modal [data-act="map"]');
      await settle(t, 300);
      g = await bg(t);
      t.equal((await t.state()).scene, 'map', 'Save & quit went to the map');
      t.expect(!g.armed && !g.onEntry, `the map disarms ${JSON.stringify(g)}`);
      await t.page.mouse.click(6, 300);
      await settle(t);
      t.expect(!(await bg(t)).armed, 'a press on the map does not arm');

      // A winning move: the Encore and the result card are the end of the level.
      await freshBoard(t, { goals: [{ type: 'collect', kind: 0, need: 3 }], stars: [100, 200, 1e9] });
      await tapBackdrop(t);
      t.expect((await bg(t)).armed, 'armed one move from a win');
      await t.game('act', 'swap', [1, 1], [1, 0]);
      // The engine is past 'play' as soon as the move applies; the Encore (and the disarm) start when the move's animation ends.
      await t.page.waitForFunction(() => { const s = window.__game.getState(); return s.encore !== null || s.phase === 'won'; }, null, { timeout: 15000, polling: 50 });
      t.equal((await t.state()).encore, 'waiting', 'the Encore is about to play');
      await settle(t, 100);
      g = await bg(t);
      t.expect(!g.armed && !g.onEntry && !g.live, `the Encore disarms ${JSON.stringify(g)}`);
      await t.waitIdle(15000);
      t.equal((await t.state()).phase, 'won', 'won');
      await t.page.mouse.click(6, 6);
      await settle(t);
      t.expect(!(await bg(t)).armed, 'a press on the win card does not arm');

      // A lost level: the result card disarms too.
      await freshBoard(t);
      await tapBackdrop(t);
      t.expect((await bg(t)).armed, 'armed');
      await t.game('scene', 'lose');
      await settle(t, 300);
      g = await bg(t);
      t.expect(!g.armed && !g.onEntry && !g.live, `the lose card disarms ${JSON.stringify(g)}`);
      t.equal(g.caught, 0, 'no Back was caught along the way');
      await bg(t, { android: false });
    },
  },
];
