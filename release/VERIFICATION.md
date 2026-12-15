# 2026-12-11 — development candidate verification

## Changes and results

- Primary Plate/Band animations keep the existing 20 ms target-update limit, interpolation and label scale. Same-target notifications no longer restart in-flight animations. No vehicle signal scaling or decoding was changed.
- Numeric speed text keeps a separate 33 ms limit, and a delayed timer cannot duplicate an immediate update. SPORT+ indicator updates during its active mode, including mode transitions. The renderer's own blink clock remains unchanged.
- Temperature and fuel use 200 ms target-update intervals (five per second; an initial plus a trailing update can make six in a one-second test window). Left artwork stays static except during mode transitions. The future 10–15 Hz left-signal policy is not implemented because the current left layer has no live values.
- Hidden fade-in background and left layers are excluded from normal draws. Shift lights are visible only in SPORT+ or its exit transition. The area of their nominal idle effect quads totals 1,627,008 pixels outside SPORT+ and 1,581,600 in SPORT+ (38.6% / 37.5% of baseline nominal effect-quad area, excluding text and external map). This is a geometric estimate, not a measured FPS or GPU-time improvement.
- Plate/Band halo shader discards work only when every tap is outside its label cell and row. No change to the approved glow kernel, color, scale, anchor, or geometry.
- Four newly split Left textures and all other textures regenerated from the 23 approved PNGs. `layout.json` dimensions and component manifest synchronized. The accelerated equivalent of the pinned upstream encoder search matched 481/512 sampled compressed blocks byte for byte; the remaining sampled blocks had identical weighted RGB and alpha error. All 23 actual ETC2s uploaded and decoded successfully on Mesa OpenGL ES 3.2; every decoded pixel matched CPU decoding. This does not establish equal visual appearance to the original uncompressed PNGs: ETC2 is lossy. The preview uses decoded ETC2 pixels. The external encoder is build-only and is not bundled.
- Plate/Band shaders before/after halo culling compared using actual ETC2 textures in Mesa OpenGL ES: 32 render pairs (8 cases per mode, including transition offsets/opacity); zero pixel differences. Six production shader types compiled/linked.
- Fake-clock test: 100 identical samples each resulted in one Plate animation and one Band animation. Changing inputs at 100 samples/s resulted in 51/51 primary target animations and 6/6 slow-target animations including the trailing update. Digital speed text test: 32 updates including first and final pending update; all successive updates at least 33 ms apart; last value correct. Mode entry/exit, visibility, on/off and refused-asset fallback passed. Existing left-layer fallback test passed.

## Release gates — not completed

1. Real BMW G02 MGU renderer/Node 8 compatibility and actual render frame time under concurrent AA map/HUD use. Do not claim a particular FPS from the mock or Mesa tests. The old renderer's visibility updates and transition timing must be checked on hardware.
2. Verify the speed and RPM signal validity, timing and calibration against stock instrumentation. Current inherited code can set speed to zero after signal silence and has no equivalent RPM freshness guard. Some SOME/IP fields notify only on change, so a simple timeout is not sufficient without a freshness/availability design. Implement and validate safe return to stock on lost/invalid primary data before vehicle release. Preserve stock warnings and critical indications; validate manual off and startup recovery. Do not test an unvalidated cluster on public roads.
3. Connect and validate actual instantaneous economy signal in ECO; the preview's economy slider is simulated. Connect left auxiliary power/torque/economy signals with lower update priority. No guessed signal IDs or conversion units.
4. Verify mode transition presentation and memory fallback on the real target (the inherited animation briefly sweeps the primary analog gauges to zero, while speed text is independent). Confirm all critical data remains available and accurate; adjust transition policy if necessary.
5. Validate component ID/dependency ownership, MGU Store installation/uninstallation, and coexistence/migration with the old `aa_map_cluster` source. Publish a new version and root Store index only after approval.

## 2026-12-12 layer split — released as 0.3.9 (not yet on the car)

- One static base for every drive mode (`base.etc2`); the panel faces drawn again by a panel layer (z 11): SPORT+ red faded in by a uniform, an aurora in the glass (approved design: speed 4x, strength 100 %, colours per mode, `time_fps` 12). The panel_right radial light is removed. A mode change no longer sends a base sheet.
- Each mode's band, left area and plate patch are one sheet (`mode_<mode>.etc2`, 1456x1100). Assets in a mode change, the 3 font atlases included: 14 of the renderer's 16 a client. Before the split, 0.3.8 needed 18 (7 shared + 4 per mode, twice + 3 fonts), so on the car the new mode's picture would be refused and the change would fall back to the swap without animation (an untested explanation of the step-like mode changes seen on the car).
- Pixel memory: shared about 3.6 MB, a mode sheet 1.6 MB; about 5.2 MB steady, 6.8 MB during a change (0.3.8: about 3.8 / 6.4 MB, when both sets were accepted).
- Checked in the PC emulator (preview): COMFORT, ECO PRO, SPORT, SPORT+ stills and a SPORT -> SPORT+ change. ETC2 RGB RMSE (visible pixels): base 2.37, panel 2.43, mode sheets 5.94-7.28 (`texture-verification.json`).
- `test_priority.js`, `test_left_fallback.js` (now also: assets in a change incl. fonts <= 16) and `verify_snapshot.py` pass. Not checked: the aurora's GPU cost on the MGU, `time_fps` on the car's cluster-render.

## 2026-12-13 — 0.3.10 (not yet on the car)

