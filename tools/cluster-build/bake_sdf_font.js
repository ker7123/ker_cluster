// 0.4.0: bakes the cluster's one font, a distance field (SDF) of Saira Expanded Black, into native/ker-cluster/layout.json
// fonts.main: speed, gear, drive mode, the left area's readouts, clock and outside temperature all draw from it, each at
// its own size (cluster-render 0.8.11+: a distance atlas stays sharp at any size; PROTOCOL.md "Text", font `sdf`).
// Replaces the four coverage fonts (speed, gear, mode, aux): 3 fewer assets.
//   NODE_PATH=$(npm root -g) node tools/cluster-build/bake_sdf_font.js
// Glyphs are drawn R times larger by Chrome's canvas, made a distance field there (exact Euclidean, squared, two passes)
// and sampled down: 0.5 on the edge, SPREAD atlas pixels each side. Advances and kerning: the canvas at the bake size.
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), LAYOUT = path.join(ROOT, 'native/ker-cluster/layout.json');
const SIZE = 80, SPREAD = 8, R = 4;
const CHARS = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZkm.-—Ø/+:°';
(async () => {
    const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
    const p = await b.newPage();
    const woff = fs.readFileSync(path.join(ROOT, 'design/cluster/fonts/se-Black.woff2')).toString('base64');
    await p.setContent('<style>@font-face{font-family:SE;src:url(data:font/woff2;base64,' + woff + ') format("woff2");font-weight:900}</style><div style="font:900 20px SE">0°</div>');
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    const font = await p.evaluate(({ size, spread, R, chars }) => {
        const INF = 1e20;
        // squared distance transform of f (0 or INF), one line (Felzenszwalb & Huttenlocher)
        const dt1 = (f, n, d, v, z) => {
            let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
            for (let q = 1; q < n; q++) {
                let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
                while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
                k++; v[k] = q; z[k] = s; z[k + 1] = INF;
            }
            k = 0;
            for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
        };
        const edt = (grid, W, H) => {   // grid: 0 where the distance is 0, INF elsewhere; in place
            const n = Math.max(W, H), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
            for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) f[y] = grid[y * W + x]; dt1(f, H, d, v, z); for (let y = 0; y < H; y++) grid[y * W + x] = d[y]; }
            for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) f[x] = grid[y * W + x]; dt1(f, W, d, v, z); for (let x = 0; x < W; x++) grid[y * W + x] = d[x]; }
        };
        const PAD = spread + 2, AW = Math.ceil(size * 1.6) + 2 * PAD, AH = Math.ceil(size * 1.6) + 2 * PAD, W = AW * R, H = AH * R;
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d', { willReadFrequently: true });
        const small = (s) => { g.font = '900 ' + s + 'px SE'; };
        small(size);
        const fm = g.measureText('0'), asc = Math.ceil(fm.fontBoundingBoxAscent), desc = Math.ceil(fm.fontBoundingBoxDescent);
        const PEN = PAD, BASE = PAD + asc;   // atlas pixels in the work area
        const glyphs = [];
        for (const ch of chars) {
            small(size); const adv = Math.round(g.measureText(ch).width);
            g.clearRect(0, 0, W, H); small(size * R); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
            g.fillText(ch, PEN * R, BASE * R);
            const d = g.getImageData(0, 0, W, H).data;
            let x0 = W, y0 = H, x1 = -1, y1 = -1;
            const inside = new Uint8Array(W * H);
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] >= 128) {
                inside[y * W + x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            if (x1 < 0) { glyphs.push({ code: ch.codePointAt(0), w: 0, h: 0, left: 0, top: 0, advance: adv, px: '' }); continue; }
            const ax0 = Math.floor(x0 / R) - spread, ay0 = Math.floor(y0 / R) - spread;
            const ax1 = Math.ceil((x1 + 1) / R) + spread, ay1 = Math.ceil((y1 + 1) / R) + spread;
            if (ax0 < 0 || ay0 < 0 || ax1 > AW || ay1 > AH) throw new Error('glyph ' + ch + ' outside the work area');
            const out = new Float64Array(W * H), inn = new Float64Array(W * H);
            for (let i = 0; i < W * H; i++) { out[i] = inside[i] ? 0 : INF; inn[i] = inside[i] ? INF : 0; }
            edt(out, W, H); edt(inn, W, H);
            const w = ax1 - ax0, h = ay1 - ay0, px = new Array(w * h);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                // the atlas pixel's centre in the large picture (between its pixels: the mean of the four around it)
                const cx = (ax0 + x + 0.5) * R - 0.5, cy = (ay0 + y + 0.5) * R - 0.5;
                let sd = 0;
                for (const [qx, qy] of [[Math.floor(cx), Math.floor(cy)], [Math.ceil(cx), Math.floor(cy)], [Math.floor(cx), Math.ceil(cy)], [Math.ceil(cx), Math.ceil(cy)]]) {
                    const i = qy * W + qx;
                    sd += inside[i] ? Math.sqrt(inn[i]) - 0.5 : -(Math.sqrt(out[i]) - 0.5);
                }
                const dist = sd / 4 / R;   // atlas pixels, + inside
                px[y * w + x] = Math.max(0, Math.min(255, Math.round((0.5 + dist / (2 * spread)) * 255)));
            }
            glyphs.push({ code: ch.codePointAt(0), w: w, h: h, left: ax0 - PEN, top: ay0 - (BASE - asc), advance: adv,
                px: btoa(String.fromCharCode.apply(null, px)) });
        }
        small(size);
        const kern = [];
        for (const a of chars) for (const b of chars) {
            if (a === ' ' || b === ' ') continue;
            const k = Math.round(g.measureText(a + b).width - g.measureText(a).width - g.measureText(b).width);
            if (k) kern.push([a.codePointAt(0), b.codePointAt(0), k]);
        }
        return { size: size, line: asc + desc, ascent: asc, sdf: spread, glyphs: glyphs, kerning: kern };
    }, { size: SIZE, spread: SPREAD, R: R, chars: CHARS });
    await b.close();
    const L = JSON.parse(fs.readFileSync(LAYOUT, 'utf8'));
    L.fonts = { main: font };
    fs.writeFileSync(LAYOUT, JSON.stringify(L, null, 1) + '\n');
    const area = font.glyphs.reduce((s, g) => s + (g.w + 1) * (g.h + 1), 0);
    console.log('main font: size ' + font.size + ', line ' + font.line + ', ascent ' + font.ascent + ', sdf ' + font.sdf + ', ' + font.glyphs.length + ' glyphs, ' +
        font.kerning.length + ' kerning pairs, glyph area ' + area + ' px');
})().catch((e) => { console.error(e); process.exit(1); });
