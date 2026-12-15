// SPDX-License-Identifier: MPL-2.0
// ker-cluster: the cluster's layers on cluster-render's panel target (1920x720). Runs in the car service (cluster.js,
// Node 8) and, for checking on a PC, against tools/cluster-build's WebGL stand-in for cluster-render.
//
// Layers, bottom to top (the AA map mirror of carplay-map is a video layer, class content z 0):
//   ambient   0 window      the map window's dark glass, seen when no map is drawn
//   content  10 base        the static design, the same in every mode (one etc2rgba sheet; the map window is a hole)
//   content  11 panel       the three panel faces again: SPORT+ red faded in, an aurora seen in the glass (slow, own clock)
//   content  12 left        the left area (13: the next mode's, during a mode change)
//   content  20 band        the band (RPM / speed / economy) as one piece: it slides under the plate in a mode change
//   content  30 plate       speed or RPM: fill, hatch highlight, labels, ticks turning black, label glow, needle
//   content  35 shift       SPORT+ shift lights
//   content  40 sub         engine temperature and fuel bars
//   content  50 text        speed, gear, drive mode, clock, outside temperature
// Every moving part is a uniform the renderer animates: one message per change.
// A mode's own pictures (band, left area, plate patch: one sheet, layout.json modeAtlas) are sent when the mode comes and
// dropped after it goes, so at most two modes' sheets are on the display at once (cluster-render: 16 assets a client,
// the font included; 16 MB of pixels for everyone). The base and the panel's colours never change pictures.
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.KerGauges = factory();
}(this, function () {
    'use strict';

    const SPD = [0, 20, 40, 60, 100, 140, 200, 260];   // the speed scale (8 steps)
    function spdIdx(v) {
        if (!(v > 0)) return 0;
        if (v >= 260) return Math.min(8, 7 + (v - 260) / 60);
        for (let i = 0; i < 7; i++) if (v <= SPD[i + 1]) return i + (v - SPD[i]) / (SPD[i + 1] - SPD[i]);
        return 0;
    }
    const IDX = { spd: spdIdx, rpm: (r) => r / 1000, eco: (e) => e / 7.5 };   // role -> scale index 0..8
    const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
    const f = (x) => { const s = (+x).toFixed(5); return s.indexOf('.') < 0 ? s + '.0' : s; };
    const v3 = (c) => 'vec3(' + c.map(f).join(',') + ')';
    const gradVec = (stops) => [].concat.apply([], stops.map((s) => hex(s[1]).concat([s[2]])));

    const HEAD = '#version 100\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v_uv;\n';
    // gradient with stops at t = 0, .5, .88, 1; colours from u_g (rgb, a)
    const GRAD = 'uniform vec4 u_g[4];\nvec4 grad(float t){\n if (t <= 0.5) return mix(u_g[0], u_g[1], t/0.5);\n' +
        ' if (t <= 0.88) return mix(u_g[1], u_g[2], (t-0.5)/0.38);\n return mix(u_g[2], u_g[3], clamp((t-0.88)/0.12, 0.0, 1.0));\n}\n';
    const OVER = 'void over(inout vec3 col, inout float a, vec3 c, float ca){ col = c*ca + col*(1.0-ca); a = ca + a*(1.0-ca); }\n';
    const inBox = 'float inbox(vec2 r){ return step(0.0, r.x)*step(r.x, 1.0)*step(0.0, r.y)*step(r.y, 1.0); }\n';

    const FS_PROBE = HEAD + 'uniform sampler2D u_a;\nuniform float u_k;\nvoid main(){ gl_FragColor = texture2D(u_a, v_uv) * u_k; }\n';
    // uv (0..1) in a picture placed at R [x, y, w, h] in a sheet of size A, kept half a pixel inside it (bilinear
    // sampling never reaches the next picture)
    const atFn = (name, R, A) => 'vec2 ' + name + '(vec2 u){ return (vec2(' + f(R[0]) + ',' + f(R[1]) + ') + clamp(u*vec2(' + f(R[2]) + ',' + f(R[3]) + '), vec2(0.5), vec2(' +
        f(R[2] - 0.5) + ',' + f(R[3] - 0.5) + '))) / vec2(' + f(A[0]) + ',' + f(A[1]) + '); }\n';
    const FS_SHEET = HEAD + 'uniform sampler2D u_tex;\nuniform float u_alpha;\nvoid main(){ vec4 c = texture2D(u_tex, v_uv); gl_FragColor = vec4(c.rgb, c.a*u_alpha); }\n';
    function fsLeft(K, MA) {
        return HEAD + atFn('atL', MA.left, MA.size) + 'uniform sampler2D u_tex;\nuniform vec2 u_size;\nuniform vec2 u_org;\nuniform vec4 u_rest;\nuniform vec4 u_clip;\nuniform float u_shift;\nuniform float u_alpha;\nuniform vec4 u_pic;\nuniform float u_pc;\n' +
            inBox + barFn(K) +
            'void main(){\n vec2 p = v_uv*u_size;\n vec2 sp = p + u_org;\n float s = sp.x + ' + f(K) + '*sp.y;\n' +
            ' float cl = smoothstep(u_clip.x - 1.0, u_clip.x + 1.0, s) * (1.0 - smoothstep(u_clip.y - 1.0, u_clip.y + 1.0, s)) * smoothstep(u_clip.z - 1.0, u_clip.z + 1.0, sp.y) * (1.0 - smoothstep(u_clip.w - 1.0, u_clip.w + 1.0, sp.y));\n' +
            ' vec2 q = p - vec2(u_shift, 0.0);\n vec2 r = (q - u_rest.xy) / u_rest.zw;\n float ok = inbox(r);\n' +
            ' vec4 c = texture2D(u_tex, atL(clamp(r, 0.002, 0.998)));\n vec3 col = c.rgb; float a = c.a * ok;\n' +
            ' vec2 pp = q - u_rest.xy;\n' +
            // 0.4.0 the battery pictogram (drawn cyan at 35%): cyan while recuperating, the gauge's grey otherwise
            ' if (pp.x >= u_pic.x && pp.x <= u_pic.z && pp.y >= u_pic.y && pp.y <= u_pic.w && c.b > c.r + 0.3) { col = mix(vec3(0.388), vec3(0.0, 0.788, 1.0), u_pc); a = clamp(c.a / 0.35, 0.0, 1.0) * ok; }\n' +
            ' bar(col, a, pp, u_b0, u_n0, u_m0, u_c0);\n bar(col, a, pp, u_b1, u_n1, u_m1, u_c1);\n' +
            ' gl_FragColor = vec4(col, a * cl * u_alpha);\n}\n';
    }
    /* 0.3.10: the left area's gauges (design: fill light grey #A8A8A8 at the start -> white at its end, the end follows the
     * fill; needle like the band's: white core fading at both ends, weak glow #D0E0FF 55%). One bar: b = (s0, s1, y at 0,
     * y at full) in the picture's pixels, s = x + K*y across the slanted bar; n = the needle's y. Ticks under the fill go black. */
    function barFn(K) {
        return 'uniform vec4 u_b0;\nuniform vec4 u_b1;\nuniform float u_n0;\nuniform float u_n1;\nuniform vec2 u_m0;\nuniform vec2 u_m1;\nuniform float u_c0;\nuniform float u_c1;\n' +
            'void bar(inout vec3 col, inout float a, vec2 pp, vec4 b, float n, vec2 m, float cy){\n' +
            ' if (b.y <= b.x) return;\n float s = pp.x + ' + f(K) + '*pp.y;\n float inS = step(b.x, s)*step(s, b.y);\n' +
            ' float len = abs(n - b.z);\n float lo = min(b.z, n), hi = max(b.z, n);\n' +
            ' if (inS > 0.5 && len > 0.5 && pp.y >= lo && pp.y <= hi && a > 0.5) {\n' +
            '  float t = abs(pp.y - b.z) / len;\n bool tick = col.b > col.r + 0.05 && col.r < 0.3;\n' +
            '  col = tick ? vec3(0.0) : cy > 1.5 ? mix(vec3(0.0, 0.518, 0.659), vec3(0.0, 0.788, 1.0), t) : cy > 0.5 ? vec3(0.0, 0.788, 1.0) : mix(vec3(0.659), vec3(1.0), t);\n }\n' +
            ' if (m.y <= m.x) return;\n float d = abs(pp.y - n);\n float e = smoothstep(m.x, m.x + 12.0, s) * (1.0 - smoothstep(m.y - 6.0, m.y, s));\n' +
            ' float core = (1.0 - smoothstep(0.7, 1.6, d)) * e, glow = (1.0 - smoothstep(1.2, 5.0, d)) * 0.55 * e;\n' +
            ' col = mix(col, vec3(0.816, 0.878, 1.0), glow * (1.0 - core) * (1.0 - a*0.5));\n col = mix(col, vec3(1.0), core);\n a = max(a, max(core, glow));\n}\n';
    }

    /* The three panel faces (2026-12-12 design): base under them, SPORT+ red faded in by u_red (the panel picture's
     * alpha is where SPORT+ differs: the faces, not their lit rims), an aurora seen in the glass over them (screen),
     * from one 512x192 picture read twice, flowing at different speeds; colours from u_a* to u_b* by u_mx. */
    function fsPanel(PN, A) {
        const r = PN.rect, au = PN.aurora;
        return HEAD + atFn('atT', PN.tex, A) +
            'uniform sampler2D u_base;\nuniform sampler2D u_pan;\nuniform vec2 u_size;\nuniform float u_red;\nuniform float u_mx;\nuniform float u_k;\nuniform highp float u_time;\n' +
            'uniform vec3 u_a0;\nuniform vec3 u_a1;\nuniform vec3 u_a2;\nuniform vec3 u_b0;\nuniform vec3 u_b1;\nuniform vec3 u_b2;\n' +
            'float aur(vec2 q){ return texture2D(u_pan, (vec2(' + f(au[0]) + ',' + f(au[1]) + ') + vec2(clamp(fract(q.x)*' + f(au[2]) + ', 0.5, ' + f(au[2] - 0.5) + '), clamp(q.y*' + f(au[3]) + ', 0.5, ' + f(au[3] - 0.5) + '))) / vec2(' + f(A[0]) + ',' + f(A[1]) + ')).r; }\n' +
            'void main(){\n vec2 s = (v_uv*u_size + vec2(' + f(r[0]) + ',' + f(r[1]) + ')) / vec2(1920.0, 720.0);\n' +
            ' vec4 pr = texture2D(u_pan, atT(v_uv));\n float m = pr.a;\n if (m < 0.004) { gl_FragColor = vec4(0.0); return; }\n' +
            ' vec3 col = mix(texture2D(u_base, s).rgb, pr.rgb, u_red);\n' +
            ' highp float t = u_time * ' + f(PN.speed) + ';\n' +
            ' vec2 p1 = vec2(s.x*1.25 + t*0.0045 + 0.03*sin(s.y*5.0 + t*0.13), s.y*1.05 + 0.08);\n' +
            ' vec2 p2 = vec2(s.x*0.8 - t*0.0028 + 0.37 + 0.02*sin(s.y*7.0 - t*0.09), s.y*1.15 + 0.02*sin(s.x*9.0 + t*0.11));\n' +
            ' float a = aur(p1)*0.7 + aur(p2)*0.55;\n a *= 0.8 + 0.2*sin(t*0.21 + s.x*3.0);\n' +
            ' vec3 c0 = mix(u_a0, u_b0, u_mx), c1 = mix(u_a1, u_b1, u_mx), c2 = mix(u_a2, u_b2, u_mx);\n' +
            ' vec3 ac = a < 0.5 ? mix(c0*0.6, c1, a/0.5) : mix(c1, c2, clamp((a-0.5)/0.5, 0.0, 1.0));\n' +
            ' float g = u_k * clamp(a*1.2, 0.0, 1.0) * (1.05 - 0.35*s.y);\n' +
            ' gl_FragColor = vec4(1.0 - (1.0 - col)*(1.0 - ac*g), m);\n}\n';
    }

    function fsWindow(W, K) {
        return HEAD + 'uniform vec2 u_size;\nvoid main(){\n vec2 p = v_uv*u_size;\n float c = ' + f(W.c) + ', k = ' + f(K) + ';\n' +
            ' float a = clamp(p.x + k*p.y - c + 0.5, 0.0, 1.0) * clamp((u_size.x-p.x) + k*(u_size.y-p.y) - c + 0.5, 0.0, 1.0);\n' +
            ' gl_FragColor = vec4(0.027, 0.039, 0.071, a);\n}\n';
    }

    // Glow needs room outside the baked gauge rectangles. Keep the original local coordinates
    // for all masks, texture lookups, needles and animated uniforms; only the render quad grows.
    const GLOW_PAD = 64;
    function glowRect(r) {
        const x = Math.max(0, r[0] - GLOW_PAD), y = Math.max(0, r[1] - GLOW_PAD);
        return [x, y, Math.min(1920, r[0] + r[2] + GLOW_PAD) - x, Math.min(720, r[1] + r[3] + GLOW_PAD) - y];
    }
    function glowCoords(r) {
        const e = glowRect(r);
        return ' vec2 p = v_uv*vec2(' + f(e[2]) + ', ' + f(e[3]) + ') + vec2(' + f(e[0] - r[0]) + ', ' + f(e[1] - r[1]) + ');\n' +
            ' vec2 uv = p/u_size; float body = inbox(uv);\n';
    }
    // the plate: hatch highlight, fill, static patch, label set (slides/fades), black ticks under the fill, glow, needle
    function fsPlate(g, K, MA) {
        const r = g.rect;
        return HEAD + atFn('atP', MA.patch, MA.size) + 'uniform sampler2D u_patch;\nuniform sampler2D u_mask;\nuniform sampler2D u_needle;\nuniform sampler2D u_labels;\n' +
            'uniform vec2 u_size;\nuniform vec4 u_cell;\nuniform vec4 u_nrest;\nuniform vec4 u_lrect;\nuniform float u_ny;\nuniform float u_lset;\nuniform float u_lx;\nuniform float u_la;\n' +
            GRAD + OVER + inBox +
            'vec3 pglow(vec2 r, float cy, float halfRow){ float ok = inbox(r)*step(abs(r.y-cy), halfRow); r.x = clamp(r.x, 0.002, 0.998); vec4 c = texture2D(u_labels, vec2((r.x + 2.0 + u_lset)*0.25, clamp(r.y, 0.0, 1.0))); return c.rgb*c.a*ok; }\n' +
            'vec3 pHalo(vec2 p, float idx, float y0, float k, float rowStep){\n' +
            ' float cy = y0-idx*rowStep; float w = clamp(1.0-abs(cy-u_ny)/' + f(g.glowR) + ', 0.0, 1.0);\n' +
            ' if (w <= 0.0 || u_la <= 0.0 || abs(p.y-cy) > rowStep*0.7+24.0) return vec3(0.0);\n' +
            ' float cx = u_lrect.x + (u_lrect.z - k*7.0*rowStep)*0.5 - k*(cy-y0); vec2 piv = vec2(cx+u_lx,cy);\n' +
            ' vec2 r = (piv+(p-piv)/(1.0+0.4*w)-vec2(u_lx,0.0)-u_lrect.xy)/u_lrect.zw;\n' +
            ' float yc = (cy-u_lrect.y)/u_lrect.w, hr = rowStep*0.5/u_lrect.w; vec2 d1 = vec2(0.028, 0.016), d2 = vec2(0.056, 0.032);\n' +
            // Every tap is outside the source cell / label row here; skip all nine texture reads.
            ' if (r.x < -0.057 || r.x > 1.057 || r.y < max(0.0,yc-hr)-0.033 || r.y > min(1.0,yc+hr)+0.033) return vec3(0.0);\n' +
            ' vec3 h0 = pglow(r,yc,hr);\n' +
            ' vec3 h1 = (pglow(r+d1,yc,hr)+pglow(r-d1,yc,hr)+pglow(r+vec2(d1.x,-d1.y),yc,hr)+pglow(r+vec2(-d1.x,d1.y),yc,hr))*0.25;\n' +
            ' vec3 h2 = (pglow(r+vec2(d2.x,0.0),yc,hr)+pglow(r-vec2(d2.x,0.0),yc,hr)+pglow(r+vec2(0.0,d2.y),yc,hr)+pglow(r-vec2(0.0,d2.y),yc,hr))*0.25;\n' +
            ' return (h0+h1*0.75+h2*0.45)*u_la*w;\n}\n' +
            'void main(){\n' + glowCoords(r) + ' vec4 m = texture2D(u_mask, clamp(uv, 0.0, 1.0)) * body;\n' +
            ' float y0 = ' + f(g.y0 - r[1]) + ', cap = ' + f(g.cap - r[1]) + ', k = ' + f(K) + ';\n' +
            ' float below = clamp(p.y - u_ny + 0.5, 0.0, 1.0);\n float d = abs(p.y - u_ny);\n' +
            ' vec3 col = vec3(0.0); float a = 0.0;\n' +
            ' over(col, a, ' + v3(g.hatch) + ', m.r * clamp(1.0 - d/' + f(g.hatchR) + ', 0.0, 1.0));\n' +
            ' vec4 gc = grad(clamp((y0 - p.y) / max(y0 - min(u_ny, cap), 1.0), 0.0, 1.0));\n over(col, a, gc.rgb, gc.a * m.a * below);\n' +
            ' vec4 pc = texture2D(u_patch, atP(clamp(uv, 0.0, 1.0))); pc.a *= body;\n float pS = (p.x + ' + f(r[0]) + ') + k * (p.y + ' + f(r[1]) + ');\n over(col, a, pc.rgb, pc.a * smoothstep(1578.7, 1580.7, pS));\n' +
            ' float pStep = ' + f(g.step) + ', pIdx = clamp(floor((y0 - p.y) / pStep + 0.5), 0.0, 8.0);\n' +
            ' float pCy = y0 - pIdx * pStep, pCx = u_lrect.x + (u_lrect.z - k * 7.0 * pStep) * 0.5 - k * (pCy - y0);\n' +
            ' float pGw = clamp(1.0 - abs(pCy - u_ny)/' + f(g.glowR) + ', 0.0, 1.0), pSc = 1.0 + 0.4 * pGw;\n' +
            ' vec2 pPiv = vec2(pCx + u_lx, pCy), pSp = pPiv + (p - pPiv) / pSc;\n' +
            ' vec2 rl = (pSp - vec2(u_lx, 0.0) - u_lrect.xy) / u_lrect.zw;\n float il = inbox(rl) * u_la * body;\n' +
            ' vec4 lc = texture2D(u_labels, vec2((clamp(rl.x, 0.002, 0.998) + u_lset) * 0.25, clamp(rl.y, 0.0, 1.0)));\n over(col, a, lc.rgb, lc.a * il);\n' +
            ' over(col, a, vec3(0.0), m.g * below);\n' +
            ' float hIdx = clamp(floor((y0-u_ny)/pStep), 0.0, 8.0);\n' +
            ' col += pHalo(p,hIdx,y0,k,pStep); if (hIdx < 8.0) col += pHalo(p,hIdx+1.0,y0,k,pStep);\n' +
            ' float dy = u_ny - y0;\n vec2 q = (p - vec2(-k*dy, dy) - u_nrest.xy) / u_nrest.zw;\n' +
            ' if (inbox(q) > 0.5) { vec4 n = texture2D(u_needle, u_cell.xy + q*u_cell.zw); over(col, a, n.rgb, n.a * body); }\n' +
            ' gl_FragColor = vec4(col, a);\n}\n';
    }

    // the band, drawn shifted by u_shift: under-fill art, fill, over-fill art, needle (all cut at the trim line), then its
    // label set (slides/fades on its own) and glow; everything hidden where the plate and the rest lie over it (vis)
    function fsBand(g, K, MA) {
        const r = g.rect;
        return HEAD + atFn('atB', MA.band, MA.size) + 'uniform sampler2D u_band;\nuniform sampler2D u_mask;\nuniform sampler2D u_needle;\n' +
            'uniform vec2 u_size;\nuniform vec4 u_rest;\nuniform vec4 u_cell;\nuniform vec4 u_nrest;\nuniform vec3 u_glow;\n' +
            'uniform float u_ny;\nuniform float u_shift;\nuniform float u_lx;\nuniform float u_la;\n' + GRAD + OVER + inBox +
            'vec4 part(vec2 r, float i){ float ok = inbox(r); r.x = clamp(r.x, 0.002, 0.998); vec4 c = texture2D(u_band, atB(vec2((r.x + i) * 0.25, clamp(r.y, 0.0, 1.0)))); c.a *= ok; return c; }\n' +
            'vec3 bglow(vec2 r, float cy, float halfRow){ vec4 c = part(r, 3.0); return c.rgb*c.a*step(abs(r.y-cy), halfRow); }\n' +
            'vec3 bHalo(vec2 p, float idx, float y0, float k, float rowStep){\n' +
            ' float cy = y0-idx*rowStep; float w = clamp(1.0-abs(cy-u_ny)/' + f(g.glowR) + ', 0.0, 1.0);\n' +
            ' if (w <= 0.0 || u_la <= 0.0 || abs(p.y-cy) > rowStep*0.7+24.0) return vec3(0.0);\n' +
            ' float cx = ' + f(1609.1 - r[0]) + ' - k*(cy-y0); vec2 piv = vec2(cx+u_lx,cy);\n' +
            ' vec2 r = (piv+(p-piv)/(1.0+0.4*w)-vec2(u_lx,0.0)-u_rest.xy)/u_rest.zw;\n' +
            ' float yc = (cy-u_rest.y)/u_rest.w, hr = rowStep*0.5/u_rest.w; vec2 d1 = vec2(0.022, 0.015), d2 = vec2(0.044, 0.030);\n' +
            // Every tap is outside the source cell / label row here; skip all nine texture reads.
            ' if (r.x < -0.045 || r.x > 1.045 || r.y < max(0.0,yc-hr)-0.031 || r.y > min(1.0,yc+hr)+0.031) return vec3(0.0);\n' +
            ' vec3 h0 = bglow(r,yc,hr);\n' +
            ' vec3 h1 = (bglow(r+d1,yc,hr)+bglow(r-d1,yc,hr)+bglow(r+vec2(d1.x,-d1.y),yc,hr)+bglow(r+vec2(-d1.x,d1.y),yc,hr))*0.25;\n' +
            ' vec3 h2 = (bglow(r+vec2(d2.x,0.0),yc,hr)+bglow(r-vec2(d2.x,0.0),yc,hr)+bglow(r+vec2(0.0,d2.y),yc,hr)+bglow(r-vec2(0.0,d2.y),yc,hr))*0.25;\n' +
            ' return (h0+h1*0.75+h2*0.45)*u_la*w;\n}\n' +
            'void main(){\n' + glowCoords(r) + ' vec4 m = texture2D(u_mask, clamp(uv, 0.0, 1.0)) * body;\n vec2 q = p - vec2(u_shift, 0.0);\n' +
            ' float y0 = ' + f(g.y0 - r[1]) + ', cap = ' + f(g.cap - r[1]) + ', k = ' + f(K) + ';\n' +
            ' float below = clamp(q.y - u_ny + 0.5, 0.0, 1.0);\n float d = abs(p.y - u_ny);\n' +
            ' vec2 rr = (q - u_rest.xy) / u_rest.zw;\n vec3 col = vec3(0.0); float a = 0.0; vec4 c;\n' +
            ' c = part(rr, 0.0); over(col, a, c.rgb, c.a);\n' +
            ' vec2 qm = q / u_size; float fm = texture2D(u_mask, clamp(qm, 0.0, 1.0)).r * inbox(qm);\n' +
            ' vec4 gc = grad(clamp((y0 - q.y) / max(y0 - min(u_ny, cap), 1.0), 0.0, 1.0));\n over(col, a, gc.rgb, gc.a * fm * below);\n' +
            ' c = part(rr, 1.0); over(col, a, c.rgb, c.a);\n' +
            ' float dy = u_ny - y0;\n vec2 n = (q - vec2(-k*dy, dy) - u_nrest.xy) / u_nrest.zw;\n' +
            ' if (inbox(n) > 0.5) { vec4 nc = texture2D(u_needle, u_cell.xy + n*u_cell.zw); over(col, a, nc.rgb, nc.a); }\n' +
            ' col *= m.g; a *= m.g;\n' +
            ' float bStep = ' + f(g.step) + ', bIdx = clamp(floor((y0 - p.y) / bStep + 0.5), 0.0, 8.0);\n' +
            // Band labels share a left-aligned baseline (x = 1609.1 at index 0 in the 1920x720 design).
            // Scale around that left edge and the existing vertical centre, including label slide and glow.
            ' float bCy = y0 - bIdx * bStep, bLx = ' + f(1609.1 - r[0]) + ' - k * (bCy - y0);\n' +
            ' float bGw = clamp(1.0 - abs(bCy - u_ny)/' + f(g.glowR) + ', 0.0, 1.0), bSc = 1.0 + 0.4 * bGw;\n' +
            ' vec2 bPiv = vec2(bLx + u_lx, bCy), bSp = bPiv + (p - bPiv) / bSc;\n' +
            ' vec2 rl = (bSp - vec2(u_lx, 0.0) - u_rest.xy) / u_rest.zw;\n c = part(rl, 2.0); over(col, a, c.rgb, c.a * u_la);\n' +
            ' col *= m.a; a *= m.a;\n' +
            ' float hIdx = clamp(floor((y0-u_ny)/bStep), 0.0, 8.0);\n' +
            ' col += bHalo(p,hIdx,y0,k,bStep); if (hIdx < 8.0) col += bHalo(p,hIdx+1.0,y0,k,bStep);\n' +
            ' gl_FragColor = vec4(col, a);\n}\n';
    }

    /* SPORT+ shift lights: the lit picture from u_lvl down, blinking at the shift point. The layer is wider than the
     * picture (I.tex) for its light: from the centre of the lit part's top, open to both sides, in the top lit segment's
     * colour (yellow / orange / red, each brightest toward the next lighter one), blinking and fading with it. */
    function fsInd(I) {
        const r = I.rect, t = I.tex, G = I.glow, segH = (I.bot - I.top) / I.segs;
        return HEAD + 'uniform sampler2D u_tex;\nuniform vec2 u_size;\nuniform float u_lvl;\nuniform float u_a;\nuniform float u_blink;\nuniform highp float u_time;\n' +
            glowRamp('rampY', G.yellow) + glowRamp('rampO', G.orange) + glowRamp('rampR', G.red) +
            'const float LEN = ' + f(G.len) + ', HGT = ' + f(G.hgt) + ';\n' +
            'vec4 ramp(float seg, float r){ return seg >= ' + f(G.redSeg - 0.5) + ' ? rampR(r) : (seg >= ' + f(G.orangeSeg - 0.5) + ' ? rampO(r) : rampY(r)); }\n' +
            'void main(){\n vec2 p = v_uv*u_size;\n' +
            ' vec2 tu = (p - vec2(' + f(t[0] - r[0]) + ',' + f(t[1] - r[1]) + ')) / vec2(' + f(t[2]) + ',' + f(t[3]) + ');\n' +
            ' vec4 c = (tu.x < 0.0 || tu.y < 0.0 || tu.x > 1.0 || tu.y > 1.0) ? vec4(0.0) : texture2D(u_tex, tu);\n' +
            ' float on = u_a * mix(1.0, 0.25 + 0.75*step(0.5, fract(u_time / 0.18)), u_blink);\n' +
            ' float lit = step(u_lvl, p.y);\n vec3 col = c.rgb * c.a * lit * on;\n' +
            ' float top = u_lvl + 0.5, seg = floor((' + f(I.bot - r[1]) + ' - top) / ' + f(segH) + ' + 0.5);\n' +
            ' if (seg >= 0.5 && on > 0.004) {\n' +
            '  vec2 d = p - vec2(' + f(G.c[0] - r[0]) + ' - ' + f(G.k) + '*(top - ' + f(G.c[1] - r[1]) + '), top);\n' +
            '  vec4 s = ramp(seg, length(vec2(d.x/LEN, d.y/HGT)));\n  vec3 g = s.rgb*s.a;\n' +
            '  float tt = 1.0 - abs(d.x) / (0.75*LEN);\n' +
            '  if (tt > 0.0 && abs(d.y) < 2.5) { vec4 q = ramp(seg, 0.7 - 0.7*tt); g += q.rgb*0.55*clamp(tt*4.0, 0.0, 1.0)*clamp(2.5-abs(d.y), 0.0, 1.0); }\n' +
            '  col += g * on;\n }\n' +
            ' gl_FragColor = vec4(col, c.a * lit * on);\n}\n';
    }

    function fsSub(g) {
        return HEAD + 'uniform sampler2D u_patch;\nuniform sampler2D u_mask;\nuniform vec2 u_size;\nuniform float u_ty;\nuniform float u_fy;\n' + OVER +
            'void main(){\n vec2 p = v_uv*u_size;\n vec4 m = texture2D(u_mask, v_uv);\n' +
            ' float y0 = ' + f(g.y0 - g.rect[1]) + ', y1 = ' + f(g.y1 - g.rect[1]) + ';\n' +
            ' float ny = mix(u_ty, u_fy, step(0.5, m.r));\n float below = clamp(p.y - ny + 0.5, 0.0, 1.0);\n' +
            ' float t = clamp((y0 - p.y) / max(y0 - max(ny, y1), 1.0), 0.0, 1.0);\n' +
            ' vec3 col = vec3(0.0); float a = 0.0;\n over(col, a, mix(' + v3(hex(g.grad[0][1])) + ', ' + v3(hex(g.grad[1][1])) + ', t), m.a * below);\n' +
            ' vec4 pc = texture2D(u_patch, v_uv);\n over(col, a, pc.rgb, pc.a);\n gl_FragColor = vec4(col, a);\n}\n';
    }

    // warning-light colour by distance from its brightest point (0) to its edge (1): c = [brightest .. deepest]
    const glowRamp = (n, c) => 'vec4 ' + n + '(float r){\n' +
        ' if (r < 0.1) return vec4(mix(' + v3(hex(c[0])) + ',' + v3(hex(c[1])) + ', r/0.1), mix(0.95, 0.75, r/0.1));\n' +
        ' if (r < 0.35) return vec4(mix(' + v3(hex(c[1])) + ',' + v3(hex(c[2])) + ', (r-0.1)/0.25), mix(0.75, 0.32, (r-0.1)/0.25));\n' +
        ' if (r < 0.7) return vec4(mix(' + v3(hex(c[2])) + ',' + v3(hex(c[3])) + ', (r-0.35)/0.35), mix(0.32, 0.08, (r-0.35)/0.35));\n' +
        ' return vec4(' + v3(hex(c[3])) + ', mix(0.08, 0.0, clamp((r-0.7)/0.3, 0.0, 1.0)));\n}\n';

    /* Temperature and fuel warning light: from the fill's end, cut on the gauge's slant between the bar and its frame
     * line, spreading left. Brightest at the cut (blue: toward cyan, red: toward orange). u_wb / u_wr / u_wf: cold,
     * hot and low-fuel levels (0..1); blue breathes slowly, red blinks fast. Drawn added (alpha 0) over what is below. */
    function fsSubGlow(g, K) {
        const r = g.rect;
        return HEAD + 'uniform vec2 u_size;\nuniform float u_ty;\nuniform float u_fy;\nuniform float u_wb;\nuniform float u_wr;\nuniform float u_wf;\nuniform highp float u_time;\n' +
            glowRamp('rampB', g.blue) + glowRamp('rampR', g.red) +
            'const float LEN = ' + f(g.len) + ', HGT = ' + f(g.hgt) + ';\n' +
            'float cutX(float x0, float y){ return x0 + ' + f(K) + '*(' + f(g.yb - r[1]) + ' - y) + ' + f(g.cut) + '; }\n' +
            'vec3 glow(vec2 p, float x0, float ny, bool red){\n float cx = cutX(x0, p.y), keep = clamp(cx - p.x + 0.5, 0.0, 1.0);\n' +
            ' if (keep <= 0.0) return vec3(0.0);\n vec2 d = p - vec2(cutX(x0, ny), ny);\n' +
            ' vec4 s = red ? rampR(length(vec2(d.x/LEN, d.y/HGT))) : rampB(length(vec2(d.x/LEN, d.y/HGT)));\n vec3 c = s.rgb*s.a;\n' +
            ' float t = (d.x + 0.75*LEN) / (0.75*LEN);\n' +
            ' if (t > 0.0 && abs(d.y) < 2.5) { float rr = 0.7 - 0.7*clamp(t, 0.0, 1.0); vec4 q = red ? rampR(rr) : rampB(rr); c += q.rgb*0.55*clamp(t*4.0, 0.0, 1.0)*clamp(2.5-abs(d.y), 0.0, 1.0); }\n' +
            ' return c*keep;\n}\n' +
            'void main(){\n vec2 p = v_uv*u_size;\n vec3 col = vec3(0.0);\n' +
            ' float bb = 0.8 + 0.2*sin(u_time*1.9635), br = 0.25 + 0.75*(0.5 + 0.5*sin(u_time*8.9760));\n' +
            ' if (u_wb > 0.004) col += glow(p, ' + f(g.x0[0] - r[0]) + ', u_ty, false) * u_wb * bb;\n' +
            ' if (u_wr > 0.004) col += glow(p, ' + f(g.x0[0] - r[0]) + ', u_ty, true) * u_wr * br;\n' +
            ' if (u_wf > 0.004) col += glow(p, ' + f(g.x0[1] - r[0]) + ', u_fy, true) * u_wf * br;\n' +
            ' gl_FragColor = vec4(col, 0.0);\n}\n';
    }

    /* One value -> the uniform the renderer animates. Sends at most every MIN_MS; each send moves from where it is now
     * to the new value over about the time since the last one. hold: a mode change animates it (keys()) meanwhile. */
    const MIN_MS = 20, MAX_MS = 260;
    class Mover {
        constructor(cr, ref, name, start, minMs) {
            this.cr = cr; this.ref = ref; this.name = name; this.minMs = minMs || MIN_MS;
            this.from = start; this.to = start; this.t0 = 0; this.dur = 1; this.anim = 0; this.last = 0; this.timer = null; this.want = start; this.hold = false;
            this.smooth = false; this.pts = null; this.endVel = 0; this.val = start; this.valAt = 0; this.slope = 0; this.iv = 0;
            cr.uniform(ref, name, [start]);
        }
        /* 0.4.1 follow (the plate, band and left needles): speed and rpm come only 7-10 times a second, and a straight move
         * of one interval stood still whenever the next value was a little late, with a kink at every value. Now each value
         * starts a curve (cubic Hermite) from where the needle is, at the speed it has, reaching the value a little after
         * the next one is due, at the speed the values are changing. The needle is about 0.1 s behind its value.
         * Sent as 5-7 straight keys: the renderer keeps replaced keys until 4,096 and then makes every animation again. */
        follow(v, now) {
            const gap = now - this.valAt;
            if (gap >= 15 && gap < 400) this.iv = this.iv ? this.iv * 0.8 + gap * 0.2 : gap;
            const sl = gap >= 15 && gap < 400 ? (v - this.val) / gap : 0, pr = this.slope;
            // speed of the values: the gentler mean of the last two changes, none where they turn round (noise, a peak)
            const ve = sl * pr > 0 ? 2 * sl * pr / (sl + pr) : 0;
            this.slope = sl; this.val = v; this.valAt = now;
            const D = gap >= 400 ? MAX_MS : Math.round(Math.max(60, Math.min(MAX_MS, (this.iv || 110) * 1.3)));
            const p = this.at(now), dv = v - p, lim = 3 * Math.abs(dv) / D;
            let u = this.velAt(now), e = ve;
            if (u * dv > 0 && Math.abs(u) > lim) u = u > 0 ? lim : -lim;   // no overshoot
            if (e * dv <= 0) e = 0; else if (Math.abs(e) > lim) e = e > 0 ? lim : -lim;
            const n = Math.max(3, Math.min(6, Math.round(D / 35))), pts = [];
            for (let i = 0; i <= n; i++) {
                const t = i / n, t2 = t * t, t3 = t2 * t;
                pts.push([Math.round(D * t), (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * D * u + (3 * t2 - 2 * t3) * v + (t3 - t2) * D * e]);
            }
            this.pts = pts; this.from = p; this.to = v; this.endVel = e; this.t0 = now; this.dur = D;
            return pts.map((k) => k[0] + ':' + k[1].toFixed(2)).join(' ');
        }
        velAt(now) {
            const t = now - this.t0, q = this.pts;
            if (!q || t < 0 || t >= this.dur) return 0;
            for (let i = 1; i < q.length; i++) if (t < q[i][0]) return (q[i][1] - q[i - 1][1]) / (q[i][0] - q[i - 1][0]);
            return 0;
        }
        at(now) {
            if (this.pts) {
                const t = now - this.t0, q = this.pts;
                if (t <= 0) return q[0][1];
                for (let i = 1; i < q.length; i++) if (t < q[i][0]) return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * (t - q[i - 1][0]) / (q[i][0] - q[i - 1][0]);
                return this.to;
            }
            const k = Math.min(1, Math.max(0, (now - this.t0) / this.dur)); return this.from + (this.to - this.from) * k;
        }
        set(v, now) {
            this.want = v;
            if (this.timer || this.hold) return;
            // An identical target need not restart an in-flight interpolation.
            // (a following needle still arriving with speed is sent again: it must come to rest there)
            if (Math.abs(v - this.to) < 0.05 && !(this.endVel && this.pts)) return;
            const wait = this.last + this.minMs - now;
            if (wait > 0) { this.timer = setTimeout(() => { this.timer = null; this.set(this.want, Date.now()); }, wait); return; }
            if (this.smooth) {
                const keys = this.follow(v, now); this.last = now;
                Mover.count[this.label || this.name] = (Mover.count[this.label || this.name] || 0) + 1;
                this.anim = this.cr.animate(this.ref, { property: 'uniform', name: this.name, anim: this.anim, keys: keys });
                return;
            }
            const from = this.at(now), dur = Math.max(this.minMs, Math.min(MAX_MS, now - this.last));
            this.from = from; this.to = v; this.t0 = now; this.dur = dur; this.last = now;
            Mover.count[this.label || this.name] = (Mover.count[this.label || this.name] || 0) + 1;
            this.anim = this.cr.animate(this.ref, { property: 'uniform', name: this.name, anim: this.anim,
                keys: '0:' + from.toFixed(2) + ' ' + dur + ':' + v.toFixed(2) });
        }
        // keys [[ms, v], ...] played now; the mover follows values again after release().
        // 0.3.7: played from here, a uniform sent every FRAME ms, not as a renderer animation: on the car a mode change
        // showed only its steps (the renderer's animations of it never seen), so it no longer depends on them.
        keys(k, interp, now) {
            this.hold = true; this.pts = null; this.endVel = 0; this.slope = 0; this.valAt = 0;
            if (this.anim) { this.cr.stop && this.cr.stop(this.ref, this.anim); this.anim = 0; }
            if (this.timer) { clearTimeout(this.timer); this.timer = null; }
            this.track = { k: k, ease: interp !== 'linear', t0: now };
            this.from = k[k.length - 1][1]; this.to = this.from; this.t0 = now; this.dur = 1;
            this.sent = k[0][1]; this.cr.uniform(this.ref, this.name, [k[0][1]]);
            Mover.tracks.add(this);
            if (!Mover.tick) Mover.tick = setInterval(Mover.frame, FRAME);
        }
        trackAt(t) {
            const k = this.track.k;
            if (t <= k[0][0]) return k[0][1];
            for (let i = 1; i < k.length; i++) {
                if (t <= k[i][0]) {
                    let x = (t - k[i - 1][0]) / Math.max(1, k[i][0] - k[i - 1][0]);
                    if (this.track.ease) x = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
                    return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * x;
                }
            }
            return k[k.length - 1][1];
        }
        release(now) { this.hold = false; this.last = 0; if (this.track) { this.track = null; Mover.tracks.delete(this); } this.set(this.want, now); }
    }
    const FRAME = 25;
    Mover.tracks = new Set(); Mover.tick = null; Mover.count = {};   // count: renderer animations started, by gauge (0.3.10 rate log)
    Mover.frame = function () {
        const now = Date.now();
        Mover.tracks.forEach((mv) => {
            const t = now - mv.track.t0, end = mv.track.k[mv.track.k.length - 1][0];
            const v = mv.trackAt(t); if (mv.sent === undefined || Math.abs(v - mv.sent) > 1e-4) { mv.sent = v; mv.cr.uniform(mv.ref, mv.name, [v]); }
            if (t >= end) { mv.track = null; Mover.tracks.delete(mv); }
        });
        if (!Mover.tracks.size) { clearInterval(Mover.tick); Mover.tick = null; }
    };

    /* cr: a ClusterRender (or the PC stand-in). L: layout.json. load(name) -> { format, w, h, data }: a shared asset by its
     * name in L.assets, or a mode's sheet as 'mode/<mode>/sheet'. text: { Font, Text, bytes } or null. */
    function build(cr, L, load, text, log, opts) {
        log = log || function () {};
        // opts.canAnimate(): false while the cluster does not show us (BMW's drive mode list over the panel, a lock);
        // a mode change waits for it, so its animation is seen (0.3.4)
        const canAnimate = (opts && opts.canAnimate) || function () { return true; };
        const T = 'panel', K = L.K;
        const curves = cr.curves !== false;
        const EASE = 'ease_in_out';
        const asset = (name) => {
            const a = load(name);
            const ref = cr.asset({ target: T, format: a.format, w: a.w, h: a.h, sampling: 'bilinear' });
            if (!ref) { log('asset refused here: ' + name); return 0; }
            cr.pixels(ref, null, a.data);
            return ref;
        };
        const shared = {};
        Object.keys(L.assets).forEach((n) => { shared[n] = asset(n); });
        const MA = L.modeAtlas;
        const modeSet = (m) => ({ m: m, sheet: asset('mode/' + m + '/sheet') });
        const dropSet = (s) => { if (s.sheet) cr.drop(s.sheet); };

        const refs = [];
        let visible = true;
        const inactive = new Set();
        // Fade-in sheets and SPORT+ lights need no draw calls while idle/inactive.
        // Preserve independent layer state when the entire cluster is switched off/on.
        const layerActive = (r, on) => {
            if (!r || inactive.has(r) === !on) return;
            if (on) inactive.delete(r); else inactive.add(r);
            if (visible) cr.set(r, { visible: on });
        };
        const effect = (o, binds) => {
            const ref = cr.effect(Object.assign({ target: T, klass: 'content', contend: true, visible: visible }, o));
            if (!ref) { log('layer refused here: ' + JSON.stringify({ x: o.x, y: o.y, z: o.z })); return 0; }
            refs.push(ref);
            Object.keys(binds || {}).forEach((s) => cr.bind(ref, s, binds[s]));
            return ref;
        };
        const rel = (n, r) => [n[0] - r[0], n[1] - r[1], n[2], n[3]];

        let mode = 'comfort';
        let cur = modeSet(mode);
        const W = L.window;
        const win = effect({ klass: 'ambient', z: 0, x: W.x, y: W.y, w: W.w, h: W.h, fs: fsWindow(W, K) });
        cr.uniform(win, 'u_size', [W.w, W.h]);
        const base = effect({ z: 10, fs: FS_SHEET }, { u_tex: shared.base });
        cr.uniform(base, 'u_alpha', [1]);

        // panel faces: SPORT+ red and the aurora (its own clock at PN.fps: slow, so the panel need not redraw every frame)
        const PN = L.layers.panel, pnr = PN.rect, AP = L.assets.panel;
        const panel = effect({ z: 11, x: pnr[0], y: pnr[1], w: pnr[2], h: pnr[3], fs: fsPanel(PN, [AP.w, AP.h]), time_fps: PN.fps },
            { u_base: shared.base, u_pan: shared.panel });
        cr.uniform(panel, 'u_size', [pnr[2], pnr[3]]);
        cr.uniform(panel, 'u_k', [PN.strength]);
        const auroraOf = (m) => L.aurora[L.modes[m].pal];
        const aurSet = (pre, c) => { c.forEach((v, i) => cr.uniform(panel, pre + i, v)); };
        aurSet('u_a', auroraOf(mode)); aurSet('u_b', auroraOf(mode));
        const panMx = new Mover(cr, panel, 'u_mx', 0), panRed = new Mover(cr, panel, 'u_red', L.modes[mode].redPanel ? 1 : 0);

        const LF = L.layers.left, lfr = LF ? LF.rect : null;
        const leftLo = LF ? effect({ z: 12, x: lfr[0], y: lfr[1], w: lfr[2], h: lfr[3], fs: fsLeft(K, MA) }, { u_tex: cur.sheet }) : 0;
        const leftHi = LF ? effect({ z: 13, x: lfr[0], y: lfr[1], w: lfr[2], h: lfr[3], fs: fsLeft(K, MA) }, { u_tex: cur.sheet }) : 0;
        if (LF) [leftLo, leftHi].forEach((r) => { cr.uniform(r, 'u_size', [lfr[2], lfr[3]]); cr.uniform(r, 'u_org', [lfr[0], lfr[1]]); cr.uniform(r, 'u_rest', rel(LF.rest, lfr)); cr.uniform(r, 'u_clip', LF.clip); });
        const loLx = leftLo ? new Mover(cr, leftLo, 'u_shift', 0) : null, loLa = leftLo ? new Mover(cr, leftLo, 'u_alpha', 1) : null;
        const hiLx = leftHi ? new Mover(cr, leftHi, 'u_shift', 0) : null, hiLa = leftHi ? new Mover(cr, leftHi, 'u_alpha', 0) : null;
        layerActive(leftHi, false);
        // 0.3.10: the left area's gauges (layout.json leftGauges): torque / power, economy, bonus range
        const LG = L.leftGauges || {}, AUX = { cons: null, recup: 0, cut: 0, avg: null, bonus: null, tq: 0, ps: 0 };
        const barOf = (m, i) => { const b = LG[m] && LG[m][i]; return b && b.s ? b : null; };
        const zeroY = (m, i) => { const b = barOf(m, i); return b ? b.y[0] : 0; };
        // 0.4.1 ECO PRO bonus range: the bar starts at 0-1 km and takes the next range (stages) when the value passes it
        let stage = 0;
        const maxOf = (b) => (b.stages ? b.stages[stage] : b.max);
        const stageFor = (b, v) => { const n = b.stages.findIndex((x) => v <= x + 1e-6); return n < 0 ? b.stages.length - 1 : n; };
        const valY = (m, i) => { const b = barOf(m, i); return b ? b.y[0] + (b.y[1] - b.y[0]) * Math.max(0, Math.min(1, (b.sig === 'cons' && AUX.cut ? b.max : (AUX[b.sig] || 0)) / maxOf(b))) : 0; };
        const FILL = { cyan: 1, cyanGrad: 2 };
        const geo = (r, m) => { if (!r) return; let pic = null; [0, 1].forEach((i) => { const b = barOf(m, i); cr.uniform(r, 'u_b' + i, b ? [b.s[0], b.s[1], b.y[0], b.y[1]] : [0, 0, 0, 0]); cr.uniform(r, 'u_m' + i, b && b.n ? b.n : [0, 0]);
            cr.uniform(r, 'u_c' + i, [b && FILL[b.fill] || 0]); if (b && b.pic) pic = b.pic; });
            cr.uniform(r, 'u_pic', pic || [-1, -1, -1, -1]); cr.uniform(r, 'u_pc', [AUX.recup > 0 ? 1 : 0]); };
        geo(leftLo, mode); geo(leftHi, mode);
        const loN = leftLo ? [0, 1].map((i) => { const mv = new Mover(cr, leftLo, 'u_n' + i, zeroY(mode, i), 50); mv.label = 'left'; mv.smooth = true; return mv; }) : [];
        const hiN = leftHi ? [0, 1].map((i) => new Mover(cr, leftHi, 'u_n' + i, zeroY(mode, i), 50)) : [];
        // k: the value that came (0.4.1): only its own needle takes it, a repeat for another would look like a stop
        const ofKey = (m, i, k) => { const b = barOf(m, i); return !k || !b || b.sig === k || (b.sig === 'cons' && k === 'cut'); };
        let pushLeft = (k) => { const now = Date.now(); loN.forEach((mv, i) => { if (ofKey(mode, i, k)) mv.set(valY(mode, i), now); }); };
        let textAnim = 0;

        // band
        const B = L.layers.band, br = B.rect, be = glowRect(br);
        const band = effect({ z: 20, x: be[0], y: be[1], w: be[2], h: be[3], fs: fsBand(B, K, MA), blend: 'premultiplied' },
            { u_band: cur.sheet, u_mask: shared.band_mask, u_needle: shared.needles });
        cr.uniform(band, 'u_size', [br[2], br[3]]);
        cr.uniform(band, 'u_rest', rel(B.rest, br));
        cr.uniform(band, 'u_nrest', rel(B.needleRest, br));
        const palette = (pal) => {
            const P = L.palettes[pal];
            cr.uniform(band, 'u_g', gradVec(P.grad), { type: 'vec4' });
            cr.uniform(band, 'u_glow', hex(P.glow));
            cr.uniform(band, 'u_cell', P.needleCell);
        };
        palette(L.modes[mode].pal);
        const by0 = B.y0 - br[1];
        const bandNy = new Mover(cr, band, 'u_ny', by0); bandNy.label = 'band'; bandNy.smooth = true;
        const bandShift = new Mover(cr, band, 'u_shift', 0);
        const bandLx = new Mover(cr, band, 'u_lx', 0), bandLa = new Mover(cr, band, 'u_la', 1);

        // plate
        const P = L.layers.plate, pr = P.rect, pe = glowRect(pr);
        const plate = effect({ z: 30, x: pe[0], y: pe[1], w: pe[2], h: pe[3], fs: fsPlate(P, K, MA), blend: 'premultiplied' },
            { u_patch: cur.sheet, u_mask: shared.plate_mask, u_needle: shared.needles, u_labels: shared.plate_labels });
        cr.uniform(plate, 'u_size', [pr[2], pr[3]]);
        cr.uniform(plate, 'u_cell', P.needleCell);
        cr.uniform(plate, 'u_nrest', rel(P.needleRest, pr));
        cr.uniform(plate, 'u_lrect', rel(P.labels, pr));
        cr.uniform(plate, 'u_g', gradVec(P.grad), { type: 'vec4' });
        const lset = (m) => { cr.uniform(plate, 'u_lset', [P.labelSets.indexOf(L.modes[m].plate)]); };
        lset(mode);
        const py0 = P.y0 - pr[1];
        const plateNy = new Mover(cr, plate, 'u_ny', py0); plateNy.label = 'plate'; plateNy.smooth = true;
        const plateLx = new Mover(cr, plate, 'u_lx', 0), plateLa = new Mover(cr, plate, 'u_la', 1);

        // SPORT+ shift lights
        const I = L.layers.ind, ir = I.rect;
        const ind = effect({ z: 35, x: ir[0], y: ir[1], w: ir[2], h: ir[3], fs: fsInd(I), blend: 'premultiplied', time: true }, { u_tex: shared.ind });
        cr.uniform(ind, 'u_size', [ir[2], ir[3]]);
        const indA = new Mover(cr, ind, 'u_a', L.modes[mode].ind ? 1 : 0);
        let indSeg = -1, indBlink = -1;
        cr.uniform(ind, 'u_lvl', [ir[3] + 1]); cr.uniform(ind, 'u_blink', [0]);
        layerActive(ind, !!L.modes[mode].ind);

        // temperature and fuel
        const S = L.layers.sub, sr = S.rect;
        const sub = effect({ z: 40, x: sr[0], y: sr[1], w: sr[2], h: sr[3], fs: fsSub(S), blend: 'premultiplied' }, { u_patch: shared.sub_patch, u_mask: shared.sub_mask });
        cr.uniform(sub, 'u_size', [sr[2], sr[3]]);
        const sy0 = S.y0 - sr[1], span = S.y0 - S.y1;
        // Slow-changing secondary readouts: <=5 target updates/s, independent of primary gauges.
        const temp = new Mover(cr, sub, 'u_ty', sy0, 200), fuel = new Mover(cr, sub, 'u_fy', sy0, 200);

        // their warning light (0.3.9): its own layer, shown only while a warning is lit (its time keeps it redrawing)
        const SG = L.layers.sub_glow, gr = SG && SG.rect, gdy = SG ? sr[1] - gr[1] : 0;
        const glow = SG ? effect({ z: 41, x: gr[0], y: gr[1], w: gr[2], h: gr[3], fs: fsSubGlow(SG, K), blend: 'premultiplied', time: true }, {}) : 0;
        const gm = glow ? { ty: new Mover(cr, glow, 'u_ty', sy0 + gdy, 200), fy: new Mover(cr, glow, 'u_fy', sy0 + gdy, 200),
            wb: new Mover(cr, glow, 'u_wb', 0, 200), wr: new Mover(cr, glow, 'u_wr', 0, 200), wf: new Mover(cr, glow, 'u_wf', 0, 200) } : null;
        if (glow) { cr.uniform(glow, 'u_size', [gr[2], gr[3]]); layerActive(glow, false); }
        const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
        const warn = { wb: 0, wr: 0, wf: 0 };
        let glowOff = null;
        const setWarn = (k, v) => {
            if (!gm) return;
            warn[k] = v; gm[k].set(v, Date.now());
            const any = warn.wb > 0.004 || warn.wr > 0.004 || warn.wf > 0.004;
            if (any) { if (glowOff) { clearTimeout(glowOff); glowOff = null; } layerActive(glow, true); }
            else if (!glowOff) glowOff = setTimeout(() => { glowOff = null; if (!(warn.wb > 0.004 || warn.wr > 0.004 || warn.wf > 0.004)) layerActive(glow, false); }, 1500);
        };

        // readouts
        const texts = {};
        // 0.4.0: one font for every text, a distance field (sdf) drawn at each text's own size: one asset (was four)
        const fonts = {};
        const fontOf = (name) => {
            if (fonts[name]) return fonts[name];
            const fd = L.fonts[name];
            const glyphs = fd.glyphs.map((g) => ({ code: g.code, w: g.w, h: g.h, left: g.left, top: g.top, advance: g.advance, pixels: text.bytes(g.px) }));
            const kern = new Map(); fd.kerning.forEach((p) => kern.set(p[0] + ',' + p[1], p[2]));
            const font = text.Font.fromGlyphs(fd.line, glyphs, kern, fd.sdf || 0);
            return (fonts[name] = { fd: fd, font: font, ref: font.asset(cr, T) });
        };
        // a line of design size `size` with its baseline at `base`: the layer's top and height (the font scales to the height)
        const lineBox = (fd, size, base) => { const h = Math.round(fd.line * size / fd.size); return { y: Math.round((base - fd.ascent * h / fd.line) * 10) / 10, h: h }; };
        if (text) {
            Object.keys(L.text).forEach((k) => {
                const t = L.text[k], F = fontOf(t.font), lb = lineBox(F.fd, t.size, t.base);
                const c = hex(t.color);
                texts[k] = new text.Text(cr, F.font, F.ref, { target: T, klass: 'content', z: 50, x: t.rect[0], y: lb.y, w: t.rect[2], h: lb.h,
                    align: t.align, color: [c[0], c[1], c[2], 1], maxGlyphs: 16 });
                texts[k].rgb = c;
                if (texts[k].ref) refs.push(texts[k].ref);
            });
        }
        const shown = {};
        const say = (k, s) => { if (texts[k] && shown[k] !== s) { shown[k] = s; texts[k].set(s); } };

        // 0.3.10 left area readouts (layout.json leftText): COMFORT live km/L (moves with its needle) and the fixed trip
        // average Ø .. km/L, ECO PRO bonus range + km (moves with its needle). The one font, scaled per text.
        const LT = L.leftText || {}, ltx = {};
        if (text && L.fonts.main) {
            const F = fontOf('main'), fd = F.fd, font = F.font, fref = F.ref;
            const LC = [230 / 255, 230 / 255, 230 / 255];
            Object.keys(LT).forEach((m) => {
                if (m[0] === '_' || !L.modes[m]) return;
                ltx[m] = LT[m].map((c) => {
                    const lb = lineBox(fd, c.size, c.base), sc = lb.h / fd.line, h = lb.h, y = lb.y, w = 220;
                    let x = c.x - w;
                    if (c.align !== 'right') { const g = fd.glyphs.find((q) => q.code === (c.str || '0').codePointAt(0)); x = c.glyph - (g ? g.left : 0) * sc; }
                    const t = new text.Text(cr, font, fref, { target: T, klass: 'content', z: 51, x: x, y: y, w: w, h: h, align: c.align === 'right' ? 'right' : 'left',
                        color: [LC[0], LC[1], LC[2], 1], maxGlyphs: 8 });
                    if (t.ref) refs.push(t.ref);
                    const it = { c: c, t: t, x0: x, y0: y, dy: 0, to: 0, str: null, anim: 0, timer: null, m: m };
                    if (t.ref) layerActive(t.ref, false);
                    return it;
                });
            });
        }
        const ltOn = new Set();   // the readouts' mode shown now
        const ltStr = (it) => {
            if (it.c.q !== undefined) { const b = barOf(it.m, 0); return String(+(maxOf(b) * it.c.q / 4).toFixed(2)); }   // the bonus bar's numbers
            const k = it.c.with || it.c.key, v = AUX[k];
            if (it.c.str) return it.c.with && (v === null || v === undefined) ? '' : it.c.str;
            if (k === 'cons') return (AUX.cut || AUX.recup > 0 || v === null || v === undefined) ? '\u2014' : (Math.round(v * 10) / 10).toFixed(1);
            if (k === 'avg') return v === null || v === undefined ? '\u2014' : (Math.round(v * 10) / 10).toFixed(1);
            return v === null || v === undefined ? '' : (Math.round(v * 10) / 10).toFixed(1);   // bonus: nothing without a signal
        };
        const ltMove = (it, dy) => { if (it.t.ref) cr.set(it.t.ref, { x: Math.round((it.x0 - K * dy) * 10) / 10, y: Math.round((it.y0 + dy) * 10) / 10 }); };
        // follows its needle: a few steps over ~240 ms (the needle is a renderer animation of about that length)
        const ltFollow = (it, to, now) => {
            it.to = to;
            if (it.timer || Math.abs(to - it.dy) < 0.3) return;
            const from = it.dy, t0 = now;
            const step = () => {
                const k = Math.min(1, (Date.now() - t0) / 240);
                it.dy = from + (it.to - from) * k; ltMove(it, it.dy);
                if (k < 1) it.timer = setTimeout(step, 40);
                else { it.timer = null; if (Math.abs(it.to - it.dy) >= 0.3) ltFollow(it, it.to, Date.now()); }
            };
            step();
        };
        const ltJump = (it, dy) => { if (it.timer) { clearTimeout(it.timer); it.timer = null; } it.dy = dy; it.to = dy; ltMove(it, dy); };
        const ltUpdate = (m, move) => {
            (ltx[m] || []).forEach((it) => {
                const str = ltStr(it);
                if (str !== it.str) { it.str = str; if (str) it.t.set(str); }
                if (it.t.ref) layerActive(it.t.ref, ltOn.has(m) && !!str);
                if (move && it.c.bar !== undefined) ltFollow(it, valY(m, it.c.bar) - zeroY(m, it.c.bar), Date.now());
            });
        };
        const ltFade = (m, keys) => (ltx[m] || []).forEach((it) => {
            if (!it.t.ref) return; const c = '0.902,0.902,0.902';
            it.anim = cr.animate(it.t.ref, { property: 'uniform', name: 'u_color', anim: it.anim, keys: keys.map((k) => k[0] + ':' + c + ',' + k[1]).join(' ') });
        });
        const ltShow = (m) => { ltOn.clear(); ltOn.add(m); Object.keys(ltx).forEach((k) => ltUpdate(k, false)); };
        ltShow(mode);
        { const needles = pushLeft; pushLeft = (k) => { if (bonusStage()) { ltUpdate(mode, false); return; } needles(k); if (!busy) ltUpdate(mode, true); }; }

        /* The bonus bar's next range (0.4.1): the bar runs down to 0 while the old numbers fade, the new ones come and it fills
         * again. Only upwards; back to 0-1 km when the car's bonus starts again at 0. Unseen (another mode, a mode change): at once. */
        let stageTimers = [];
        const stageStop = () => { stageTimers.forEach(clearTimeout); stageTimers = []; };
        const bonusStage = () => {
            const b = barOf('eco', 0); if (!b || !b.stages || AUX.bonus === null) return false;
            const to = AUX.bonus <= 0 ? 0 : Math.max(stage, stageFor(b, AUX.bonus));
            if (to === stage || stageTimers.length) return stageTimers.length > 0;
            if (mode !== 'eco' || busy) { stage = to; ltUpdate('eco', false); return false; }
            const mv = loN[0], now = Date.now(), nums = (ltx.eco || []).filter((it) => it.c.q !== undefined);
            const fade = (keys) => nums.forEach((it) => { if (it.t.ref) it.anim = cr.animate(it.t.ref, { property: 'uniform', name: 'u_color', anim: it.anim, keys: keys.map((k) => k[0] + ':0.902,0.902,0.902,' + k[1]).join(' ') }); });
            const follow = (to2) => (ltx.eco || []).forEach((it) => { if (it.c.bar === 0) ltFollow(it, to2, Date.now()); });
            log('bonus range 0-' + b.stages[stage] + ' -> 0-' + b.stages[to] + ' km');
            if (mv) mv.keys([[0, mv.at(now)], [450, zeroY('eco', 0)]], EASE, now);
            fade([[0, 1], [350, 0]]); follow(0);
            stageTimers = [setTimeout(() => {
                stage = AUX.bonus === null ? to : AUX.bonus <= 0 ? 0 : Math.max(to, stageFor(b, AUX.bonus)); ltUpdate('eco', false); fade([[0, 0], [350, 1]]);
                const y = valY('eco', 0); if (mv) mv.keys([[0, zeroY('eco', 0)], [500, y]], EASE, Date.now());
                follow(y - zeroY('eco', 0));
            }, 500), setTimeout(() => { stageTimers = []; if (mv && mv.hold) { mv.want = valY('eco', 0); mv.release(Date.now()); } pushLeft(); }, 1100)];
            return true;
        };

        // values
        const V = { spd: 0, rpm: 0, eco: 0 };
        let busy = false;
        const plateY = (m) => py0 - Math.max(0, Math.min(8, IDX[L.modes[m].plate](V[L.modes[m].plate]))) * P.step;
        const bandY = (m) => by0 - Math.max(0, Math.min(8, IDX[L.modes[m].band](V[L.modes[m].band]))) * B.step;
        const push = (k) => {   // k: the value that came (spd, rpm, eco); none: all
            const now = Date.now();
            if (!k || L.modes[mode].plate === k) plateNy.set(plateY(mode), now);
            if (!k || L.modes[mode].band === k) bandNy.set(bandY(mode), now);
            if (L.modes[mode].ind) {
                const fr = Math.max(0, Math.min(1, (V.rpm - I.rpm0) / (I.rpm1 - I.rpm0))), seg = Math.floor(fr * I.segs + 1e-6), blink = fr >= 1 ? 1 : 0;
                if (seg !== indSeg) { indSeg = seg; cr.uniform(ind, 'u_lvl', [(I.bot - seg / I.segs * (I.bot - I.top)) - ir[1] - (seg ? 0.5 : -999)]); }
                if (blink !== indBlink) { indBlink = blink; cr.uniform(ind, 'u_blink', [blink]); }
            }
        };

        /* A mode change (design: template.html, 600 ms): fills and needles go to 0 and come back, the band slides under the
         * plate and comes back in the new colour, label sets that change slide out and in, the mode's picture fades over,
         * the mode name fades out and in. The new mode's pictures are sent first (PRE_MS), the old ones dropped after. */
        const PRE_MS = 300, DUR = 1000, MID = 500;
        let queued = null;
        // without animation: the old mode's pictures dropped first, then the new ones sent (band and plate blank meanwhile)
        function swap(to, tried) {
            mode = to;
            const Mt = L.modes[to];
            layerActive(leftHi, false);
            log('mode ' + to + ' without animation (pixel memory)');
            ltOn.clear(); Object.keys(ltx).forEach((k) => ltUpdate(k, false));
            dropSet(tried);
            // while the new sheet uploads, band / plate / left parts show nothing (a 4x4 stand-in)
            const tiny = (rgba) => { const r = cr.asset({ target: T, format: 'rgba8', w: 4, h: 4, sampling: 'nearest' }); const px = new Uint8Array(64);
                for (let i = 0; i < 16; i++) px.set(rgba, i * 4); cr.pixels(r, null, typeof Buffer !== 'undefined' ? Buffer.from(px) : px); return r; };
            const clear = tiny([0, 0, 0, 0]);
            cr.bind(band, 'u_band', clear); cr.bind(plate, 'u_patch', clear);
            if (LF) [leftLo, leftHi].forEach((r) => cr.bind(r, 'u_tex', clear));
            dropSet(cur);
            aurSet('u_a', auroraOf(to)); aurSet('u_b', auroraOf(to));
            panMx.keys([[0, 0]], 'linear', Date.now()); panRed.keys([[0, Mt.redPanel ? 1 : 0]], 'linear', Date.now());
            setTimeout(() => {
                cur = modeSet(to);
                if (LF) {
                    [leftLo, leftHi].forEach((r) => { cr.bind(r, 'u_tex', cur.sheet); geo(r, to); });
                    loN.concat(hiN).forEach((mv, j) => { mv.keys([[0, zeroY(to, j % 2)]], 'linear', Date.now()); mv.want = valY(to, j % 2); });
                    loLx.keys([[0, 0]], 'linear', Date.now()); loLa.keys([[0, 1]], 'linear', Date.now());
                    hiLx.keys([[0, 0]], 'linear', Date.now()); hiLa.keys([[0, 0]], 'linear', Date.now());
                }
                cr.bind(band, 'u_band', cur.sheet); palette(Mt.pal);
                cr.bind(plate, 'u_patch', cur.sheet); lset(to);
                say('mode', Mt.name);
                ltShow(to); (ltx[to] || []).forEach((it) => ltJump(it, 0)); ltFade(to, [[0, 1]]);
                indA.want = Mt.ind ? 1 : 0; indSeg = -1; indBlink = -1;
                [plateNy, bandNy, bandShift, plateLx, plateLa, bandLx, bandLa, indA, loLx, loLa, hiLx, hiLa].concat(loN, hiN).forEach((mv) => { if (mv && mv.hold) mv.release(Date.now()); });
                indA.set(indA.want, Date.now());
                push(); layerActive(ind, !!Mt.ind);
                setTimeout(() => {   // the stand-ins go once the new pictures are bound; only then the next change
                    cr.drop(clear);
                    busy = false; pushLeft();
                    if (queued) { const q = queued; queued = null; change(q); }
                }, 300);
            }, 100);
        }
        function change(to) {
            if (busy) { queued = to; return; }
            if (to === mode || !L.modes[to]) return;
            busy = true; stageStop(); ltFade('eco', [[0, 1]]);
            const from = mode, next = modeSet(to);
            log('mode ' + from + ' -> ' + to);
            const t0 = Date.now();
            // 0.3.5: a 1x1 layer that samples the new pictures and draws nothing: the service shows it only once they are
            // written to the display. Binding them before that hid the band and plate until the upload ended, so the
            // change was over before anything was seen (only the colours changed).
            let ready = false, readyAt = 0;
            const probe = cr.effect({ target: T, klass: 'ambient', z: -1000, x: 0, y: 0, w: 1, h: 1, fs: FS_PROBE, contend: true, visible: visible });
            const onLayer = (ref, st) => { if (ref === probe && st === 'shown' && !ready) { ready = true; readyAt = Date.now(); log('mode pictures on the display after ' + (readyAt - t0) + ' ms'); } };
            // 0.3.6: a picture the service refuses (its 16 MB of pixel memory is shared by every app: seen on the car with
            // a HUD app running) means no two modes at once: then the old mode's pictures go first, no animation
            let failed = false;
            const mine = [next.sheet];
            const onRefused = (op, ref, why) => { if (op === 'asset' && mine.indexOf(ref) >= 0) { failed = true; log('mode picture refused: ' + why); } };
            cr.on('refused', onRefused);
            if (mine.some((r) => !r)) failed = true;
            if (probe && !failed) { cr.bind(probe, 'u_a', next.sheet); cr.uniform(probe, 'u_k', [0]); cr.on('layer', onLayer); }
            else ready = true;
            const go = (fn) => {   // the pictures on the display (+150 ms), the panel ours (at least PRE_MS, at most 8 s)
                const wait = () => {
                    const t = Date.now() - t0, ok = (!visible && t >= PRE_MS) || (ready && Date.now() - readyAt >= 150 && t >= PRE_MS && canAnimate());
                    if (failed && t >= 200) {
                        if (cr.removeListener) { cr.removeListener('refused', onRefused); cr.removeListener('layer', onLayer); }
                        if (probe) cr.drop(probe);
                        swap(to, next);
                        return;
                    }
                    if (ok || t > 8000) {
                        if (cr.removeListener) cr.removeListener('refused', onRefused);
                        if (!ok) log('mode change went ahead after ' + t + ' ms (pictures ' + (ready ? 'ready' : 'NOT ready') + ', panel ' + (canAnimate() ? 'ours' : 'not ours') + ')');
                        if (probe) { if (cr.removeListener) cr.removeListener('layer', onLayer); cr.drop(probe); }
                        fn();
                    } else setTimeout(wait, 50);
                };
                setTimeout(wait, 50);
            };
            go(() => {
                const now = Date.now(), Mf = L.modes[from], Mt = L.modes[to];
                log('mode animation start after ' + (now - t0) + ' ms');
                // fills and needles to 0 and back (the value then is where the new role's needle goes)
                plateNy.keys([[0, plateNy.at(now)], [450, py0], [550, py0], [DUR, plateY(to)]], EASE, now);
                bandNy.keys([[0, bandNy.at(now)], [450, by0], [550, by0], [DUR, bandY(to)]], EASE, now);
                bandShift.keys([[0, 0], [MID, B.shift], [DUR, 0]], EASE, now);
                if (loLa) { loLa.keys([[0, 1], [450, 0]], EASE, now); loLx.keys([[0, 0], [450, 80]], EASE, now); }
                loN.forEach((mv, i) => mv.keys([[0, mv.at(now)], [450, zeroY(from, i)]], EASE, now));
                ltFade(from, [[0, 1], [350, 0]]);
                if (Mf.plate !== Mt.plate) { plateLa.keys([[0, 1], [450, 0], [550, 0], [DUR, 1]], EASE, now); plateLx.keys([[0, 0], [450, P.slide], [550, P.slide], [DUR, 0]], EASE, now); }
                if (Mf.band !== Mt.band) { bandLa.keys([[0, 1], [450, 0], [550, 0], [DUR, 1]], EASE, now); bandLx.keys([[0, 0], [450, B.slide], [550, B.slide], [DUR, 0]], EASE, now); }
                if (Mf.ind && !Mt.ind) { indA.want = 0; indA.keys([[0, 1], [200, 1], [MID, 0]], EASE, now); }
                if (texts.mode && texts.mode.ref) { const c = texts.mode.rgb.join(',');
                    textAnim = cr.animate(texts.mode.ref, { property: 'uniform', name: 'u_color', anim: textAnim, keys: '0:' + c + ',1 350:' + c + ',1 ' + MID + ':' + c + ',0 650:' + c + ',1' }); }
                setTimeout(() => {   // the middle: everything is at 0 and the band is under the plate
                    mode = to;
                    cr.bind(band, 'u_band', next.sheet); palette(Mt.pal);
                    cr.bind(plate, 'u_patch', next.sheet); lset(to);
                    if (leftHi) { cr.bind(leftHi, 'u_tex', next.sheet); geo(leftHi, to); hiN.forEach((mv, i) => mv.keys([[0, zeroY(to, i)]], 'linear', Date.now())); }
                    const tMid = Date.now();
                    // the panel: aurora colours from where they are now to the new mode's, SPORT+ red in or out
                    // (one change at a time: the last one ended at the old mode's colours)
                    aurSet('u_a', auroraOf(from)); aurSet('u_b', auroraOf(to));
                    panMx.keys([[0, 0], [PN.ms, 1]], EASE, tMid);
                    const r0 = panRed.at(tMid); panRed.keys([[0, r0], [PN.ms, Mt.redPanel ? 1 : 0]], EASE, tMid);
                    if (hiLa) { hiLa.keys([[0, 0], [50, 0], [480, 1]], EASE, tMid); hiLx.keys([[0, -80], [50, -80], [480, 0]], EASE, tMid); layerActive(leftHi, true); }
                    say('mode', Mt.name);
                    ltShow(to); (ltx[to] || []).forEach((it) => ltJump(it, 0)); ltFade(to, [[0, 0], [50, 0], [480, 1]]);
                    if (Mt.ind) { indSeg = -1; indBlink = -1; indA.want = 1; indA.keys([[0, 0], [130, 0], [430, 1]], EASE, Date.now()); push(); layerActive(ind, true); }
                }, MID);
                setTimeout(() => {   // done: the lower sheet takes the new picture, the old mode's pictures go
                    const t = Date.now();
                    if (leftLo) { cr.bind(leftLo, 'u_tex', next.sheet); geo(leftLo, to); loN.forEach((mv, i) => mv.keys([[0, zeroY(to, i)]], 'linear', Date.now())); }
                    setTimeout(() => {
                        const tEnd = Date.now();
                        aurSet('u_a', auroraOf(to)); panMx.keys([[0, 1]], 'linear', tEnd);
                        if (loLx) { loLx.keys([[0, 0]], 'linear', tEnd); loLa.keys([[0, 1]], 'linear', tEnd); }
                        if (hiLx) { hiLx.keys([[0, 0]], 'linear', tEnd); hiLa.keys([[0, 0]], 'linear', tEnd); }
                        layerActive(leftHi, false); layerActive(ind, !!Mt.ind);
                        dropSet(cur); cur = next;
                        loN.concat(hiN).forEach((mv, j) => { mv.want = valY(to, j % 2); });
                        [plateNy, bandNy, bandShift, plateLx, plateLa, bandLx, bandLa, indA, loLx, loLa, hiLx, hiLa].concat(loN, hiN).forEach((mv) => { if (mv && mv.hold) mv.release(tEnd); });
                        busy = false; push(); pushLeft();
                        if (queued) { const q = queued; queued = null; change(q); }
                    }, 150);
                    void t;
                }, DUR + 300);
            });
        }

        // BMW draws a black box over the plate (x 1406-1597, y 342-419) while a theme covers its gear letter in the bottom
        // strip; bimmer-lab found it goes once that letter is left uncovered (their issue #5, X3). A cut-out leaves it open.
        const GEAR_WIN = L.gearWindow || { x: 1380, y: 660, w: 80, h: 60 };
        const cut = (on) => { if (typeof cr.cutout === 'function') cr.cutout(T, on ? GEAR_WIN : null, 1); };
        cut(true);

        say('speed', '0'); say('gear', ''); say('mode', L.modes[mode].name);
        let lastSpeedText = 0, speedTimer = null, speedWant = '0';
        const clamp01 = (x) => Math.max(0, Math.min(1, x));
        return {
            speed(kmh) {
                V.spd = Math.max(0, kmh || 0); push('spd');
                speedWant = String(Math.round(V.spd));
                const now = Date.now();   // speed text target update at most every 33 ms (~30 Hz)
                if (now - lastSpeedText >= 33) { if (speedTimer) { clearTimeout(speedTimer); speedTimer = null; } lastSpeedText = now; say('speed', speedWant); }
                else if (!speedTimer) speedTimer = setTimeout(() => { speedTimer = null; lastSpeedText = Date.now(); say('speed', speedWant); }, 33 - (now - lastSpeedText));
            },
            rpm(r) { V.rpm = Math.max(0, r || 0); push('rpm'); },
            eco(e) { V.eco = Math.max(0, e || 0); push('eco'); },
            // left area values (0.3.10): tq kg.m, ps PS, cons (economy, 0-60), recup 0..1, bonus km
            // null: no value (the readout shows a dash, the needle 0); avg km/L is a readout only
            aux(k, v) { if (!(k in AUX)) return; const n = v === null || v === undefined || !isFinite(+v) ? null : Math.max(0, +v); if (AUX[k] === n) return; AUX[k] = n;
                if (k === 'recup') [leftLo, leftHi].forEach((r) => { if (r) cr.uniform(r, 'u_pc', [n > 0 ? 1 : 0]); });
                pushLeft(k); },
            // renderer animations started per gauge since the last call (cluster.js logs them every minute)
            rates() { const c = Mover.count; Mover.count = {}; return c; },   // eco(): the ECO PRO band, live km/L from cluster.js (0.3.12)
            temp(c) {   // 50..150 °C
                const known = c !== null && c !== undefined, y = sy0 - clamp01(((known ? c : 50) - 50) / 100) * span, now = Date.now();
                temp.set(y, now); if (gm) gm.ty.set(y + gdy, now);
                setWarn('wb', known ? 1 - ss(SG.temp[0], SG.temp[1], c) : 0); setWarn('wr', known ? ss(SG.temp[2], SG.temp[3], c) : 0);
            },
            fuel(frac) {
                const y = sy0 - clamp01(frac || 0) * span, now = Date.now();
                fuel.set(y, now); if (gm) gm.fy.set(y + gdy, now);
                setWarn('wf', (frac === null || frac === undefined) ? 0 : 1 - ss(SG.fuel[0], SG.fuel[1], frac));
            },
            gear(s) { say('gear', s || ''); },
            // 0.4.0 bottom left, on the drive mode's line: clock 'HH:MM' (cluster.js) and outside temperature °C (null: none)
            clock(s) { say('clock', s || ''); },
            outside(c) { if (c === null || c === undefined || !isFinite(c)) { say('outside', ''); return; } const r = Math.round(c); say('outside', (r === 0 ? 0 : r) + '\u00b0C'); },
            mode(m) { if (L.modes[m]) change(m); },
            current() { return busy ? 'changing' : mode; },
            // all of the cluster on or off; with none of our layers visible, cluster-render gives the panel back to the
            // stock cluster after its linger (3 s)
            show(on) { on = !!on; if (on === visible) return; visible = on; refs.forEach((r) => cr.set(r, { visible: on && !inactive.has(r) })); cut(on); },
            spdIdx: spdIdx
        };
    }

    return { build: build, spdIdx: spdIdx };
}));
