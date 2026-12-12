#!/usr/bin/env python3
"""Packs each drive mode's own pictures into one sheet (texture-source/mode_<m>.png), so a mode change sends one asset:
band (its 4 parts) at BAND, left area at LEFT, plate patch at PATCH (4 px apart, so bilinear sampling never reaches a
neighbour). Sources: texture-source/parts/{band,left,plate_patch}_<m>.png. Rects go to layout.json "modeAtlas"."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
SRC = Path(__file__).resolve().parent / 'texture-source'
APP = Path(__file__).resolve().parents[2] / 'native/ker-cluster'
RECTS = {'band': [0, 0, 1456, 484], 'left': [0, 488, 424, 332], 'patch': [428, 488, 524, 612]}
W, H = 1456, 1100
for m in ('comfort', 'eco', 'sport', 'sportp'):
    out = np.zeros((H, W, 4), np.uint8)
    for k, f in (('band', 'band'), ('left', 'left'), ('patch', 'plate_patch')):
        im = np.asarray(Image.open(SRC/'parts'/('%s_%s.png' % (f, m))).convert('RGBA')); x, y, w, h = RECTS[k]
        assert im.shape[:2] == (h, w), (f, m, im.shape)
        out[y:y + h, x:x + w] = im
    Image.fromarray(out).save(SRC/('mode_%s.png' % m))
L = json.loads((APP/'layout.json').read_text(encoding='utf-8'))
L['modeAtlas'] = dict(RECTS, size=[W, H])
L['modeAssets'] = {m: {'sheet': {'file': 'mode_%s.etc2' % m, 'format': 'etc2rgba', 'w': W, 'h': H}} for m in ('comfort', 'eco', 'sport', 'sportp')}
(APP/'layout.json').write_text(json.dumps(L, indent=1, ensure_ascii=False), encoding='utf-8')
print('mode sheets', W, 'x', H)
