// A stand-in cluster-render socket for checking ker-cluster on a PC: answers hello like a 0.9.x service, decodes what
// the app sends (PROTOCOL.md framing) and checks it against the protocol's limits. Prints a summary.
//   node mock_render.js SOCKET [SECONDS]
'use strict';
const net = require('net'), fs = require('fs');
const sock = process.argv[2] || '/tmp/ker-mock.sock', secs = +process.argv[3] || 8;
try { fs.unlinkSync(sock); } catch (e) {}
const R = { fonts: 0, binds: new Map(), maxAssets: 0, maxPix: 0, msgs: 0, bytes: 0, ops: {}, assets: new Map(), layers: new Map(), problems: [], anims: 0, texts: [], frames: 0 };
const bad = (s) => { R.problems.push(s); };
function onJson(m) {
    R.ops[m.op] = (R.ops[m.op] || 0) + 1;
    if (m.op === 'asset') {
        if (!(m.w >= 1 && m.w <= 2048 && m.h >= 1 && m.h <= 2048)) bad('asset size ' + m.w + 'x' + m.h);
        // MOCK_PIX_MB: refuse an asset past this much pixel memory, as the service does when it is full
        const cap = +process.env.MOCK_PIX_MB, want = /etc2/.test(m.format) ? m.w * m.h : m.w * m.h * (m.format === 'r8' ? 2 : 8);
        let used = 0; R.assets.forEach((x) => { used += /etc2/.test(x.format) ? x.w * x.h : x.w * x.h * (x.format === 'r8' ? 2 : 8); });
        if (cap && used + want > cap * 1048576) { R.refusedAssets = (R.refusedAssets || 0) + 1; R.send({ ev: 'error', op: 'asset', ref: m.ref, reason: "the service's pixel memory is full" }); return; }
        R.assets.set(m.ref, m);
        R.maxAssets = Math.max(R.maxAssets, R.assets.size + R.fonts);
        if (R.assets.size + R.fonts > 16) bad('more than 16 assets at once');
    } else if (m.op === 'drop') {
        if (R.layers.has(m.ref)) { R.layers.delete(m.ref); Array.from(R.binds.keys()).forEach((k) => { if (k.indexOf(m.ref + ':') === 0) R.binds.delete(k); }); }
        if (R.assets.has(m.ref)) { const bound = Array.from(R.binds.values()).some((b) => b === m.ref); if (bound) bad('dropped asset ' + m.ref + ' still bound'); R.assets.delete(m.ref); }
    } else if (m.op === 'font') { R.fonts += 0; } else if (m.op === 'layer') {
        if (m.kind === 'effect') {
            if (Buffer.byteLength(m.fs) > 65536) bad('shader too big ' + m.ref);
            m.uniformsIn = (m.fs.match(/uniform\s+\w+\s+(\w+)/g) || []).map((x) => x.split(/\s+/).pop());
        }
        if (m.kind === 'text') m.uniformsIn = ['u_color'];
        R.layers.set(m.ref, m);
    } else if (m.op === 'uniform') {
        const l = R.layers.get(m.ref); if (!l) bad('uniform for unknown layer ' + m.ref);
        else if (l.uniformsIn.indexOf(m.name) < 0) bad('uniform ' + m.name + ' not in layer ' + m.ref + "'s shader");
    } else if (m.op === 'bind') {
        const l = R.layers.get(m.ref); if (!l || l.uniformsIn.indexOf(m.sampler) < 0) bad('bind ' + m.sampler + ' to ' + m.ref);
        if (!R.assets.has(m.asset)) bad('bind of unknown asset ' + m.asset);
        R.binds.set(m.ref + ':' + m.sampler, m.asset);
        if (R.send) setTimeout(() => R.send({ ev: 'layer', ref: m.ref, state: 'shown' }), 400);
    } else if (m.op === 'animate') {
        R.anims++;
        const l = R.layers.get(m.ref); if (!l || (m.property === 'uniform' && l.uniformsIn.indexOf(m.name) < 0)) bad('animate ' + m.name + ' on ' + m.ref);
        const k = m.keys.split(' '); if (k.length > 256) bad('too many keys');
    } else if (m.op === 'text') { R.texts.push(m.text); }
}
function onFrame(b) {
    R.frames++;
    const ref = b.readUInt32LE(0), rects = b.readUInt16LE(12), px = b.length - 14 - rects * 8;
    const a = R.assets.get(ref);
    if (!a) return;
    const want = a.format === 'etc2rgba' ? (a.w / 4) * (a.h / 4) * 16 : a.format === 'etc2rgb' ? (a.w / 4) * (a.h / 4) * 8 : a.format === 'r8' ? a.w * a.h : a.w * a.h * 4;
    if (px !== want) bad('asset ' + ref + ' (' + a.format + ' ' + a.w + 'x' + a.h + '): ' + px + ' bytes, wants ' + want);
    a.got = px;
    let pix = 0; R.assets.forEach((x) => { pix += /etc2/.test(x.format) ? (x.got || 0) : (x.got || 0) * 2; });
    R.maxPix = Math.max(R.maxPix, pix);
}
const srv = net.createServer((c) => {
    let buf = Buffer.alloc(0);
    const send = R.send = (o) => { const j = Buffer.from(JSON.stringify(o)); const h = Buffer.alloc(5); h.writeUInt32LE(j.length + 1, 0); h[4] = 0x4A; c.write(Buffer.concat([h, j])); };
    c.on('data', (d) => {
        buf = Buffer.concat([buf, d]);
        while (buf.length >= 5) {
            const len = buf.readUInt32LE(0); if (buf.length < 4 + len) break;
            const type = buf[4], body = buf.slice(5, 4 + len); buf = buf.slice(4 + len);
            R.msgs++; R.bytes += 4 + len;
            if (len > 5529664) bad('message over 5529664 bytes');
            if (type === 0x4A) { const m = JSON.parse(body.toString()); if (m.op === 'hello') { send({ ev: 'hello', proto: 1, backend: 'id7', targets: 'map:1088x480,panel:1920x720,hud:800x480',
                text: 1, cutout: 1, render_state: 1, curves: 1, values: 1, samplers: 1, canvas: 1, host_layers: 1 }); send({ ev: 'target', target: 'panel', state: 'shown' }); } else onJson(m); }
            else if (type === 0x46) onFrame(body);
        }
    });
    c.on('error', () => {});
});
srv.listen(sock, () => console.log('mock cluster-render on ' + sock));
setTimeout(() => {
    let pix = 0; R.assets.forEach((a) => { pix += /etc2/.test(a.format) ? (a.got || 0) : (a.got || 0) * 2; });
    console.log(JSON.stringify({ messages: R.msgs, bytes: R.bytes, ops: R.ops, assets: R.assets.size, layers: R.layers.size, frames: R.frames,
        pixelMemoryMB: +(pix / 1048576).toFixed(2), maxPixelMemoryMB: +(R.maxPix / 1048576).toFixed(2), maxAssets: R.maxAssets, refusedAssets: R.refusedAssets || 0, liveAssets: R.assets.size, animations: R.anims, lastTexts: R.texts.slice(-6) }, null, 1));
    console.log(R.problems.length ? 'PROBLEMS:\n ' + R.problems.join('\n ') : 'no problems');
    process.exit(R.problems.length ? 1 : 0);
}, secs * 1000);
