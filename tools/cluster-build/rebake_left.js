'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const HERE = __dirname;
const ROOT = path.resolve(HERE, '../..');
const DESIGN = path.join(ROOT, 'design/cluster');
const APP = path.join(ROOT, 'native/ker-cluster');
const OUT = path.join(HERE, 'out');
const PREV = path.join(HERE, 'preview-data');
const MODES = ['comfort', 'eco', 'sport', 'sportp'];
const ZERO = { spd: 0, rpm: 0, oil: 50, fuel: 0, eco: 0, avg: 3 };
const DYN = ['plate_fill', 'band_fill', 'needle_plate', 'needle_band', 'speed_value', 'gear', 'mode_name', 'oil_fill', 'fuel_fill',
    'map_window_fill', '80_acc', 'avg_fill', 'avg_ref', 'avg_ref_text', 'avg_value', 'avg_battery_fill', 'ind_fill', 'eco_avg',
    'bonus_fill', 'bonus_needle', 'bonus_num', 'hp_fill', 'tq_fill', 'hp_neddle', 'tq_neddle'];
const DYN_SEL = ['.lbgP', '.lbgB', '[id^="lbg_"]', 'g[mask="url(#mHatchHi)"]', '[data-ind]', '[data-plabels]'];

const PREP = `(${function (DYN, DYN_SEL) {
    const svg = document.getElementById('cl');
    const NOT_DRAWN = 'defs,clipPath,mask,pattern,filter,linearGradient,radialGradient,symbol,marker';
    const inDefs = (e) => !!(e.parentElement && e.parentElement.closest(NOT_DRAWN));
    const dynRoots = DYN.map((id) => document.getElementById(id)).filter(Boolean)
        .concat(...DYN_SEL.map((s) => Array.from(svg.querySelectorAll(s))));
    const isDyn = (e) => dynRoots.some((r) => r === e || r.contains(e)) || !!e.closest('[data-dyn]');
    Array.from(svg.querySelectorAll('use')).forEach((u) => {
        if (inDefs(u)) return;
        const href = u.getAttribute('href') || u.getAttribute('xlink:href');
        const ref = href && document.getElementById(href.slice(1));
        if (!ref) return;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        Array.from(u.attributes).forEach((a) => { if (!/^(href|xlink:href|x|y|width|height|id)$/.test(a.name)) g.setAttribute(a.name, a.value); });
        const x = +u.getAttribute('x') || 0, y = +u.getAttribute('y') || 0;
        g.setAttribute('transform', ((u.getAttribute('transform') || '') + ' translate(' + x + ' ' + y + ')').trim());
        const c = ref.cloneNode(true);
        c.removeAttribute('id'); c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        if (isDyn(ref)) g.setAttribute('data-dyn', '1');
        g.appendChild(c);
        u.replaceWith(g);
    });
    const LEAF = /^(path|polygon|polyline|rect|circle|ellipse|line|text|image)$/;
    const all = Array.from(svg.querySelectorAll('*')).filter((e) => !inDefs(e) && !e.closest(NOT_DRAWN));
    const leaves = all.filter((e) => LEAF.test(e.tagName) && !(e.parentElement && e.parentElement.closest('text')));
    window.__K = { all: all, leaves: leaves, isDyn: isDyn };
    window.__in = (el, l) => !!el && (el === l || el.contains(l));
    window.__hide = (e) => { e.style.fillOpacity = '0'; e.style.strokeOpacity = '0'; if (e.tagName === 'image') e.style.opacity = '0'; };
    window.__only = (keep) => leaves.forEach((l) => { if (!keep(l, all.indexOf(l))) window.__hide(l); });
}})(${JSON.stringify(DYN)}, ${JSON.stringify(DYN_SEL)})`;

async function launchBrowser() {
    for (const opts of [{}, { channel: 'msedge' }, { channel: 'chrome' }]) {
        try { return await chromium.launch(opts); } catch (e) {}
    }
    throw new Error('Playwright Chromium/Edge/Chrome 실행 실패');
}

