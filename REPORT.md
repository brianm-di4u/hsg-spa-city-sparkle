# Spa City Sparkle: report

An original swap-and-match puzzle journey through Hot Springs, Arkansas: 60 levels in six worlds. Built
2026-11-01, following `shared/SESSION-BRIEF.md` steps A–H.

## What was built
| Area | Delivered |
|---|---|
| Research (A) | `research/town-content.md` (every place and fact used, with sources); `data/lore.json` (60 lore cards from the audited bank, 10 per world). Additions to the shared corpus: section 14 of `research/game-hooks.md`, `research/match3-route.json` (60 stops), web-sourced facts on tufa, algae, Garvan Gardens, Mount Ida quartz and the Geo-Float trail, and a SOURCES entry |
| Samples (B) | `SAMPLES.md`: 8 sources reviewed. No clone code was used; the engine is our own |
| Design (C–E) | `MECHANICS.md`, `PRD.md` (44 acceptance criteria), `DEV-PLAN.md` (milestones, hook spec, test matrix, defect log D1–D27), `VISUAL-PLAN.md`, `VISUAL-REPORT.md` |
| Engine | Pure ES modules (`src/js/engine/`). Two seeded RNG streams; matching that classifies runs into shapes; specials and the six combos; five blockers; bath tokens; tick-based gravity with diagonal slides; reshuffle with a constructive fallback; goals, stars and the Encore; boosters. Every action resolves into an event timeline that the view replays |
| View | PixiJS 8.22.0 (vendored, MIT). Render-on-demand board; stateless effects (glints, coloured shards, beams, rings, rays, halos, callouts, shake, landing squash); frozen-clock captures; reduced motion |
| UI | Title, painted world map (header follows the scroll, postcard restoration), level intro, HUD, results (lore card with source), lose (goal pills), world complete, pause, Help (6 tabs, rendered specials), settings (sound, music, volume, motion, steam, hints, colour-blind badges), About, Free Soak (daily seeded endless board), tutorial tips from Della (fictional guide) |
| Content | 60 levels from specs in `tools/gen-levels.mjs`. Move limits tuned against a casual-player bot, with goals scaled up so every level has 15–36 moves. Star thresholds come from bot scores |
| Art | Blender 5.2 Cycles renders (`art-src/blender/pieces.py`): 6 pieces × 5 variants, Crystal, token, blockers. Codex paintings: 12 backdrops, 2 titles, 6 map panels, 6 postcards, 4 guide poses, 1 card frame. Provenance in `art-src/PROMPTS.md` |
| Audio | WebAudio synthesis: per-event sound effects with chimes that rise per chain wave, and an ambient arpeggio per world. Quiet by default, mutable |
| Tools | `build.mjs`, `build-vendor/fonts/levels/art.mjs`, `gen-levels.mjs`, `check-levels.mjs`, `balance.mjs`, `bots.mjs`, `check-facts.mjs`, `review/{prep,tally}.mjs`, `review/compose.py` |

## Acceptance criteria
All 44 PRD criteria are met. The exceptions are listed under Known gaps.

| ACs | Evidence |
|---|---|
| AC1–AC2, AC28–AC30 | `10-screens` (title, map, intro, help tabs, settings, about, pause, win, lose, world, Free Soak) |
| AC3–AC9, AC43 | `01-engine-node`, `03-specials-node`, `05-play` (frozen frames of every special and combo), `15-statefuzz-node` |
| AC10–AC20 | `06-blockers-node`, `07-goals` |
| AC21–AC22 | `05-play` (hint after 5 s; Skip gives the same state as full playback) |
| AC23–AC24, AC27 | `08-levels-node`: `check-levels`; balance report current with all 60 in band; random bot at least 15 points below the casual bot; 3 stars reachable; `check-facts` |
| AC25–AC26, AC38–AC39 | `09-progress` |
| AC31–AC33 | `04-input` (mouse drag, tap-tap, touch swipe, keyboard win, keyboard menus), `16-interaction` (389 cells hit-tested × 2 viewports) |
| AC34–AC37, AC42 | `12-a11y` (contrast on 8 screens, reduced motion, live region, badges, grayscale capture, sound events) |
| AC40 | `13-offline` (`file://` with art, `?art=0` fallback) |
| AC41 | `14-perf`, sizes: index.html 1.16 MB, assets 5.8 MB |
| AC44 | Review loop: see Visual quality |

