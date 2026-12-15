#!/usr/bin/env python3
"""0.4.1: ECO PRO's bonus range bar in four parts (was five), its numbers drawn as text (gauges.js, layout.json leftText):
takes the baked numbers off parts/left_eco.png and moves the ticks. Run once; then build_mode_atlas.py, rebuild_textures.py."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
HERE = Path(__file__).resolve().parent; APP = HERE.parents[1] / 'native/ker-cluster'
L = json.loads((APP / 'layout.json').read_text(encoding='utf-8')); K = L['K']; b = L['leftGauges']['eco'][0]
P = HERE / 'texture-source/parts/left_eco.png'
a = np.asarray(Image.open(P).convert('RGBA')).astype(float).copy(); h, w = a.shape[:2]
yy, xx = np.mgrid[0:h, 0:w]; s = xx + .5 + K * (yy + .5)
a[s > b['s'][1] + 4] = 0
y0, y1 = b['y']; inside = (s > b['s'][0]) & (s < b['s'][1])
GREY = np.array([0x63, 0x63, 0x63]); TICK = np.array([0x26, 0x2D, 0x44])
band = inside & (yy > min(y0, y1) + 4) & (yy < max(y0, y1) - 4)
a[band, :3] = GREY                                      # the old ticks away
for q in (1, 2, 3):
    c = y0 + (y1 - y0) * q / 4
    cov = np.clip(np.minimum(yy + 1, c + 1) - np.maximum(yy, c - 1), 0, 1) * band
    a[..., :3] = a[..., :3] * (1 - cov[..., None]) + TICK * cov[..., None]
Image.fromarray(np.round(a).astype(np.uint8)).save(P); print('left_eco.png: ticks at quarters, numbers off')