async function openMode(browser, mode) {
    const p = await browser.newPage({ viewport: { width: 1920, height: 720 }, deviceScaleFactor: 1 });
    await p.goto(pathToFileURL(path.join(DESIGN, 'preview.html')).href);
    await p.waitForTimeout(800);
    await p.evaluate((v) => {
        const $ = (id) => document.getElementById(id);
        $('i_demo').checked = false;
        Object.keys(v).forEach((k) => { const e = $('i_' + k); e.max = 100000; e.min = -100000; e.value = v[k]; });
        const st = document.createElement('style');
        st.textContent = 'body{margin:0;background:transparent!important}.wrap{padding:0!important;max-width:none!important}' +
            '.stage{position:fixed;left:0;top:0;width:1920px;height:720px;border-radius:0!important;box-shadow:none!important}' +
            'svg#cl{width:1920px!important;height:720px!important}.ctl,.note{display:none!important}';
        document.head.appendChild(st);
    }, ZERO);
    await p.addScriptTag({ path: path.join(DESIGN, 'fx.js') });
    await p.evaluate(() => FX());
    if (mode !== 'comfort') await p.evaluate((m) => window._freeze(m, 1), mode);
    await p.waitForTimeout(2600);
    await p.evaluate(() => {
        if (window.lsAt) { window.lsAt(-99999); window.lsAt = () => {}; }
        Object.keys(G.LS.plate).forEach((k) => G.LS.plate[k].setAttribute('data-plabels', k));
        const f = document.getElementById('ind_fill'); let n = f.nextElementSibling;
        for (let i = 0; i < 2 && n; i++, n = n.nextElementSibling) n.setAttribute('data-ind', '1');
    });
    await p.waitForTimeout(200);
    return p;
}

async function shot(p, outPath, black) {
    await p.evaluate((b) => { document.querySelector('.stage').style.background = b ? '#000' : 'transparent'; }, !!black);
    await p.waitForTimeout(200);
    await p.screenshot({ path: outPath, clip: { x: 0, y: 0, width: 1920, height: 720 }, omitBackground: !black });
}

