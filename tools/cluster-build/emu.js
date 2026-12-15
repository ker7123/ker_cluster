// A small WebGL stand-in for cluster-render (PROTOCOL.md subset) so the car app's own layer code (gauges.js) runs on a PC:
// assets (rgba8, r8), effect layers (the same GLSL ES 1.00 shaders), uniforms, binds, uniform animations, blend presets,
// fonts and text layers (laid out as the service does: whole pixels, kerning, alignment). Draw order: class, z, age.
'use strict';
(function () {
const CLASS = { ambient: 0, content: 1, overlay: 2, alert: 3 };
const VS = 'attribute vec2 a_pos;uniform vec4 u_emurect;varying vec2 v_uv;void main(){v_uv=a_pos;vec2 p=u_emurect.xy+a_pos*u_emurect.zw;gl_Position=vec4(p.x/960.0-1.0,1.0-p.y/360.0,0.0,1.0);}';
// u_sdf as the service's sdf_factor(): 0 for a coverage atlas, else 2 x range x size x scale / line (edge about a pixel wide)
const TEXT_FS = 'precision mediump float;uniform sampler2D u_atlas;uniform vec4 u_color;uniform float u_sdf;varying vec2 v_uv;void main(){float s=texture2D(u_atlas,v_uv).r;float c=u_sdf>0.0?clamp((s-0.5)*u_sdf+0.5,0.0,1.0):s;gl_FragColor=vec4(u_color.rgb*u_color.a*c,u_color.a*c);}';
const TEXT_VS = 'attribute vec2 a_pos;uniform vec4 u_emurect;uniform vec4 u_uv;varying vec2 v_uv;void main(){v_uv=u_uv.xy+a_pos*u_uv.zw;vec2 p=u_emurect.xy+a_pos*u_emurect.zw;gl_Position=vec4(p.x/960.0-1.0,1.0-p.y/360.0,0.0,1.0);}';

class Emu {
    constructor(canvas) {
        const gl = this.gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: false, antialias: false });
        this.items = new Map(); this.next = 1; this.handlers = {}; this.errors = [];
        this.texts = true; this.values = true; this.curves = true; this.renderState = true;
        const b = this.quad = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
        this.textProg = this._prog(TEXT_VS, TEXT_FS);
    }
    on(ev, fn) { this.handlers[ev] = fn; }
removeListener(ev, fn) { if (this.handlers[ev] === fn) delete this.handlers[ev]; }
    connect() { setTimeout(() => this.handlers.ready && this.handlers.ready(), 0); }
    _prog(vs, fs) {
        const gl = this.gl, mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(sh); this.errors.push(e); console.error(e, s); } return sh; };
        const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
        gl.bindAttribLocation(p, 0, 'a_pos'); gl.linkProgram(p);
        const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = { loc: gl.getUniformLocation(p, a.name), type: a.type }; }
        return { p: p, u: u };
    }
    _tex(w, h, format, data) {
        const gl = this.gl, t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        const f = format === 'r8' ? gl.LUMINANCE : gl.RGBA;
        if (typeof HTMLImageElement !== 'undefined' && data instanceof HTMLImageElement) gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, data);
        else gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, f, gl.UNSIGNED_BYTE, data);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return t;
    }
    asset(o) { if (o.format !== 'rgba8' && o.format !== 'r8') { this.errors.push('preview takes rgba8/r8 assets only'); return 0; }
        const r = this.next++; this.items.set(r, { kind: 'asset', o: o }); return r; }
    pixels(ref, rects, data) { const a = this.items.get(ref); a.tex = this._tex(a.o.w, a.o.h, a.o.format, data instanceof Uint8Array || (typeof HTMLImageElement !== 'undefined' && data instanceof HTMLImageElement) ? data : new Uint8Array(data)); return true; }
    updateTexture(ref, source) { const a = this.items.get(ref), gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); }
    effect(o) { const r = this.next++; this.items.set(r, { kind: 'effect', o: Object.assign({ klass: 'content', z: 0, x: 0, y: 0, w: 1920, h: 720, visible: true }, o),
        prog: this._prog(VS, o.fs), uni: {}, binds: {}, anims: new Map(), nextAnim: 1, order: r }); setTimeout(() => this.items.has(r) && this.handlers.layer && this.handlers.layer(r, 'shown'), 0); return r; }
    set(ref, o) { const l = this.items.get(ref); if (l) Object.assign(l.o, o); }
    uniform(ref, name, v) { const l = this.items.get(ref); if (l) l.uni[name] = v.slice(); }
    bind(ref, sampler, asset) { const l = this.items.get(ref); if (l) l.binds[sampler] = asset; }
    animate(ref, o) {
        const l = this.items.get(ref); if (!l) return 0;
        const anim = o.anim > 0 && l.anims.has(o.anim) ? o.anim : l.nextAnim++;
        const keys = o.keys.split(' ').map((k) => { const p = k.split(':'); return [+p[0], p[1].split(',').map(Number)]; });
        l.anims.set(anim, { name: o.name, keys: keys, t0: performance.now(), loop: !!o.loop });
        return anim;
    }
