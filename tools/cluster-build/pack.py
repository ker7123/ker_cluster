#!/usr/bin/env python3
"""Packs export_layers.js output into the car app's files (native/ker-cluster) and layout.json.

  python3 tools/cluster-build/pack.py [OUT_DIR] [--etc2 PATH/TO/etc2_encode.py]

etc2_encode.py is cluster-render's encoder (robertnisipeanu/idrive-apps, native/cluster-render/tools/etc2_test,
GPL-3.0, used here as a build tool only; not shipped). Default: ../robertnisipeanu/idrive-apps next to this repo.
"""
import gzip, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
OUT = os.path.abspath(args[0]) if args else os.path.join(HERE, 'out')
ETC2 = os.path.join(ROOT, '..', 'robertnisipeanu', 'idrive-apps', 'native', 'cluster-render', 'tools', 'etc2_test', 'etc2_encode.py')
if '--etc2' in sys.argv: ETC2 = sys.argv[sys.argv.index('--etc2') + 1]
APP = os.path.join(ROOT, 'native', 'ker-cluster')
ASSETS = APP   # flat: the Store installs a component's files by name, no folders
PREV = os.path.join(HERE, 'preview-data')
os.makedirs(PREV, exist_ok=True)

K = 0.4905
WIN = dict(x=550, y=214, w=506, h=304, c=15)   # must match fx.js (v5) and carplay-map's --rect
MODES = ['comfort', 'eco', 'sport', 'sportp']
# what each mode shows (design: template.html ROLES / BANDCOL, fx.js BCOL)
MODE = {'comfort': {'plate': 'spd', 'band': 'rpm', 'pal': 'blue', 'name': 'COMFORT'},
        'eco': {'plate': 'spd', 'band': 'eco', 'pal': 'cyan', 'name': 'ECO PRO'},
        'sport': {'plate': 'rpm', 'band': 'spd', 'pal': 'red', 'name': 'SPORT'},
        'sportp': {'plate': 'rpm', 'band': 'spd', 'pal': 'red', 'name': 'SPORT+', 'ind': True}}
PAL = {'blue': {'fill': ['#0037B3', '#0040CC', '#5C93FF', '#D0DEFF'], 'glow': '#5C93FF'},
       'cyan': {'fill': ['#007FA3', '#0094BF', '#5CDBFF', '#D0F5FF'], 'glow': '#5CDBFF'},
       'red': {'fill': ['#860D0D', '#9A1010', '#F24A4A', '#FFC6C6'], 'glow': '#FF6A6A'}}
SHIFT, LSLIDE = 104, 44     # band slides under the plate; label sets slide out and in


def load(n): return np.array(Image.open(os.path.join(OUT, n + '.png')).convert('RGBA'))
def alpha(n): return load(n)[..., 3].astype(np.float32) / 255.0
def u8(a): return np.clip(np.round(a * 255), 0, 255).astype(np.uint8)
def crop(a, r): return a[r[1]:r[1] + r[3], r[0]:r[0] + r[2]]


def bbox(a, thr=1 / 255.0):
    ys, xs = np.nonzero(a > thr)
    return [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]


def union(bs): return [min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)]


def rect_of(b):
    x0 = max(0, int(np.floor(b[0] / 4) * 4)); y0 = max(0, int(np.floor(b[1] / 4) * 4))
    w = int(np.ceil((b[2] + 1 - x0) / 4) * 4); h = int(np.ceil((b[3] + 1 - y0) / 4) * 4)
    return [x0, y0, min(w, 1920 - x0), min(h, 720 - y0)]