- Left area gauges live (layout.json `leftGauges`, one shader on the left layers): a fill (#A8A8A8 at the start -> white at its end, ticks under it black) and a needle (white core fading at both ends, glow #D0E0FF 55%) per bar. SPORT / SPORT+: torque kg.m 0-60 and power PS 0-400; COMFORT: economy 0-60 (top -> down) and the recuperation cell; ECO PRO: bonus range 0-5. Bars measured from the mode pictures (s = x + K*y). In a mode change the left needles go to 0 with the old picture and come back with the new one.
- Signals: torque = FES.statusActualValueTorque2.actualValueTorqueCrankshaft, (raw - 2047) * 0.5 Nm (Cluster Redline's notes; check against the drive log), power = Nm * rpm / 7023.5 PS. Economy, recuperation and bonus range are not connected (no confirmed signal): those needles stay at 0.
- Rate log once a minute in cluster.log (`rates/s:`): speed / rpm / torque signals in, renderer animations started for plate, band and left, renderer budget events. To decide whether the needles should be driven by the app (about 40 updates/s) instead of renderer animations.
- Checked: PC preview stills of all four modes with made-up values, `test_left_fallback.js`, `test_priority.js`. Not run against the mock renderer this time.

## 2026-12-16 — 0.4.1 (not yet on the car)

- Plate, band and left needles follow their values (gauges.js `Mover.follow`): speed and rpm come 7–10 times a second, and each value used to be a straight move of one interval, so the needle stood still when the next one was late and changed speed with a kink at every value. Now each value starts a cubic curve from the needle's place and speed, sent as 4–7 linear keys over 1.3 intervals; a value only moves its own needle. `test_needle_motion.js` (made-up values, 60 frames/s): frames standing still 5 % -> 0 %, unevenness of the step 0.13 -> 0.02, behind the value 106 -> 136 ms, no overshoot, 36–46 keys/s a needle (was 14–16; the renderer makes its animations again every 4,096 replaced keys). Whether it looks smooth on the car is open.
- ECO PRO bonus range connected: KombiIF.statusECORangeWon.displayRangeECOWon x 0.1 km (car 2026-12-15: 3 while the stock cluster said +0.3 km). The bar starts at 0–1 km in quarters and takes the next range when the value passes it (0–2, 0–4, 0–8, 0–20, 0–40): it runs to 0, the numbers change, it fills again. Back to 0–1 when the car's value is 0. Numbers are text layers (were baked), ticks at quarters (`edit_eco_bonus.py`, only `mode_eco.etc2` changed).
- cluster.log and the on/off app said 0.3.12 in 0.4.0: VERSION fixed, `verify_snapshot.py` compares it with component.json.
- Checked: PC preview (ECO PRO in all ranges, COMFORT unchanged), the four cluster-build tests, `verify_snapshot.py`, the service against `mock_render.js`.

## 2026-12-15 — 0.4.0 (not yet on the car)

- One font for every text: Saira Expanded Black as a distance field (`sdf` 8, baked at 80 px by `tools/cluster-build/bake_sdf_font.js`, layout.json `fonts.main`), drawn at each text's design size (cluster-render 0.8.11+). Replaces the four coverage fonts (speed, gear, mode, aux); the left readouts are now Black (were ExtraBold). A mode change peaks at 12 of 16 assets (was 15).
- Clock `HH:MM` (head unit local time; UTC+9 when the system clock is UTC) and outside temperature `-3°C` (EnvironmentalInformation.ExteriorTemperature, raw x 0.5 - 40, 255 = none; Cluster Redline's notes) at the bottom left, on the drive mode's line (clock x 300, temperature right end x 640, baseline 637, 29.33).
- COMFORT battery cell (recuperation): the cell fills with a cyan gradient (#0084A8 -> #00C9FF, like the economy fill's grey -> white) and the battery pictogram turns cyan #00C9FF while recuperating; otherwise the pictogram is the gauge's grey #636363 (layout.json leftGauges comfort[1] `fill`, `pic`; shader only, no new picture).
- `°` added to `design/cluster/fonts/se-Black.woff2` from the original Saira (OFL). The preview emulator draws distance-field fonts as the service does (u_sdf).
- Checked: PC preview against 0.3.12 (same places and sizes), `test_priority.js`, `test_left_fallback.js`, `verify_snapshot.py`.

## 2026-12-14 — 0.3.12 (not yet on the car)

- ECO PRO band = live km/L (car drive 2026-12-14: the value was computed, 9–45 km/L in the log, but only the COMFORT readout used it; the ECO PRO band never got a value). Same calculation as COMFORT (CDS2 injection counter), scale 0–60; fuel cut: full; below 3 km/h or no fresh sample: 0.
- Both cluster-build tests pass.

## 2026-12-13 — 0.3.11 (driven 2026-12-14)

- Left area readouts as the design draws them (layout.json `leftText`, one new baked font `aux`: Saira Expanded ExtraBold 29.33, `tools/cluster-build/bake_aux_font.js`; each text scaled by its rect): COMFORT live km/L (moves with its needle along the slant; a dash while recuperating, in a fuel cut or below 3 km/h), the fixed trip average `Ø 12.5 km/L` at the bottom (the scale's 60 is not labelled: the average sits there), ECO PRO bonus number + km (moves with its needle; hidden until a bonus signal exists). Needles reach as far as the design's (layout.json `leftGauges[..].n`). Readouts fade out and in with the mode change.
- Economy signals (facts from Cluster Redline's notes, our code): CDS2.statusInjectionVolume (µl counter, l/h = counts a second x 0.0036, km/L = km/h / l/h), KombiIF.statusBordcomputerAverage (consumptionAverage1BC1 x 0.1 in the cluster's unit), Efficiencytainment.statusPowerRelativRecuperation (0 / 10 foot off / 15 none) for the battery cell.
- Assets: +1 font, a mode change at 15 of 16 (test_left_fallback counts fonts from layout.json). Checked in the PC preview (all four modes) and both cluster-build tests.
