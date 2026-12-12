// 0.3.10: bakes the 'aux' readout font (Saira Expanded ExtraBold, design size 29.3269) for the left area's numbers and
// units into native/ker-cluster/layout.json fonts.aux, with the same glyph format as export_layers.js. One atlas serves
// every size there (a text layer scales its line to its rect's height).
//   NODE_PATH=$(npm root -g) node tools/cluster-build/bake_aux_font.js
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), LAYOUT = path.join(ROOT, 'native/ker-cluster/layout.json');
const SIZE = 29.3269, WEIGHT = 800, CHARS = '0123456789.-—Økm/L ';
(async () => {
    const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
    const p = await b.newPage();
    const woff = fs.readFileSync(path.join(ROOT, 'design/cluster/fonts/se-ExtraBold.woff2')).toString('base64');
    await p.setContent('<style>@font-face{font-family:SE;src:url(data:font/woff2;base64,' + woff + ') format("woff2");font-weight:800}</style><div style="font:800 20px SE">0</div>');
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    const font = await p.evaluate(({ size, weight, chars }) => {
        const c = document.createElement('canvas'), W = Math.ceil(size * 2), H = Math.ceil(size * 2);
        c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
        const font = weight + ' ' + size + 'px SE'; g.font = font;
        const fm = g.measureText('0'); const asc = Math.ceil(fm.fontBoundingBoxAscent), desc = Math.ceil(fm.fontBoundingBoxDescent);
        const glyphs = [];
        for (const ch of chars) {
            g.clearRect(0, 0, W, H); g.font = font; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
            const pen = Math.round(size * 0.4), base = asc + 4; g.fillText(ch, pen, base);
            const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            const adv = Math.round(g.measureText(ch).width);
            if (x1 < 0) { glyphs.push({ code: ch.codePointAt(0), w: 0, h: 0, left: 0, top: 0, advance: adv, px: '' }); continue; }
            const w = x1 - x0 + 1, h = y1 - y0 + 1, px = [];
            for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px.push(d[(y * W + x) * 4 + 3]);
            glyphs.push({ code: ch.codePointAt(0), w, h, left: x0 - pen, top: y0 - (base - asc), advance: adv, px: btoa(String.fromCharCode.apply(null, px)) });
        }
        const kern = [];
        for (const a of chars) for (const b of chars) { const k = Math.round(g.measureText(a + b).width - g.measureText(a).width - g.measureText(b).width); if (k) kern.push([a.codePointAt(0), b.codePointAt(0), k]); }
        return { size, line: asc + desc, ascent: asc, glyphs, kerning: kern };
    }, { size: SIZE, weight: WEIGHT, chars: CHARS });
    await b.close();
    const L = JSON.parse(fs.readFileSync(LAYOUT, 'utf8'));
    L.fonts.aux = font;
    fs.writeFileSync(LAYOUT, JSON.stringify(L, null, 1) + '\n');
    console.log('aux font: line ' + font.line + ', ascent ' + font.ascent + ', ' + font.glyphs.map((g) => String.fromCodePoint(g.code) + ' ' + g.w + 'x' + g.h + ' top ' + g.top + ' left ' + g.left + ' adv ' + g.advance).join(' | '));
})().catch((e) => { console.error(e); process.exit(1); });
