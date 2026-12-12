#!/usr/bin/env python3
"""One-off (2026-12-12): the layer split. Kept as a record of how its PNGs were made from the approved snapshot.
- base.png: the shared static sheet = approved base_comfort with the panel_right radial light taken out
  (from an export of design/cluster with #fx_panel_glow removed: NOGLOW/base_noglow_comfort.png)
- panel.png: SPORT+ panel colour (approved base_sportp, radial light out, alpha = where it differs from base.png) at
  [0,0], the aurora picture at [0,AUR_Y] (made here, seed 7, as in the approved preview)
- parts/plate_patch_sport*.png: the plate red zone moved there from the old SPORT/SPORT+ base sheets
Usage: python split_base_once.py NOGLOW_DIR   (export with export_layers.js and #fx_panel_glow removed)
"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
SRC = Path(__file__).resolve().parent / 'texture-source'
NG = Path(sys.argv[1])
L = lambda p: np.asarray(Image.open(p).convert('RGBA')).copy()
I = lambda a: a.astype(int)
def noglow(o, n):   # the radial light's columns only (the map window keeps the snapshot's hole)
    o[:, 1060:1500] = n[:, 1060:1500]; o[522:, 990:1060] = n[522:, 990:1060]; return o
comfort, sport = L(SRC/'base_comfort.png'), L(SRC/'base_sport.png')
base = noglow(comfort.copy(), L(NG/'base_noglow_comfort.png'))
red = noglow(L(SRC/'base_sportp.png'), L(NG/'base_noglow_sportp.png'))
Image.fromarray(base).save(SRC/'base.png')
# the plate red zone (SPORT/SPORT+ only), top right of the plate
rz = np.abs(I(sport) - I(comfort)).max(2) > 6; rz[:, :1500] = False; rz[300:, :] = False
for m in ('sport', 'sportp'):
    p = L(SRC/'parts'/('plate_patch_%s.png' % m)); x0, y0 = 1264, 52   # plate rect
    ys, xs = np.nonzero(rz); under = sport[ys, xs].astype(float) / 255; over = p[ys - y0, xs - x0].astype(float) / 255
    a = over[:, 3:] + under[:, 3:] * (1 - over[:, 3:])
    rgb = (over[:, :3] * over[:, 3:] + under[:, :3] * under[:, 3:] * (1 - over[:, 3:])) / np.maximum(a, 1e-6)
    p[ys - y0, xs - x0] = np.round(np.concatenate([rgb, a], 1) * 255).astype(np.uint8)
    Image.fromarray(p).save(SRC/'parts'/('plate_patch_%s.png' % m))
# SPORT+ panel: where it differs from base (panel faces), no specks, feathered
m = (np.abs(I(red) - I(base)).max(2) > 6) & ~rz
lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=2)); sz = ndimage.sum(m, lab, range(1, n + 1))
m &= np.isin(lab, [i + 1 for i in range(n) if sz[i] >= 2000])
mk = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2)))
bb = Image.fromarray(mk).getbbox(); x0, y0 = bb[0] // 4 * 4, bb[1] // 4 * 4; x1, y1 = -(-bb[2] // 4) * 4, -(-bb[3] // 4) * 4
pr = red[y0:y1, x0:x1].copy(); pr[..., 3] = mk[y0:y1, x0:x1]
# aurora curtain, tileable in x (as the approved preview)
W, H = 512, 192; rng = np.random.default_rng(7); x = np.arange(W) / W; y = np.arange(H)[:, None] / H
ridge = 0.62 + 0.10*np.sin(2*np.pi*(x*2 + 0.1)) + 0.06*np.sin(2*np.pi*(x*5 + 0.4)) + 0.03*np.sin(2*np.pi*(x*11))
def pn(freqs):
    v = np.zeros(W)
    for fq in freqs: v += np.sin(2*np.pi*(x*fq + rng.random())) / fq**0.6
    return (v - v.min()) / (v.max() - v.min())
rays = 0.35 + 0.65*pn([7, 13, 23, 37, 53, 71])**1.6; band = 0.6 + 0.4*pn([2, 3, 5])
d = ridge[None, :] - y
a = np.where(d >= 0, np.exp(-np.clip(d, 0, None)/0.28), np.exp(-np.clip(-d, 0, None)/0.035)) * rays[None, :] * band[None, :]
a = np.asarray(Image.fromarray((a/a.max()*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5)))
AUR_Y = y1 - y0 + 4
out = np.zeros((AUR_Y + H, max(x1 - x0, W), 4), np.uint8)
out[:y1 - y0, :x1 - x0] = pr
out[AUR_Y:, :W, :3] = a[..., None]; out[AUR_Y:, :W, 3] = 255
Image.fromarray(out).save(SRC/'panel.png')
json.dump({'panel': [int(x0), int(y0), int(x1 - x0), int(y1 - y0)], 'size': [out.shape[1], out.shape[0]], 'aurora': [0, AUR_Y, W, H]},
          open(SRC/'split.json', 'w'))
print('panel rect', x0, y0, x1 - x0, y1 - y0, 'panel.png', out.shape[1], 'x', out.shape[0])
