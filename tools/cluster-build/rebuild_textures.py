#!/usr/bin/env python3
"""Rebuild the approved PNG snapshot into vehicle ETC2s and the decoded PC preview.
The external GPL encoder is a build dependency only, not bundled or shipped.
Usage: python rebuild_textures.py --encoder /path/to/etc2_encode.py [--only base.etc2 ...]
(--only: encode just these; the others are decoded from their committed ETC2 for the preview)
"""
import argparse, importlib.util, json, hashlib, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
APP = ROOT / 'native/ker-cluster'
SRC = HERE / 'texture-source'
PREV = HERE / 'preview-data'

def main():
    p = argparse.ArgumentParser(); p.add_argument('--encoder', type=Path, required=True); p.add_argument('--only', nargs='*'); args = p.parse_args()
    spec = importlib.util.spec_from_file_location('external_etc2_encoder', args.encoder)
    enc = importlib.util.module_from_spec(spec); spec.loader.exec_module(enc)
    layout = json.loads((APP/'layout.json').read_text(encoding='utf-8'))
    assets = list(layout['assets'].values()) + [a for m in layout['modeAssets'].values() for a in m.values()]
    component = json.loads((APP/'component.json').read_text(encoding='utf-8'))
    manifest = {f['path'] for f in component['files']}
    for a in assets:
        name = a['file']; w,h = a['w'],a['h']; path = SRC/(Path(name).stem+'.png')
        if a['format'] != 'etc2rgba' or w%4 or h%4 or name not in manifest: raise RuntimeError(f'invalid asset: {a}')
        with Image.open(path) as im:
            if im.size != (w,h): raise RuntimeError(f'{name}: PNG {im.size}, expected {(w,h)}')
    PREV.mkdir(exist_ok=True)
    # Reuse exactly identical 4x4 pixel blocks, with the original encoder's colour/alpha search.
    # Smaller batches limit peak memory. The inverse map restores the original block order.
    for a in assets:
        name=a['file']; w,h=a['w'],a['h']; stem=Path(name).stem
        if args.only is not None and name not in args.only:
            Image.fromarray(enc.decode((APP/name).read_bytes(),w,h),'RGBA').save(PREV/(stem+'.png')); continue
        img=np.array(Image.open(SRC/(stem+'.png')).convert('RGBA'))
        blocks=enc.blocks_of(img)
        unique, inverse=np.unique(blocks.reshape(-1,64),axis=0,return_inverse=True)
        unique=unique.reshape(-1,16,4); out=[]
        print(f'Encoding {name}: {w}x{h}, {len(unique)}/{len(blocks)} distinct blocks',flush=True)
        for i in range(0,len(unique),128):
            b=unique[i:i+128]; out.append(np.concatenate([enc.encode_alpha(b[:,:,3]),enc.encode_color(b[:,:,:3],b[:,:,3])],axis=1))
        compressed=np.concatenate(out)[inverse.reshape(-1)].tobytes()
        if len(compressed)!=w*h: raise RuntimeError(f'{name}: bad encoded byte count')
        decoded=enc.decode(compressed,w,h)
        if decoded.shape!=(h,w,4): raise RuntimeError(f'{name}: bad decoded dimensions')
        (APP/name).write_bytes(compressed)
        Image.fromarray(decoded,'RGBA').save(PREV/(stem+'.png'))
    for f in manifest:
        if not (APP/f).is_file(): raise RuntimeError(f'Missing manifest file: {f}')
    subprocess.run([sys.executable,str(HERE/'build_preview.py')],check=True)
    print(f'PASS: {len(assets)} encoded textures, manifest and decoded preview',flush=True)

if __name__=='__main__': main()