stop(ref, anim) {
        const l = this.items.get(ref);
        if (!l) return;
        if (anim) l.anims.delete(anim);
        else l.anims.clear();
    }
    // text (PROTOCOL.md "Text")
    font(o) { const r = this.next++; this.items.set(r, { kind: 'font', o: o, tex: this._tex(o.w, o.h, 'r8', o.pixels),
        glyphs: new Map(o.glyphs.split(' ').map((s) => { const p = s.split(':'), v = p[1].split(',').map(Number); return [+p[0], { x: v[0], y: v[1], w: v[2], h: v[3], left: v[4], top: v[5], advance: v[6] }]; })),
        kern: new Map((o.kerning || '').split(' ').filter(Boolean).map((s) => { const p = s.split(':'); return [p[0], +p[1]]; })) }); return r; }
    text(o) { const r = this.next++; this.items.set(r, { kind: 'text', o: Object.assign({ klass: 'content', z: 0, visible: true }, o), str: o.text || '', order: r, uni: {}, anims: new Map(), nextAnim: 1 }); return r; }
    drop(ref) { const l = this.items.get(ref); if (l && l.tex) this.gl.deleteTexture(l.tex); this.items.delete(ref); this.dropped = (this.dropped || 0) + 1; }
    setText(ref, s) { const l = this.items.get(ref); if (!l) return false; l.str = String(s); return true; }
    textStyle(ref, o) { const l = this.items.get(ref); if (!l) return false; Object.assign(l.o, o); return true; }
    _uval(l, name, now) {
        let v = l.uni[name];
        l.anims.forEach((a) => {
            if (a.name !== name) return;
            const k = a.keys, end = k[k.length - 1][0]; let t = now - a.t0; if (a.loop && end > 0) t %= end;
            if (t <= k[0][0]) { v = k[0][1]; return; }
            for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / Math.max(1e-6, k[i][0] - k[i - 1][0]); v = k[i - 1][1].map((x, j) => x + (k[i][1][j] - x) * u); return; }
            v = k[k.length - 1][1];
        });
        return v;
    }
    _blend(mode) {
        const gl = this.gl; gl.enable(gl.BLEND);
        if (mode === 'premultiplied') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        else if (mode === 'add') gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    draw(now, debugRects) {
        const gl = this.gl; now = now || performance.now();
        gl.viewport(0, 0, 1920, 720); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const layers = Array.from(this.items.values()).filter((l) => (l.kind === 'effect' || l.kind === 'text') && l.o.visible !== false && l.o.visible !== 0)
            .sort((a, b) => (CLASS[a.o.klass] - CLASS[b.o.klass]) || (a.o.z - b.o.z) || (a.order - b.order));
        layers.forEach((l) => {
            if (l.kind === 'text') return this._drawText(l);
            const P = l.prog; gl.useProgram(P.p); this._blend(l.o.blend);
            gl.uniform4f(P.u.u_emurect.loc, l.o.x, l.o.y, l.o.w, l.o.h);
            let unit = 0;
            Object.keys(P.u).forEach((name) => {
                const u = P.u[name]; if (name === 'u_emurect') return;
                if (u.type === gl.SAMPLER_2D) { const a = this.items.get(l.binds[name]); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, a && a.tex || null); gl.uniform1i(u.loc, unit++); return; }
                const v = name === 'u_time' ? [(now / 1000) % 3600] : this._uval(l, name, now); if (!v) return;
                if (u.type === gl.FLOAT) gl.uniform1f(u.loc, v[0]); else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v);
                else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v); else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, v);
            });
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
        gl.activeTexture(gl.TEXTURE0);
    }
    _drawText(l) {
        const gl = this.gl, F = this.items.get(l.o.font); if (!F || !l.str) return;
        const P = this.textProg; gl.useProgram(P.p); this._blend('premultiplied');
        const s = (l.o.size || l.o.h) / F.o.line, sp = l.o.spacing || 0;
        const codes = Array.from(l.str).map((c) => c.codePointAt(0)); let x = 0; const pens = [];
        codes.forEach((c, i) => { if (i) { const k = F.kern.get(codes[i - 1] + ',' + c); if (k) x += k * s; x += sp; } pens.push(x); const g = F.glyphs.get(c) || F.glyphs.get(32); if (g) x += g.advance * s; });
        const width = x, x0 = l.o.x + (l.o.align === 'center' ? Math.round((l.o.w - width) / 2) : l.o.align === 'right' ? Math.round(l.o.w - width) : 0);
        const c = this._uval(l, 'u_color', performance.now()) || l.o.color || [1, 1, 1, 1]; gl.uniform4f(P.u.u_color.loc, c[0], c[1], c[2], c[3]);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.tex); gl.uniform1i(P.u.u_atlas.loc, 0);
        gl.uniform1f(P.u.u_sdf.loc, F.o.sdf ? 2 * F.o.sdf * s : 0);
        codes.forEach((cp, i) => {
            const g = F.glyphs.get(cp); if (!g || !g.w) return;
            const gx = Math.round(x0 + pens[i] + g.left * s), gy = Math.round(l.o.y + g.top * s);
            gl.uniform4f(P.u.u_emurect.loc, gx, gy, g.w * s, g.h * s);
            gl.uniform4f(P.u.u_uv.loc, g.x / F.o.w, g.y / F.o.h, g.w / F.o.w, g.h / F.o.h);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
    }
}