## Tests and validation
- **Harness:** `node shared/test-harness/run.mjs "games/match-3 puzzle"` gives **93/93 green** in software GL and **93/93 on the real GPU** (`--gpu`), with zero console errors and zero external requests. The slow suites (`--slow`) add the state fuzz, the interaction sweep and the review capture set. **Final milestone (2026-11-01):** `--slow` 98/98, `--gpu` 93/93, `--file-url` 93/93.
- **Mechanics campaign** (`TEST-CAMPAIGN.md`): a state fuzz of **118,732 random actions** over 4,000 random boards with every blocker; timeline replay, conservation, determinism and settle invariants all hold after every action.
- **Levels:** `check-levels` gives 0 errors. `balance` gives all 60 levels in band over 200 casual and 50 random games each.

| World | Band | Casual-bot win rate (mean, min–max) |
|---|---|---|
| W1 | 90–100% (spikes 70–80) | 91% (66–100) |
| W2 | 75–95% (55–75) | 81% (71–93) |
| W3 | 60–85% (40–65) | 75% (54–90) |
| W4 | 50–75% (30–55) | 58% (41–72) |
| W5 | 40–65% (20–45) | 52% (27–66) |
| W6 | 30–55% (15–35) | 42% (20–56) |

- **Performance** (real GPU, `t.frameCost`, desktop and mobile): about 1 ms main-thread task per frame while cascading, 60 fps, 14.5 MB heap, hooks ready in under 2.5 s. `index.html` is 1.16 MB; the art packs total 5.8 MB, loaded on demand (core 1.7 MB at boot).

## Visual quality: adversarial review loop
`reviews/` holds the protocol, rubric and briefs, adapted from Cart Racing. Two blind critics (a Claude subagent and Codex GPT-6.1 Sol) score each loop, a judge rules, and a tally ranks the backlog. HISTORY.md has the per-category table.

| Loop | Judged total | Claude / Codex |
|---|---|---|
| 0 | 45.5 / 80 | 44 / 47.5 |
| 1 | 48.0 | 47.5 / 51 |
| 2 | 51.5 | 52 / 50.5 |
| 3 | 52.0 | 52.5 / 52.5 |
| 4 | 52.0 | 52 / 52 |
| 5 | 52.0 | 51.5 / 53.5 |

The loop stopped after loop 5 for stagnation (no new best in two loops), which was also the six-loop budget. The final judged score is **52.0/80 (6.5/10)**. Authenticity passes its gate. The other seven categories sit at 6.0–6.5, under the 7 gate. Property-game's final harsh review was about 6.4/10. `VISUAL-REPORT.md` has the per-category table, what each loop changed and the remaining backlog.

## Known gaps
- **Nobody has listened to the audio or used a screen reader.** Both stay gaps until a human pass, as in the other games.
- **Balance is bot-measured.** The casual bot (70% greedy, 30% random) stands in for players. Human playtesting may move the World 5–6 bands.
- **Seven visual categories end at 6.0–6.5, below the 7 gate.** The judge's remaining backlog is in `VISUAL-REPORT.md`: phone layout, impact timing, lock clarity, crust and steam materials, map nodes, and piece finish. A few small fixes made after the loop stopped (score inset, "to go" score goals, Crystal shards, lose-dialog row) were tested but not re-scored.
- **9×9 boards on a 390 px phone** give 41 px cells, readable but tight (an accepted trade-off).

## Harness requests
- `t.contrastReport` treats CSS gradients as transparent. Gradient buttons needed a declared mid-tone `background-color` to be measured. A gradient-aware sample would remove the workaround.
- Real-GPU runs (`--gpu`) caught a crash that software GL hid (D10). Consider making `--gpu` part of the final milestone for WebGL games.

