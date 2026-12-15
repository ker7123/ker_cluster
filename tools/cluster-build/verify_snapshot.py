#!/usr/bin/env python3
"""Offline structural verification for the committed ETC2 candidate, stdlib only."""
import hashlib, json, struct, tarfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
APP = ROOT/'native/ker-cluster'
L = json.loads((APP/'layout.json').read_text(encoding='utf-8'))
C = json.loads((APP/'component.json').read_text(encoding='utf-8'))
assets = list(L['assets'].values()) + [a for m in L['modeAssets'].values() for a in m.values()]
manifest = {x['path'] for x in C['files']}
assert len(assets)==len({a['file'] for a in assets})==13
for a in assets:
    f=a['file'];w,h=a['w'],a['h']
    assert a['format']=='etc2rgba' and w%4==h%4==0 and f in manifest
    assert (APP/f).stat().st_size==w*h, f
    p=ROOT/'tools/cluster-build/texture-source'/(Path(f).stem+'.png')
    with p.open('rb') as fp: hdr=fp.read(24)
    assert hdr[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',hdr[16:24])==(w,h),f
for f in manifest: assert (APP/f).is_file(),f
for unit in C['units']: assert (APP/unit['from']).is_file(),unit
for line in (ROOT/'release/ETC2-SHA256SUMS').read_text().splitlines():
    digest,name=line.split('  ',1); assert hashlib.sha256((APP/name).read_bytes()).hexdigest()==digest,name
base=ROOT/'app/ker_cluster_toggle'; a=base/'ker_cluster_toggle.src.tgz';b=base/'ker_cluster_toggle@0.1.0.src.tgz'
assert a.read_bytes()==b.read_bytes()
with tarfile.open(a,'r:gz') as t:
    for member in t.getmembers():
        p=Path(member.name);assert not p.is_absolute() and '..' not in p.parts and not member.issym() and not member.islnk()
        if member.isfile():assert (base/p).read_bytes()==t.extractfile(member).read(),member.name
import re
assert re.search(r"const VERSION = '([^']+)'", (APP/'cluster.js').read_text(encoding='utf-8')).group(1) == C['version'], 'cluster.js VERSION differs from component.json'
catalog = ROOT/'mgu-repo.json'
if catalog.exists():
    draft = ROOT/'release/mgu-repo.template.json'
    assert json.loads(catalog.read_text(encoding='utf-8')) == json.loads(draft.read_text(encoding='utf-8')), 'Store catalog differs from the tested draft'
print('PASS: 13 ETC2 sizes, PNG dimensions, SHA-256, manifest, service unit and toggle archives; Store catalog checked when present')
