// Spa City Sparkle: boot. Loads settings, starts the Pixi stage, loads art, wires input and screens.
import { loadSave } from './ui/save.js';
import { VIEW, initStage, buildVectorTextures, requestRender, IS_ANDROID } from './view/stage.js';
import { PLAY, bindInput, handleKey, playFrame, levelById, layoutAndBuild, armBooster } from './ui/play.js';
import { UI, showTitle, showPause, wireUi, applySettings, enterLevel, showMap, dismissModal, trapTab } from './ui/screens.js';
import { installHooks, HOOK } from './ui/hooks.js';
import { initPad } from './ui/pad.js';
import { unlockAudio, pauseAudio, resumeAudio } from './audio.js';
import { ensurePack, artBusy, disableArt } from './art.js';

const params = new URLSearchParams(location.search);
// Last resort for an uncaught error or a failed boot: a card with a Reload button instead of a blank or frozen screen.
function showFatal() {
  if (document.getElementById('fatal')) return;
  const d = document.createElement('div');
  d.id = 'fatal'; d.className = 'modal'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Something went wrong');
  d.innerHTML = '<div class="card"><h2>Something went wrong</h2><p>Spa City Sparkle hit an unexpected error. Reload the page to start again.</p><div class="actions"><button class="btn" data-focus>Reload</button></div></div>';
  (document.getElementById('app') || document.body).appendChild(d);
  const b = d.querySelector('button');
  b.addEventListener('click', () => location.reload());
  b.focus();
}
window.addEventListener('error', (e) => { if (e.error) showFatal(); });
window.addEventListener('unhandledrejection', () => showFatal());
async function boot() {
  window.__game = undefined;
  document.documentElement.classList.toggle('android', IS_ANDROID); // keeps buttons and the board's pieces out of the Back-gesture edge strips (--edge-guard)
  loadSave();
  applySettings();
  HOOK.artReady = () => !artBusy();
  if (params.get('art') === '0') disableArt();
  try {
    await initStage(document.getElementById('stage'), params.get('renderer') === 'canvas' ? 'canvas' : 'webgl');
  } catch (e) {
    VIEW.failed = true;
    document.getElementById('screen').innerHTML = '<div class="card" style="margin:20vh auto;max-width:420px"><h2>WebGL needed</h2><p>Spa City Sparkle draws its board with WebGL, and this browser has it turned off. Turn on hardware acceleration in the browser settings, then reload this page.</p><div class="actions"><button class="btn" data-focus>Reload</button></div></div>';
    document.querySelector('#screen [data-focus]').addEventListener('click', () => location.reload());
    return;
  }
  buildVectorTextures(1);
  VIEW.onFrame = playFrame;
  bindInput(VIEW.app.canvas);
  wireUi();
  initPad();
  document.querySelectorAll('.booster').forEach((b) => b.addEventListener('click', (e) => { unlockAudio(); armBooster(b.dataset.booster); if (e.detail) b.blur(); })); // a mouse or touch click lets go of the button so Enter goes back to the board; a key press keeps it
  window.addEventListener('pointerdown', unlockAudio, { passive: true, capture: true }); // the first touch anywhere starts the title theme
  window.addEventListener('keydown', (e) => {
    unlockAudio();
    if (document.getElementById('tip') && (e.key === 'Enter' || e.key === 'Escape')) { document.querySelector('#tip [data-act="ok"]').click(); e.preventDefault(); return; }
    if (UI.modalOpen) {
      if (e.key === 'Escape') { if (!e.repeat) dismissModal(); e.preventDefault(); } else if (e.key === 'Tab') trapTab(e);
      return;
    }
    if ((e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && PLAY.selected < 0 && !PLAY.anim && !PLAY.armed && !PLAY.pendingEncore)) && UI.scene === 'game') { showPause(); e.preventDefault(); return; }
    if (handleKey(e)) e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAudio(); else resumeAudio(); requestRender(); });
  window.addEventListener('pagehide', pauseAudio);
  window.addEventListener('pageshow', () => { if (!document.hidden) resumeAudio(); });
  await ensurePack('core');
  const lv = params.get('level') && levelById(params.get('level'));
  if (lv) enterLevel(lv, { seed: +(params.get('seed') || 1) });
  else if (params.get('scene') === 'map') showMap();
  else showTitle();
  installHooks(); // last: the harness starts driving the game as soon as window.__game appears
  requestRender();
}

boot().catch(showFatal);