// cluster_render_text.js stand-in: same Font.fromGlyphs / asset / Text.set interface
class Font {
    constructor(line, glyphs, kerning, sdf) {
        this.lineHeight = line; this.sdf = sdf || 0; this.kerning = kerning || new Map(); this.glyphs = new Map();
        let area = 0, widest = 0; glyphs.forEach((g) => { area += (g.w + 1) * (g.h + 1); widest = Math.max(widest, g.w + 2); });
        let w = 16; while (w < 2048 && (w * w < area || w < widest)) w *= 2;
        let x = 1, y = 1, shelf = 0; const at = [];
        glyphs.forEach((g) => { if (x + g.w + 1 > w) { x = 1; y += shelf + 1; shelf = 0; } at.push([x, y]); x += g.w + 1; shelf = Math.max(shelf, g.h); });
        this.w = w; this.h = y + shelf + 1; this.pixels = new Uint8Array(this.w * this.h);
        glyphs.forEach((g, i) => { for (let r = 0; r < g.h; r++) this.pixels.set(g.pixels.subarray(r * g.w, r * g.w + g.w), (at[i][1] + r) * w + at[i][0]);
            this.glyphs.set(g.code, { x: at[i][0], y: at[i][1], w: g.w, h: g.h, left: g.left, top: g.top, advance: g.advance }); });
    }
    static fromGlyphs(line, glyphs, kerning, sdf) { return new Font(line, glyphs, kerning, sdf); }
    asset(cr) {
        const codes = Array.from(this.glyphs.keys()).sort((a, b) => a - b);
        const glyphs = codes.map((c) => { const g = this.glyphs.get(c); return c + ':' + [g.x, g.y, g.w, g.h, g.left, g.top, g.advance].join(','); }).join(' ');
        const kern = []; this.kerning.forEach((a, k) => kern.push(k + ':' + a));
        return cr.font({ w: this.w, h: this.h, pixels: this.pixels, line: this.lineHeight, sdf: this.sdf, glyphs: glyphs, kerning: kern.join(' ') });
    }
}
class Text {
    constructor(cr, font, fref, o) { this.cr = cr; const lo = Object.assign({}, o); delete lo.maxGlyphs; this.ref = cr.text(Object.assign(lo, { font: fref })); }
    set(s) { return this.cr.setText(this.ref, s); }
    color(c) { this.cr.textStyle(this.ref, { color: c }); }
}
const bytes = (b64) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
window.KerEmu = { Emu: Emu, text: { Font: Font, Text: Text, bytes: bytes } };
})();