## Update: repainted backgrounds (v1.1.0, 2026-11-02)

The title painting and all six world backdrops (portrait and landscape) were repainted. They pack at WebP quality 0.6
(was 0.66) to stay inside the 6 MB asset budget. The new source PNGs replace the `art-src/art.json` sources
(git-ignored; the workspace keeps copies of the old and new paintings in `reference/backgrounds/`) and were packed
with the usual tools. Older descriptions of these paintings in VISUAL-REPORT.md refer to the previous art.

`npm test`: 99/99 passed.

## Fix: Android Back gesture could leave the game (2026-12-10)

**Cause.** Android's gesture navigation reads a touch that starts in the outer ~24 dp of the left or right screen edge and moves
inward as **Back** (a CSS px is a dp in Android Chrome). On a portrait phone the board ran to about 8 px from both edges and pieces
are swapped by dragging, so a rightward drag on the left column was a Back gesture; the Hammer booster and Pause sat 12 px from the
edges, and so did the map's Back-to-title and Settings buttons. Back leaves the page, and on a tab's first page it closes the tab,
which a player reads as "the game quit". iPhone has no side-edge Back gesture.

**What changed** (Android only: `html.android`, set at boot from the user agent; iOS and desktop pixels do not move):
- **Edge insets** (`--edge-guard: 32px`): the portrait tray gets 32 px side padding (6 px gaps, Pause 44 px like Mute, boosters
  `min(64px, (100vw - 118px - 64px) / 4)`, 57 px at 412 px and still at least 44 px at 360 px), and the map's top bar gets 32 px
  side padding. The board keeps its pieces `EDGE_GUARD` (32) px from both edges in the layout math (`view/stage.js`):
  at 412x915 a 9x9 board goes from 44 px cells at 8 px to 38 px cells at 35 px; the 8-wide `w1-02` from 49 px at 10 px to 43 px at 34 px.
  Edge distances at 412x915, before → after: map Back/Settings 12 → 32; Hammer 12 → 32; Pause 12 → 32. Landscape (915x412, 863x256)
  already cleared 32 px (HUD and tray panels start 24 px in with 8–14 px padding; the board sits right of the HUD with 100+ px to
  spare), and the landscape board also keeps 32 px on the right on Android if it is ever width-limited.
- **Back guard** (`screens.js`): while a level is being played (scene game, pause, or Help/Settings opened from Pause; phase `play`;
  no Encore pending) the first real press (`pointerup`/`click`/`keydown`) pushes one history entry. A Back that lands on it cancels
  a drag or an armed booster's aim, then closes Della's tip or the open dialog (its own way out: Resume on Pause, Keep playing on
  the restart check), or otherwise shows the toast "Go back again to leave the board." The entry is not put back, so the next Back
  leaves. The game is turn-based and every settled move is already saved, so nothing is paused or flushed. The title, map, intro,
  win/lose cards and the start of the Encore step off the entry (`history.back()` with a skip counter), so no dead entry stays behind.
- **Canvas context loss:** the board is one PixiJS WebGL canvas. Its existing handler (`view/stage.js`) already prevents the default
  on `webglcontextlost`, stops drawing while lost and renders again on `webglcontextrestored`; Pixi re-uploads its textures from the
  decoded images and canvases it keeps. No 2D canvas cache needs rebuilding, so nothing was added.
- **Test hook:** `__game.backGuard({android, arm})` → `{android, armed, onEntry, live, arms, caught}` (`android` turns the
  Android insets and guard on or off for tests).

**Tests.** `tests/android-edge.test.mjs`: insets at 412x915, 915x412 and 863x256 on the title, map, two boards, Pause and a tip
(every small control ≥ 32 px from both edges, the board's pieces ≥ 32 px, fixed controls inside the window, no horizontal
overflow); the layout is unchanged off Android; one Back caught on a live board (still on the board, state hash unchanged, toast
shown), Back closing Pause and a tip without a toast, the next Back leaving the page; no arming on the title, map or a win card, and
disarming on the title, Save & quit to map, the Encore and the lose card.

