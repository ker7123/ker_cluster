#!/usr/bin/env python3
"""Builds preview/ker-cluster-preview.html (one file, opens in Chrome/Edge) from the car app's layout, assets and gauges.js."""
import base64, gzip, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
APP = os.path.join(ROOT, 'native', 'ker-cluster'); PREV = os.path.join(HERE, 'preview-data')
L = json.load(open(os.path.join(APP, 'layout.json')))
png, raw = {}, {}
allA = list(L['assets'].values()) + [a for m in L['modeAssets'].values() for a in m.values()]
for a in allA:
    k = a['file'].replace('.etc2', '').replace('.rgba8.gz', '')
    if a['format'] == 'etc2rgba': png[k] = base64.b64encode(open(os.path.join(PREV, k + '.png'), 'rb').read()).decode()
    else: raw[k] = base64.b64encode(gzip.open(os.path.join(APP, a['file'])).read()).decode()
t = open(os.path.join(HERE, 'preview.html'), encoding='utf-8').read()
t = t.replace('/*EMU*/', open(os.path.join(HERE, 'emu.js'), encoding='utf-8').read())
t = t.replace('/*GAUGES*/', open(os.path.join(APP, 'gauges.js'), encoding='utf-8').read())
t = t.replace('/*DATA*/', json.dumps({'layout': L, 'png': png, 'raw': raw}))
os.makedirs(os.path.join(ROOT, 'preview'), exist_ok=True)
out = os.path.join(ROOT, 'preview', 'ker-cluster-preview.html')
open(out, 'w', encoding='utf-8').write(t); print(out, len(t) // 1024, 'KB')