def win_poly(inset=0.0):
    x0, y0, x1, y1, c = WIN['x'], WIN['y'], WIN['x'] + WIN['w'], WIN['y'] + WIN['h'], WIN['c']
    pts = [(x0 + c, y0), (x1, y0), (x1, y1 - c / K), (x1 - c, y1), (x0, y1), (x0, y0 + c / K)]
    if not inset: return pts
    n = len(pts); lines = []
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        dx, dy = bx - ax, by - ay; L_ = (dx * dx + dy * dy) ** .5; nx, ny = -dy / L_, dx / L_
        lines.append(((ax + nx * inset, ay + ny * inset), (dx, dy)))
    out = []
    for i in range(n):
        (p1, d1), (p2, d2) = lines[i - 1], lines[i]
        den = d1[0] * d2[1] - d1[1] * d2[0]
        t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
        out.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
    return out


def poly_mask(pts, w=1920, h=720, ss=4):
    im = Image.new('L', (w * ss, h * ss), 0)
    ImageDraw.Draw(im).polygon([(x * ss, y * ss) for x, y in pts], fill=255)
    return np.array(im.resize((w, h), Image.BOX)).astype(np.float32) / 255.0


JOBS = []
def etc2(rgba, name):
    """rgba (H, W, 4) uint8 -> <name>.etc2 (encoded at the end, in parallel) and its decoded picture (preview-data)."""
    h, w, _ = rgba.shape
    assert w % 4 == 0 and h % 4 == 0, name
    raw = os.path.join(OUT, name + '.rgba'); np.ascontiguousarray(rgba).tofile(raw)
    JOBS.append((raw, w, h, name))
    return {'file': name + '.etc2', 'format': 'etc2rgba', 'w': w, 'h': h}


def run_etc2(job):
    raw, w, h, name = job
    enc = os.path.join(ASSETS, name + '.etc2'); dec = os.path.join(OUT, name + '.dec.rgba')
    subprocess.check_call([sys.executable, '-I', ETC2, 'encode', raw, str(w), str(h), enc])
    subprocess.check_call([sys.executable, '-I', ETC2, 'decode', enc, str(w), str(h), dec])
    Image.fromarray(np.fromfile(dec, np.uint8).reshape(h, w, 4)).save(os.path.join(PREV, name + '.png'))
    return '  %s: %dx%d etc2rgba, %d bytes' % (name, w, h, os.path.getsize(enc))


def raw8(arr, name, fmt):
    h, w = arr.shape[:2]
    with gzip.open(os.path.join(ASSETS, name + '.' + fmt + '.gz'), 'wb', 9) as f: f.write(np.ascontiguousarray(arr).tobytes())
    Image.fromarray(arr if fmt == 'rgba8' else np.stack([arr] * 3 + [np.full_like(arr, 255)], -1)).save(os.path.join(PREV, name + '.png'))
    print('  %s: %dx%d %s' % (name, w, h, fmt))
    return {'file': name + '.' + fmt + '.gz', 'format': fmt, 'w': w, 'h': h}


def mean_rgb(n):
    a = load(n).astype(np.float32); w = a[..., 3] / 255.0
    return [round(float((a[..., i] * w).sum() / max(w.sum(), 1e-6)) / 255.0, 4) for i in range(3)]


exp = json.load(open(os.path.join(OUT, 'export.json')))
L = {'version': 2, 'K': K, 'window': WIN, 'assets': {}, 'modeAssets': {}, 'layers': {}, 'modes': MODE}
hole = poly_mask(win_poly(1.6))
PLATE_Y0, PLATE_STEP, BAND_Y0, BAND_STEP = 609.8, 63.105, 569.8, 53.106


def sweep(b, step):
    dy = -8 * step; dx = -K * dy
    return [b[0], int(b[1] + dy), int(b[2] + dx), b[3]]


