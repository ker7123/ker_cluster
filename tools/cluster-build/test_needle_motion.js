'use strict';
// 0.4.1: how the plate needle moves, as the renderer plays it (60 frames/s), for a speed and an rpm like the car's:
// 10 and 8 values a second, unevenly spaced. node test_needle_motion.js [gauges.js to compare]
const assert = require('assert'), path = require('path');
const L = require('../../native/ker-cluster/layout.json');
let now = 100000, id = 0; const timers = new Map();
Date.now = () => now;
global.setTimeout = (fn, ms) => { const k = ++id; timers.set(k, { fn, at: now + Math.max(1, ms) }); return k; };
global.clearTimeout = (k) => timers.delete(k);
global.setInterval = (fn, ms) => { const k = ++id; timers.set(k, { fn, at: now + ms, ms }); return k; };
global.clearInterval = global.clearTimeout;
const { EventEmitter } = require('events');
function run(file, role) {
    const G = require(file); timers.clear();
    const cr = new EventEmitter(); let n = 0; const z = {}; let cur = null, keys = 0, sent = 0;
    Object.assign(cr, { asset: () => ++n, pixels() {}, effect(o) { z[++n] = o.z; return n; }, bind() {}, drop() {}, uniform() {}, stop() {}, set() {}, cutout() {},
        animate(r, o) { if (z[r] === (role === 'spd' ? 30 : 20) && o.name === 'u_ny') { const k = o.keys.split(' ').map((x) => x.split(':').map(Number)); cur = { k, t: now }; keys += k.length; sent++; } return o.anim || 1; } });
    const ctl = G.build(cr, L, () => ({ format: 'etc2rgba', w: 4, h: 4, data: Buffer.alloc(16) }), null, () => {});
    const pos = () => { if (!cur) return null; const t = now - cur.t, k = cur.k; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * Math.max(0, t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[k.length - 1][1]; };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const kmh = (t) => t < 1 ? 0 : t < 9 ? 100 * (1 - Math.pow(1 - (t - 1) / 8, 1.5)) : t < 12 ? 100 : Math.max(0, 100 - 14 * (t - 12));
    const rpm = (t) => 800 + 900 * Math.max(0, ((t * 0.55) % 1.9)) ;
    const t0 = now; let ns = 50, nr = 70; const P = [];
    for (let t = 0; t < 21000; t++) {
        now = t0 + t;
        Array.from(timers).forEach(([k, x]) => { if (x.at <= now) { if (x.ms) x.at += x.ms; else timers.delete(k); x.fn(); } });
        if (t >= ns) { ctl.speed(Math.round(kmh(t / 1000) * 64) / 64); ns = t + 70 + rnd() * 60; }
        if (t >= nr) { ctl.rpm(Math.round(rpm(t / 1000) * 4) / 4); nr = t + 85 + rnd() * 80; }
        if (t % 16 === 0) P.push(pos());
    }
    // while the value changes steadily: frames on which the needle stands still, and the change of its step (jerkiness)
    const a = Math.round((role === 'spd' ? 2000 : 2200) / 16), b = Math.round((role === 'spd' ? 8000 : 3300) / 16);
    const v = []; for (let i = a; i < b; i++) v.push(P[i + 1] - P[i]);
    const mean = v.reduce((x, y) => x + y, 0) / v.length, still = v.filter((x) => Math.abs(x) < Math.abs(mean) * 0.1).length / v.length;
    let acc = 0; for (let i = 1; i < v.length; i++) acc += Math.abs(v[i] - v[i - 1]); acc /= (v.length - 1) * Math.abs(mean);
    const y0 = L.layers.plate.y0, end = P[P.length - 1];
    // lag against the true speed at 5 s, overshoot where it settles at 100 km/h
    const Y = (k) => { const i = G.spdIdx(k); return (y0 - L.layers.plate.rect[1]) - i * L.layers.plate.step; };
    let lag = null, over = null;
    if (role === 'spd') { const at = Math.round(5000 / 16), y = P[at]; for (let t = 5; t > 4; t -= 0.002) if (Y(kmh(t)) >= y) { lag = Math.round((at * 16 / 1000 - t) * 1000); break; }
        over = Math.max(0, Y(100) - Math.min.apply(null, P.slice(Math.round(8000 / 16), Math.round(12000 / 16)))); assert(Math.abs(end - Y(0)) < 0.1, 'rests at 0: ' + end + ' ' + Y(0)); }
    return { still: Math.round(still * 100), uneven: +acc.toFixed(2), lag, over: over === null ? null : +over.toFixed(2), animations: +(sent / 21).toFixed(1), keys: Math.round(keys / 21) };
}
const show = (n, r) => console.log(n + ': stands still ' + r.still + '% of frames, unevenness ' + r.uneven + (r.lag === null ? '' : ', behind ' + r.lag + ' ms, overshoot ' + r.over + ' px') + ', ' + r.animations + ' animations/s, ' + r.keys + ' keys/s');
if (process.argv[2]) ['spd', 'rpm'].forEach((k) => show('compared ' + k, run(path.resolve(process.argv[2]), k)));
const s = run(path.resolve(__dirname, '../../native/ker-cluster/gauges.js'), 'spd'), r = run(path.resolve(__dirname, '../../native/ker-cluster/gauges.js'), 'rpm');
show('spd', s); show('rpm', r);
assert(s.still <= 2 && r.still <= 6, 'the needle must not stop between values'); assert(s.over < 0.5, 'no overshoot'); assert(s.lag < 170, 'lag');
console.log('PASS needle motion');
