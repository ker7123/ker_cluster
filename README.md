# ker_cluster — BMW MGU / ID7 custom instrument cluster

**The cluster's MGU Store source from 2026-12-12** (`ker7123/ker_cluster`, branch `main`). It replaces the `ker-cluster` /
`ker_cluster_toggle` entries of `ker7123/aa_map_cluster` (that repository is being archived). Independent continuation of
`aa_map_cluster` at `f80f90ee027e0916ac9f4b05a42eecbff4130371` (ker-cluster 0.3.7, the version on the car until now), with the approved
2026-12-11 local design, Band left-pivot correction, unrestricted label glow and priority rendering. This repository is for the
instrument cluster only; the AA map (`ker_aa_map`), ambient lighting (`ker_ambient`) and drive logging (`ker_tools`) are separate.

Moving over on the car: uninstall **Custom cluster** and **Custom cluster (ker7123)** that came from `aa_map_cluster`, add this
source, install both again. 0.3.9 (2026-12-12 layer split: one shared base, aurora panel layer, SPORT+ red panel, one sheet per mode) is released to the Store but not verified on the car yet — the release gates below still apply (test parked first).

## Preview / design

Open [preview/ker-cluster-preview.html](preview/ker-cluster-preview.html) locally with Chrome or Edge. It uses the production gauge shaders and PNGs decoded from the 13 vehicle ETC2 textures. It is a desktop emulator, not proof of real MGU operation. `tools/cluster-build/texture-source/` preserves the approved uncompressed PNG inputs; the original design sources in `design/cluster/` are retained for future edits. Do not regenerate the approved snapshot using the old `pack.py` without updating its layer-splitting logic; see `tools/cluster-build/TEXTURE-SNAPSHOT.md` for the 2026-12-12 layer split.

## Update priority

| Display | Target-update cadence (not measured FPS) | Current status |
|---|---|---|
| Plate and Band | ≤50 changed targets/s each; existing renderer interpolation | Primary |
| Digital speed | ≤one changed target every 33 ms | Primary |
| SPORT+ RPM lights | Segment/blink changes only; renderer clock | Primary |
| Left auxiliary | Fill + needle, ≤20 changed targets/s each (0.3.10) | Torque/power, live km/L, trip average Ø, recuperation connected (0.3.11, to be checked); ECO PRO band = live km/L (0.3.12); bonus range not yet |
| Fuel and temperature | ≤5 changed targets/s each | Secondary |

In SPORT and SPORT+, Plate displays RPM and Band displays speed, according to the existing design. In ECO PRO the Band is intended to display instantaneous economy, but its real vehicle signal is not connected. No fabricated consumption or auxiliary-gauge data has been added.

## Directory layout

- `native/ker-cluster/`: service, SOME/IP signal subscriptions, rendering code, layout, complete ETC2 textures and existing component manifest.
- `app/ker_cluster_toggle/`: existing center-display on/off app and its unit archives (unchanged).
- `design/cluster/`: historical editable artwork and design implementation.
- `preview/`: compressed-texture PC preview.
- `tools/cluster-build/`: texture sources, rebuild scripts and regression tests.
- `release/`: draft Store catalog, texture verification records and release gates.

Runtime dependencies: `mgu-deploy >= 0.7.0`, `cluster-render >= 0.9.4`, and `app-privacy >= 1.0.0` for the optional toggle app. The map is optional and not bundled. Runtime component IDs, control socket and existing configuration paths have been preserved. Current Store release: ker-cluster 0.3.9.

## Verification

```sh
node --check native/ker-cluster/gauges.js
node --check native/ker-cluster/cluster.js
node --check native/ker-cluster/signals.js
node tools/cluster-build/test_priority.js
node tools/cluster-build/test_left_fallback.js
python tools/cluster-build/verify_snapshot.py
```

See [release/VERIFICATION.md](release/VERIFICATION.md). The root `mgu-repo.json` must stay identical to `release/mgu-repo.template.json` (checked by `verify_snapshot.py`). Until the release gates are met, treat each install as a parked test. Test signal loss, stock-display restoration, speed/RPM accuracy and latency while parked or on an appropriate controlled test setup; keep the original instrumentation available. Existing stock-warning and gear-cutout handling has not been redesigned.

Original project attribution and licensing: see [LICENSE](LICENSE). The GPL `cluster-render` runtime and external ETC2 encoder are not redistributed. Build input sources and generated vehicle textures are included.