# ---- rects
nb_pl = bbox(alpha('needle_plate'))
fill_p, hh, ticks = alpha('m_plate_fill'), alpha('m_hatch_hi'), alpha('m_plate_ticks')
hh = hh * (np.array(Image.fromarray(u8(fill_p)).filter(ImageFilter.MaxFilter(9))) / 255.0)
lab_b = union([bbox(alpha(n)) for n in ['plateL_spd', 'plateL_rpm', 'plateLg_spd', 'plateLg_rpm']])
Rl = rect_of([lab_b[0] - 2, lab_b[1] - 2, lab_b[2] + 2, lab_b[3] + 2])
rp = rect_of(union([bbox(fill_p), bbox(ticks), sweep(nb_pl, PLATE_STEP), [Rl[0] - LSLIDE - 4, Rl[1], Rl[0] + Rl[2], Rl[1] + Rl[3]]]))
print('plate rect', rp, 'labels', Rl)
band_parts = [bbox(alpha(p + m)) for m in MODES for p in ['bandU_', 'bandO_', 'bandL_', 'bandLg_', 'needle_band_']]
nb_bd = bbox(alpha('needle_band_comfort'))
Rb = rect_of(union(band_parts + [bbox(alpha('m_band_fill')), sweep(nb_bd, BAND_STEP)]))
Lr = [max(0, Rb[0] - SHIFT), Rb[1], 0, Rb[3]]
Lr[2] = min(1920 - Lr[0], (Rb[0] + Rb[2] + LSLIDE + 4) - Lr[0]); Lr[2] -= Lr[2] % 4
print('band rest rect', Rb, 'band layer', Lr)
ind_b = bbox(alpha('ind_lit')); Ri = rect_of([ind_b[0] - 2, ind_b[1] - 2, ind_b[2] + 2, ind_b[3] + 2])

# ---- per mode: base sheet, plate patch, band atlas [under | over | labels | label glow]
for m in MODES:
    base = load('base_' + m)
    base[..., 3] = u8((base[..., 3] / 255.0) * (1 - hole))
    base[..., :3] = (base[..., :3] * (1 - hole[..., None])).astype(np.uint8)
    L['modeAssets'][m] = {
        'base': etc2(base, 'base_' + m),
        'plate_patch': etc2(crop(load('patch_plate_' + m), rp), 'plate_patch_' + m),
        'band': etc2(np.concatenate([crop(load(p + m), Rb) for p in ['bandU_', 'bandO_', 'bandL_', 'bandLg_']], axis=1), 'band_' + m)}

# ---- shared
L['assets']['plate_labels'] = etc2(np.concatenate([crop(load(n), Rl) for n in ['plateL_spd', 'plateL_rpm', 'plateLg_spd', 'plateLg_rpm']], axis=1), 'plate_labels')
# masks as etc2 (pixel memory counts them once, a quarter of rgba8's twice); the channel whose edges matter most in alpha (EAC)
L['assets']['plate_mask'] = etc2(u8(np.stack([crop(hh, rp), crop(ticks, rp), np.zeros((rp[3], rp[2]), np.float32), crop(fill_p, rp)], -1)), 'plate_mask')   # R hatch, G ticks, A fill
above, trim, fill_b = alpha('above_band'), alpha('m_band_trim'), alpha('m_band_fill')
L['assets']['band_mask'] = etc2(u8(np.stack([crop(fill_b, Lr), crop(trim, Lr), np.zeros((Lr[3], Lr[2]), np.float32), crop(1 - above, Lr)], -1)), 'band_mask')   # R fill, G trim, A vis
L['assets']['ind'] = etc2(crop(load('ind_lit'), Ri), 'ind')
fo, ff = alpha('m_oil_fill'), alpha('m_fuel_fill')
rs = rect_of(union([bbox(fo), bbox(ff)]))
fuel_zone = np.array(Image.fromarray(u8(ff)).filter(ImageFilter.MaxFilter(7))) / 255.0 > 0.01
ps = np.where(fuel_zone[..., None], load('patch_fuel'), load('patch_oil'))
L['assets']['sub_patch'] = etc2(crop(ps, rs), 'sub_patch')
L['assets']['sub_mask'] = etc2(u8(np.stack([crop(fuel_zone.astype(np.float32), rs), np.zeros((rs[3], rs[2]), np.float32), np.zeros((rs[3], rs[2]), np.float32), crop(np.maximum(fo, ff), rs)], -1)), 'sub_mask')   # R fuel zone, A fill