(async () => {
    const L = JSON.parse(fs.readFileSync(path.join(APP, 'layout.json'), 'utf8'));
    const K = L.K;
    fs.mkdirSync(OUT, { recursive: true });
    const browser = await launchBrowser();
    const bandExpr = "(document.getElementById('20_band') || document.getElementById('_x32_0_x5F_band'))";
    const redExpr = "(document.getElementById('70_red') || document.getElementById('_x37_0_x5F_red'))";
    let clip = null;

    try {
        for (const m of MODES) {
            const pBase = await openMode(browser, m);
            if (!clip) {
                clip = await pBase.evaluate((K) => {
                    const pl = document.getElementById('pl_shape') || document.querySelector('#panel_left_bg path, #panel_left_bg polygon');
                    if (!pl || !pl.getTotalLength) return [310, 572, 120, 585];
                    const len = pl.getTotalLength();
                    let sMin = 1e9, sMax = -1e9, yMin = 1e9, yMax = -1e9;
                    for (let i = 0; i <= 400; i++) {
                        const pt = pl.getPointAtLength((i / 400) * len);
                        const s = pt.x + K * pt.y;
                        if (s < sMin) sMin = s; if (s > sMax) sMax = s;
                        if (pt.y < yMin) yMin = pt.y; if (pt.y > yMax) yMax = pt.y;
                    }
                    return [+(sMin + 5).toFixed(1), +(sMax - 5).toFixed(1), +(yMin + 5).toFixed(1), +(yMax - 5).toFixed(1)];
                }, K);
            }
            await pBase.evaluate(PREP);
            const hasRed = await pBase.evaluate(`!!(${redExpr})`);
            if (!hasRed) throw new Error('SVG에서 70_red 그룹을 찾지 못했습니다.');
            await pBase.evaluate(`__only((l)=>!__K.isDyn(l)&&!__in(${bandExpr},l)&&!__in(${redExpr},l))`);
            await shot(pBase, path.join(OUT, 'base_' + m + '.png'), true);
            await pBase.close();

            const pLeft = await openMode(browser, m);
            await pLeft.evaluate(PREP);
            await pLeft.evaluate(`__only((l)=>!__K.isDyn(l)&&__in(${redExpr},l))`);
            await shot(pLeft, path.join(OUT, 'left_' + m + '.png'), false);
            await pLeft.close();
            process.stdout.write('[BAKE] ' + m + ' base+left 완료\n');
        }

        // Canvas 후처리: left 통합 bbox 크롭 + 기존 base 알파(지도창 구멍) 이식
        const proc = await browser.newPage({ viewport: { width: 1920, height: 720 } });
        const toUri = (fp) => 'data:image/png;base64,' + fs.readFileSync(fp).toString('base64');
        const leftUris = {}, newBaseUris = {}, oldBaseUris = {};
        for (const m of MODES) {
            leftUris[m] = toUri(path.join(OUT, 'left_' + m + '.png'));
            newBaseUris[m] = toUri(path.join(OUT, 'base_' + m + '.png'));
            oldBaseUris[m] = toUri(path.join(PREV, 'base_' + m + '.png'));
        }
        const res = await proc.evaluate(async ({ modes, leftUris, newBaseUris, oldBaseUris }) => {
            const loadImg = (src) => new Promise((ok, ng) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ng; im.src = src; });
            const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 720;
            const ctx = cv.getContext('2d');
            let minX = 1920, minY = 720, maxX = -1, maxY = -1;
            const leftImgs = {};
            for (const m of modes) {
                const im = await loadImg(leftUris[m]); leftImgs[m] = im;
                ctx.clearRect(0, 0, 1920, 720); ctx.drawImage(im, 0, 0);
                const d = ctx.getImageData(0, 0, 1920, 720).data;
                for (let y = 0; y < 720; y++) {
                    for (let x = 0; x < 1920; x++) {
                        if (d[(y * 1920 + x) * 4 + 3] > 2) {
                            if (x < minX) minX = x; if (x > maxX) maxX = x;
                            if (y < minY) minY = y; if (y > maxY) maxY = y;
                        }
                    }
                }
            }
            if (maxX < minX) throw new Error('left 레이어에 렌더링된 픽셀이 없습니다.');
            const rx = Math.max(0, Math.floor((minX - 4) / 4) * 4);
            const ry = Math.max(0, Math.floor((minY - 4) / 4) * 4);
            const rx2 = Math.min(1920, Math.ceil((maxX + 5) / 4) * 4);
            const ry2 = Math.min(720, Math.ceil((maxY + 5) / 4) * 4);
            const rest = [rx, ry, rx2 - rx, ry2 - ry];
            const lx = Math.max(0, Math.floor((rx - 88) / 4) * 4);
            const lx2 = Math.min(1920, Math.ceil((rx2 + 88) / 4) * 4);
            const rect = [lx, ry, lx2 - lx, ry2 - ry];

            const croppedLeft = {}, maskedBase = {};
            const c2 = document.createElement('canvas'); c2.width = rest[2]; c2.height = rest[3];
            const g2 = c2.getContext('2d');
            for (const m of modes) {
                g2.clearRect(0, 0, rest[2], rest[3]);
                g2.drawImage(leftImgs[m], rest[0], rest[1], rest[2], rest[3], 0, 0, rest[2], rest[3]);
                croppedLeft[m] = c2.toDataURL('image/png').split(',')[1];

                const nIm = await loadImg(newBaseUris[m]);
                const oIm = await loadImg(oldBaseUris[m]);
                ctx.clearRect(0, 0, 1920, 720); ctx.drawImage(oIm, 0, 0);
                const od = ctx.getImageData(0, 0, 1920, 720).data;
                ctx.clearRect(0, 0, 1920, 720); ctx.drawImage(nIm, 0, 0);
                const nd = ctx.getImageData(0, 0, 1920, 720);
                const d = nd.data;
                for (let i = 3; i < d.length; i += 4) {
                    const a = od[i];
                    d[i] = a;
                    if (a === 0) { d[i - 3] = 0; d[i - 2] = 0; d[i - 1] = 0; }
                }
                ctx.putImageData(nd, 0, 0);
                maskedBase[m] = cv.toDataURL('image/png').split(',')[1];
            }
            return { rest, rect, croppedLeft, maskedBase };
        }, { modes: MODES, leftUris, newBaseUris, oldBaseUris });
        await proc.close();

        for (const m of MODES) {
            fs.writeFileSync(path.join(PREV, 'base_' + m + '.png'), Buffer.from(res.maskedBase[m], 'base64'));
            fs.writeFileSync(path.join(PREV, 'left_' + m + '.png'), Buffer.from(res.croppedLeft[m], 'base64'));
        }
        const meta = { rest: res.rest, rect: res.rect, clip: clip };
        fs.writeFileSync(path.join(OUT, 'left_meta.json'), JSON.stringify(meta, null, 2), 'utf8');
        console.log('[META]', JSON.stringify(meta));
    } finally {
        await browser.close();
    }
})().catch((e) => { console.error(e); process.exit(1); });