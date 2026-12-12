# Approved texture snapshot

`texture-source/` holds the PNG inputs of the 13 vehicle textures. They are build inputs, not temporary files.

Layer split (2026-12-12):
- `base.png`: the static sheet, the same in every drive mode (the panel_right radial light is gone: the aurora replaces it).
- `panel.png`: the SPORT+ panel faces (alpha = where SPORT+ differs from the base) and, below them, the aurora picture. Rects in `split.json` / layout.json `layers.panel`. Made once by `split_base_once.py` from the 2026-12-11 snapshot (its `base_*.png`, in git history) and an export of `design/cluster` without `#fx_panel_glow`.
- `mode_<mode>.png`: one sheet per drive mode with its band, left area and plate patch, packed by `build_mode_atlas.py` from `parts/`. The plate red zone (SPORT, SPORT+) moved from the old base sheets into `parts/plate_patch_sport*.png`.
- The rest (masks, labels, needles, shift lights, sub gauges) are unchanged from 2026-12-11.

Do not run the older `pack.py` over this snapshot: it does not implement the split layers.

Rebuild: `python tools/cluster-build/build_mode_atlas.py` (after editing `parts/`), then `python tools/cluster-build/rebuild_textures.py --encoder /path/to/etc2_encode.py [--only file.etc2 ...]` (NumPy and Pillow required). The external build-only ETC2 encoder is `native/cluster-render/tools/etc2_test/etc2_encode.py` of `robertnisipeanu/idrive-apps` (2026-12-12 textures: commit 585571d; earlier ones 25251f1); it is not included here. This writes native ETC2 textures, decoded PNGs in ignored `preview-data/`, and the standalone preview. Then refresh `release/ETC2-SHA256SUMS` and check with `verify_snapshot.py`.

Tests: `node tools/cluster-build/test_left_fallback.js` (mode sheet binding, refused-asset fallback, assets in a mode change incl. the 3 fonts <= 16), `node tools/cluster-build/test_priority.js`. The real MGU must still be tested while parked before release. Released to the Store as 0.3.9 on 2026-12-12 (parked car test still pending).