# needles: the plate's, then the band's in blue, cyan and red
def cut(img, b):
    x0, y0, x1, y1 = b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2
    return img[y0:y1 + 1, x0:x1 + 1], [x0, y0, x1 - x0 + 1, y1 - y0 + 1]
sp, rest_p = cut(load('needle_plate'), nb_pl)
bands = {pal: cut(load('needle_band_' + m), nb_bd) for pal, m in [('blue', 'comfort'), ('cyan', 'eco'), ('red', 'sport')]}
rest_b = bands['blue'][1]
rows = [sp] + [bands[k][0] for k in ['blue', 'cyan', 'red']]
aw = int(np.ceil(max(r.shape[1] for r in rows) / 4) * 4); ah = int(np.ceil(sum(r.shape[0] + 2 for r in rows) / 4) * 4)
atlas = np.zeros((ah, aw, 4), np.uint8); cells = []; y = 0
for r in rows:
    atlas[y:y + r.shape[0], 0:r.shape[1]] = r; cells.append([0, y, r.shape[1], r.shape[0]]); y += r.shape[0] + 2
L['assets']['needles'] = etc2(atlas, 'needles')
cell = lambda c: [c[0] / aw, c[1] / ah, c[2] / aw, c[3] / ah]

for line in ThreadPoolExecutor(max_workers=max(2, os.cpu_count() or 2)).map(run_etc2, JOBS): print(line)

grad_t = [0, .5, .88, 1]; grad_a = [.95, .62, .9, .95]
L['palettes'] = {k: {'grad': [[grad_t[i], v['fill'][i], grad_a[i]] for i in range(4)], 'glow': v['glow'],
                     'needleCell': cell(cells[1 + ['blue', 'cyan', 'red'].index(k)])} for k, v in PAL.items()}
L['layers'] = {
    'plate': {'rect': rp, 'y0': PLATE_Y0, 'step': PLATE_STEP, 'cap': 607.0, 'needleRest': rest_p, 'needleCell': cell(cells[0]),
              'grad': [[0, '#860D0D', .95], [.5, '#9A1010', .62], [.88, '#F24A4A', .9], [1, '#FFC6C6', .95]],
              'glow': '#FF6A6A', 'glowR': 48, 'hatch': mean_rgb('m_hatch_hi'), 'hatchR': 55,
              'labels': Rl, 'labelSets': ['spd', 'rpm'], 'slide': -LSLIDE},
    'band': {'rect': Lr, 'rest': Rb, 'y0': BAND_Y0, 'step': BAND_STEP, 'cap': 567.0, 'needleRest': rest_b, 'glowR': 48,
             'shift': -SHIFT, 'slide': LSLIDE},
    'sub': {'rect': rs, 'y0': 599.78, 'y1': 449.84, 'grad': [[0, '#A8A8A8', 1], [1, '#FFFFFF', 1]]},
    'ind': {'rect': Ri, 'top': 340.874, 'bot': 579.786, 'rpm0': 4000, 'rpm1': 6800, 'segs': 10},
}
# 0.4.0: one distance-field font for every text (bake_sdf_font.js writes fonts.main); kept from the layout there now
try: L['fonts'] = json.load(open(os.path.join(APP, 'layout.json')))['fonts']
except Exception: L['fonts'] = {}
if 'main' not in L['fonts']: print('no fonts.main: run bake_sdf_font.js after this')
T = exp['text']
def ttext(t, w, align):
    x = t['x'] - w / 2 if t['anchor'] == 'middle' else t['x']
    return {'rect': [round(x), 0, w, 0], 'size': t['size'], 'base': t['baseline'], 'align': align, 'color': t['fill'], 'font': 'main'}
L['text'] = {'speed': ttext(T['speed'], 330, 'center'), 'gear': ttext(T['gear'], 220, 'left'), 'mode': ttext(T['mode'], 360, 'center')}
json.dump(L, open(os.path.join(APP, 'layout.json'), 'w'), indent=1)
print('wrote', os.path.join(APP, 'layout.json'))