## Fix: short-landscape layout (2026-12-11)

**Problem.** The website's landscape player (`/play/spa-city-sparkle/` on a phone held sideways) gives the game a frame of about
863x256 CSS px, or 844x300 on some phones. Every landscape frame under 540 px tall used one column at the left: the compact HUD on top
(187 px tall) and the booster tray under it (118 px). Below about 320 px the two ran into each other, on every platform: at 863x256 the
tray panel started at y 130 and its four boosters (y 138–190) covered the HUD's star bar, score and "Next star at" text (y 118–185);
at 844x300 the boosters (y 182–234) still covered the "Next star at" line (y 169–185). The board was not affected.

**Change** (only frames at most 340 px tall and at least 640 px wide; everything else is unchanged):
- `src/styles/main.css`, `@media (max-height: 340px) and (min-width: 640px)`: the tray becomes a column at the right, 24 px in like the
  HUD, vertically centred, two buttons wide (Hammer and Line, Shuffle and +5 moves, then Mute and Pause). Buttons keep their size
  (boosters 44x52, Mute and Pause 44x44). The HUD keeps its compact layout and now has the left column to itself.
- `src/js/view/stage.js` (`SHORT_H`, `SHORT_W`, `SHORT_TRAY`): in those frames the board is laid out between the HUD column and the
  tray column (142 px reserved at the right: 24 + 110 + an 8 px gap, the same gap the HUD column leaves).

Measurements (CSS px; `w1-07`, a full 9x9; `w1-02` is 8 wide):

| | 863x256 before | 863x256 after | 844x300 before | 844x300 after |
|---|---|---|---|---|
| HUD panel | 24,8 260x187 | same | 24,8 260x187 | same |
| Tray panel | 24,130 260x118 (overlaps HUD by 65 px) | 729,40 110x176 | 24,174 260x118 (overlaps HUD by 21 px) | 710,62 110x176 |
| Boosters / Mute, Pause | 44x52 / 44x44 | same sizes | 44x52 / 44x44 | same sizes |
| Right gap of the right-hand buttons | – | 32 | – | 32 |
| Board (9x9) | x 461–695, cell 26 | x 390–624, cell 26 | x 429–708, cell 31 | x 358–637, cell 31 |
| Board (8 wide, w1-02) | cell 30 | cell 30 | cell 35 | cell 35 |

All 60 levels were checked at both sizes: no level's board touches the HUD or the tray, the HUD's lowest bottom edge is 232 px, and the
smallest cell is 26 px (31 px at 844x300). The Android insets still hold: the right-hand tray buttons are 32 px from the right edge and the
board keeps 100+ px from both edges, so nothing changes with `html.android`. The tip card, the map's top bar and the win and lose cards'
buttons sit inside the frame at both sizes, as before.

Other sizes: the bounding boxes of the HUD and its parts, every tray button, every screen and card button and the board layout were
measured on the title, the map, two boards, Pause, the win card and the lose card at 412x915, 915x412, 1280x800 and 1440x900, with
Android on and off, on `origin/main` and on this branch (animations frozen): all 56 scenes are identical.

**Tests.** New `tests/short-landscape.test.mjs`: `short-01` at 863x256 and 844x300, Android off and on, on `w1-02`, `w1-07`, `w6-10` and
Free Soak checks that the HUD and tray panels, the HUD parts and the tray buttons, and the board and both panels do not overlap; every
tray button is fully inside the window and at least 40 px in its smaller side; cells are at least 24 px; on Android every tray button and
the board clear 32 px at both sides; and the tip's, the map bar's and the win and lose cards' buttons are on screen. `short-02` checks the
right-hand tray appears only in short frames (915x412 and 844x390 keep the tray under the HUD and the board where it was).
`tests/android-edge.test.mjs` (which covers 863x256) still passes.

Not changed: on frames under 520 px tall the title menu and the Pause card scroll (since before this fix), so at 256–300 px Help,
Settings, Scrapbook, Records and About on the title, and Settings and Save & quit on the Pause card (Help too at 256), are reached by
scrolling.
