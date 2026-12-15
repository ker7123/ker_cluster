// SPDX-License-Identifier: MPL-2.0
// ker-cluster: ker7123's own instrument cluster design on the whole cluster (cluster-render's panel target, 1920x720).
// A background service from boot (Node 8, root). Draws through cluster-render; the stock warning lights stay on top
// (the cluster draws them itself). The AA map of carplay-map shows through the map window when that tool runs.
// Signals: read only (SOME/IP notifications). Log: /var/opt/ker-cluster/log/cluster.log, what came in: status.txt.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const VERSION = '0.4.1';   // the same as component.json's: tools/cluster-build/verify_snapshot.py checks it
const HERE = __dirname;
const STATE = process.env.KER_CLUSTER_STATE || '/var/opt/ker-cluster';
const CR_DIR = process.env.KER_CLUSTER_CR || '/var/opt/cluster-render/current';
const TANK_L = +process.env.KER_CLUSTER_TANK_L || 65;   // G02 X4 M40i fuel tank, litres (the 0..1 bar)

/* ------------------------------------------------------------------ log */
function mkdirs(d) { try { fs.mkdirSync(d); } catch (e) { if (e.code === 'ENOENT') { mkdirs(path.dirname(d)); fs.mkdirSync(d); } else if (e.code !== 'EEXIST') throw e; } }
const LOGDIR = path.join(STATE, 'log'), LOG = path.join(LOGDIR, 'cluster.log');
try { mkdirs(LOGDIR); } catch (e) {}
const t0 = Date.now();
function log(s) {
    const line = new Date().toISOString() + ' ' + s + '\n';
    try {
        let size = 0; try { size = fs.statSync(LOG).size; } catch (e) {}
        if (size > 512 * 1024) { try { fs.renameSync(LOG, LOG + '.1'); } catch (e) {} }
        fs.appendFileSync(LOG, line);
    } catch (e) {}
}
log('start ' + VERSION);
process.on('uncaughtException', (e) => { log('uncaught: ' + (e && e.stack || e)); });

/* ------------------------------------------------------------------ renderer */
let ClusterRender, DEFAULT_PATH, textHelper = null;
try { const m = require(path.join(CR_DIR, 'cluster_render_client.js')); ClusterRender = m.ClusterRender; DEFAULT_PATH = m.DEFAULT_PATH; }
catch (e) { log('needs cluster-render installed: ' + e.message); process.exit(1); }
try { textHelper = require(path.join(CR_DIR, 'cluster_render_text.js')); } catch (e) { log('no text helper (cluster-render too old?): ' + e.message); }
const gauges = require('./gauges.js');
const L = JSON.parse(fs.readFileSync(path.join(HERE, 'layout.json'), 'utf8'));
function load(name) {
    const mm = /^mode\/(\w+)\/(\w+)$/.exec(name);   // a mode's sheet: mode/<mode>/sheet
    const a = mm ? L.modeAssets[mm[1]][mm[2]] : L.assets[name], file = path.join(HERE, a.file);
    let data = fs.readFileSync(file);
    if (/\.gz$/.test(a.file)) data = zlib.gunzipSync(data);
    return { format: a.format, w: a.w, h: a.h, data: data };
}

const cr = new ClusterRender('ker_cluster', process.env.KER_CLUSTER_SOCKET || DEFAULT_PATH || '/dev/shm/cluster-render/render.sock');
let ctl = null;
const last = { speed: 0, rpm: 0, temp: null, fuel: 0, gear: '', mode: 'comfort', clock: '', outside: null };
const apply = (k) => { if (ctl) ctl[k](last[k]); };
cr.on('ready', () => {
    log('cluster-render ready: backend ' + cr.backend + ', text ' + !!cr.texts + ', render_state ' + !!cr.renderState + ', curves ' + !!cr.curves + ', cutout ' + !!cr.cuts);
    if (ctl) return;   // a reconnect: the client made everything again by itself
    const text = cr.texts && textHelper ? { Font: textHelper.Font, Text: textHelper.Text, bytes: (b) => Buffer.from(b, 'base64') } : null;
    ctl = gauges.build(cr, L, load, text, log, { canAnimate: canAnimate });
    Object.keys(last).forEach(apply);
    if (aux.bonus !== null) ctl.aux('bonus', aux.bonus);   // came before the renderer was ready
    ctl.show(enabled);
});
cr.on('refused', (op, ref, why) => log('refused ' + op + ' ' + ref + (why ? ': ' + why : '')));
cr.on('layer', (ref, st, why) => { if (st !== 'shown') log('layer ' + ref + ' ' + st + (why ? ': ' + why : '')); });
let panelState = 'idle', modeList = false, panelSince = 0;
cr.on('target', (t, st) => { log('target ' + t + ' ' + st); if (t === 'panel') { if (st === 'shown' && panelState !== 'shown') panelSince = Date.now(); panelState = st; } });
// a mode change animates only while the panel is shown, BMW's drive mode list is gone and 300 ms have passed since
const canAnimate = () => panelState === 'shown' && !modeList && Date.now() - panelSince > 300;
cr.on('error', (e) => log('error ' + (e && e.message || JSON.stringify(e))));
cr.on('quarantine', (why) => log('quarantine: ' + why));
cr.connect();
const stop = () => { log('stop'); try { cr.close(); } catch (e) {} setTimeout(() => process.exit(0), 200); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);

/* ------------------------------------------------------------------ on / off (0.2.0) */
// Kept in /var/opt/ker-cluster/enabled ("0" = off), so it stays off after a restart. Switched by the centre screen app
// "Custom cluster" over /dev/shm/ker-cluster/ctl.sock (newline JSON, group tm_oap_app 0660):
//   app -> service  {"cmd":"status"} | {"cmd":"on"} | {"cmd":"off"}
//   service -> app  {"ev":"status", version, enabled, renderer: "ready"|"waiting", upSec, speedSource, seen: {signal: count}}
const ENABLED_FILE = path.join(STATE, 'enabled');
let enabled = true;
try { enabled = fs.readFileSync(ENABLED_FILE, 'utf8').trim() !== '0'; } catch (e) {}
log('enabled ' + enabled);
function setEnabled(on) {
    enabled = !!on;
    try { fs.writeFileSync(ENABLED_FILE, enabled ? '1\n' : '0\n'); } catch (e) { log('enabled file: ' + e.message); }
    if (ctl) ctl.show(enabled);
    log('switched ' + (enabled ? 'on' : 'off'));
}
(function control() {
    const net = require('net');
    const CTL = process.env.KER_CLUSTER_CTL || '/dev/shm/ker-cluster/ctl.sock';
    const clients = new Set();
    const status = () => {
        const counts = {}; Object.keys(seen).forEach((k) => { counts[k] = seen[k].n; });
        return { ev: 'status', version: VERSION, enabled: enabled, renderer: ctl ? 'ready' : 'waiting',
            upSec: Math.round((Date.now() - t0) / 1000), speedSource: speedSrc(), seen: counts };
    };
    const send = (c) => { try { c.write(JSON.stringify(status()) + '\n'); } catch (e) {} };
    try { mkdirs(path.dirname(CTL)); } catch (e) {}
    try { fs.unlinkSync(CTL); } catch (e) {}
    const srv = net.createServer((c) => {
        clients.add(c);
        c.on('error', () => {}); c.on('close', () => clients.delete(c));
        let b = '';
        c.on('data', (d) => {
            b += d.toString('utf8'); let i;
            while ((i = b.indexOf('\n')) >= 0) {
                const l = b.slice(0, i).trim(); b = b.slice(i + 1);
                let m = null; try { m = JSON.parse(l); } catch (e) {}
                if (!m) continue;
                if (m.cmd === 'on' || m.cmd === 'off') { setEnabled(m.cmd === 'on'); clients.forEach(send); } else send(c);
            }
        });
        send(c);
    });
    srv.on('error', (e) => log('control: ' + (e && e.message || e)));
    srv.listen(CTL, () => {
        try {
            const g = fs.readFileSync('/etc/group', 'utf8').split('\n').find((x) => x.indexOf('tm_oap_app:') === 0);
            if (g) fs.chownSync(CTL, 0, parseInt(g.split(':')[2], 10));
            fs.chmodSync(CTL, parseInt('660', 8));
        } catch (e) { log('control perm: ' + (e && e.message || e)); }
        log('control socket ' + CTL);
    });
    setInterval(() => clients.forEach(send), 2000);
})();

/* ------------------------------------------------------------------ what came in (for checking the signals) */
const seen = {};   // signal -> { n, samples: [first distinct raw values], last }
function note(name, raw) {
    const s = seen[name] || (seen[name] = { n: 0, samples: [], last: '' });
    s.n++;
    let j; try { j = JSON.stringify(raw, (k, v) => (v && v.type === 'Buffer' && Array.isArray(v.data) ? Buffer.from(v.data).toString('hex') : v)); } catch (e) { j = String(raw); }
    s.last = j;
    if (s.samples.length < 25 && s.samples.indexOf(j) < 0) { s.samples.push(j); log('sample ' + name + ' ' + j); }
}
setInterval(() => {
    const lines = ['ker-cluster ' + VERSION + ', up ' + Math.round((Date.now() - t0) / 1000) + ' s, ' + new Date().toISOString(),
        'shown: ' + JSON.stringify(last), 'speed source: ' + speedSrc(), ''];
    Object.keys(seen).sort().forEach((k) => lines.push(k + ': ' + seen[k].n + ' values, last ' + seen[k].last + '\n  first: ' + seen[k].samples.join(' | ')));
    try { fs.writeFileSync(path.join(STATE, 'status.txt'), lines.join('\n') + '\n'); } catch (e) {}
}, 30000);

/* ------------------------------------------------------------------ decoding (the car's shapes are checked in status.txt) */
const isNum = (x) => typeof x === 'number' && isFinite(x);
function pick(v, re) {   // a number: v itself, a field whose name matches re, else the first number in it
    if (isNum(v)) return v;
    if (!v || typeof v !== 'object') return null;
    const ks = Object.keys(v);
    const k = ks.find((x) => re.test(x) && isNum(v[x])) || ks.find((x) => isNum(v[x]));
    return k === undefined ? null : v[k];
}
function strings(v, out) {   // every string (and enum name) in v
    out = out || [];
    if (typeof v === 'string') out.push(v);
    else if (v && typeof v === 'object' && !Buffer.isBuffer(v)) Object.keys(v).forEach((k) => strings(v[k], out));
    return out;
}

// ---- decoding checked against the car (drive log and catalog, 2026-12-09) ----
// enum values come as names; numbers are mapped too in case a binding hands them over as numbers
const enumOf = (x, table) => (typeof x === 'number' ? Object.keys(table).find((k) => table[k] === x) : x);

// speed: SpeedAcceleration.vehicleSpeed.speedVehicleCentreOfGravity, 1/64 km/h (checked against rpm in gears 1-3;
// near-standstill flag below 10 km/h). Its aliveSpeedVehicle counter (0..14) was what showed 0/5/10 in 0.3.0.
const sp = { raw: null, rawAt: 0 };
function speedSrc() { return 'vehicleSpeed / 64'; }
function showSpeed() {
    last.speed = Date.now() - sp.rawAt < 3000 && sp.raw !== null ? Math.max(0, sp.raw / 64) : 0;
    apply('speed');
}

// gear: Powertrain.dataDisplayGearboxSecure - what the stock cluster shows. Its fields are named dummy1.. in the catalog:
// dummy4 = position (P R N D), dummy1 = gear (_1_P_GANG.. = 1..9), dummy2 = programme (S, M). MDrive.dataDisplayGearbox
// (programme) as a second source of S / M.
const POS = { DUNKELSCHALTUNG__AUS: 0, P: 1, R: 2, N: 3, D: 4, SIGNAL_UNGUELTIG: 7 };
const PROG = { DUNKELSCHALTUNG: 0, S_MINUS_PROGRAMM: 1, M_MINUS_PROGRAMM: 2, L_MINUS_PROGRAMM: 3, C_MINUS_PROGRAMM: 4, B_PROGRAMM: 5, SIGNAL_UNGUELTIG: 7 };
const gb = { pos: null, gear: 0, prog: null, at: 0 };
function gearNumber(x) { if (typeof x === 'number') return x >= 1 && x <= 9 ? x : 0; const m = /^_(\d)_/.exec(String(x)); return m ? +m[1] : 0; }
function showGear() {
    let s = '';
    if (gb.pos === 'P' || gb.pos === 'R' || gb.pos === 'N') s = gb.pos;
    else if (gb.pos === 'D') {
        const p = gb.prog === 'M_MINUS_PROGRAMM' ? 'M' : gb.prog === 'S_MINUS_PROGRAMM' ? 'S' : 'D';
        s = p + (gb.gear || '');
    }
    if (s !== last.gear) { last.gear = s; apply('gear'); }
}

// drive mode: FES.statusFESVehicleDynamicSwitchHMI.actualValueModeDrivingExperience (statusFESDriveDynamics, used in 0.3.0,
// is each mode's setup and never changes with the button). Seen on the car (2026-12-09): COMFORT, SPORT_DYNAMIC, SPORT_INDIVIDUAL, SPORT_EXPERT, ECO_PRO_EFFICIENT, ECO_PRO_INDIVIDUAL.
const MODES = { SPORT_DYNAMIC: 1, SPORT_EXPERT: 2, SPORT_INDIVIDUAL: 3, COMFORT: 4, COMFORT_PLUS: 5, COMFORT_INDIVIDUAL: 6, ECO_PRO_EFFICIENT: 7,
    ECO_PRO_PLUS: 8, ECO_PRO_INDIVIDUAL: 9, ADAPTIVE: 10, INITIALISIERUNG: 0, SIGNAL_UNBEFUELLT: 63 };
const MODE_OF = { SPORT_DYNAMIC: 'sport', SPORT_INDIVIDUAL: 'sport', SPORT_EXPERT: 'sportp', COMFORT: 'comfort', COMFORT_PLUS: 'comfort',
    COMFORT_INDIVIDUAL: 'comfort', ADAPTIVE: 'comfort', ECO_PRO_EFFICIENT: 'eco', ECO_PRO_PLUS: 'eco', ECO_PRO_INDIVIDUAL: 'eco' };
function modeOf(v) {
    if (!v || typeof v !== 'object') return null;
    const a = enumOf(v.actualValueModeDrivingExperience, MODES), d = enumOf(v.displayModeDrivingExperience, MODES);
    return MODE_OF[a] || MODE_OF[d] || null;
}

// 0.4.0 clock 'HH:MM': the head unit's local time, or Korean time (UTC+9) when its system clock has no time zone (UTC)
function clockText(d) {
    const t = d.getTimezoneOffset() === 0 ? new Date(d.getTime() + 9 * 3600000) : d, utc = d.getTimezoneOffset() === 0;
    const h = utc ? t.getUTCHours() : t.getHours(), m = utc ? t.getUTCMinutes() : t.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}
(function tickClock() {
    const now = new Date(), s = clockText(now);
    if (s !== last.clock) { last.clock = s; apply('clock'); }
    setTimeout(tickClock, 60500 - (now.getSeconds() * 1000 + now.getMilliseconds()) % 60000);   // just after each minute
})();

const signals = require('./signals.js');
const N = (name, fn) => (raw) => { note(name, raw); fn(raw); };
signals.start([
    { id: 'de.bmw.chassis.SpeedAcceleration', tag: 'Speed', names: {
        vehicleSpeed: N('Speed.vehicleSpeed', (v) => {
            const r = v && v.speedVehicleCentreOfGravity;
            if (!isNum(r) || r >= 65535) return;
            sp.raw = r; sp.rawAt = Date.now(); showSpeed(); }) } },
    { id: 'de.bmw.infotainment.vehicle.CDS', tag: 'CDS', names: {
        statusEngineSpeed2: N('CDS.statusEngineSpeed2', (v) => {   // rpm x 4 (checked: idle ~700, max seen 6350)
            const r = v && v.actualValueRPMEngineCrankshaft;
            if (!isNum(r) || r === 65535) return;
            last.rpm = r * 0.25; apply('rpm'); }),
        statusEngineTemperature: N('CDS.statusEngineTemperature', (v) => {   // coolant; raw - 48 = °C (checked: 143 -> 95 °C warm), 255 = none
            const r = v && v.temperatureEngineDrive;
            if (!isNum(r) || r === 255) return;
            last.temp = r - 48; apply('temp'); }) } },
    { id: 'de.bmw.powertrain.Powertrain', tag: 'PT', names: {
        dataDisplayGearboxSecure: N('PT.dataDisplayGearboxSecure', (v) => {
            if (!v) return;
            const pos = enumOf(v.dummy4, POS), prog = enumOf(v.dummy2, PROG);
            if (pos === 'P' || pos === 'R' || pos === 'N' || pos === 'D') gb.pos = pos;
            gb.gear = gearNumber(v.dummy1); if (prog && prog !== 'SIGNAL_UNGUELTIG') gb.prog = prog; gb.at = Date.now(); showGear(); }) } },
    { id: 'de.bmw.infotainment.misc.MDrive', tag: 'MDrive', names: {
        dataDisplayGearbox: N('MDrive.dataDisplayGearbox', (v) => {
            const prog = v && enumOf(v.displayProgramGearbox, PROG);
            if (prog && prog !== 'SIGNAL_UNGUELTIG' && Date.now() - gb.at > 2000) { gb.prog = prog; showGear(); } }) } },
    { id: 'de.bmw.infotainment.drivingexcitement.FES', tag: 'FES', names: {
        statusFESVehicleDynamicSwitchHMI: N('FES.statusFESVehicleDynamicSwitchHMI', (v) => {
            const list = v && enumOf(v.requestSwitchDrivingExperienceInstrumentPackDisplay, { KOMBI_LISTE_NICHT_ANZEIGEN: 0, KOMBI_LISTE_ANZEIGEN: 1, INITIALISIERUNG: 2, SIGNAL_UNGUELTIG: 3 });
            const was = modeList; modeList = list === 'KOMBI_LISTE_ANZEIGEN';
            if (modeList !== was) { if (!modeList) panelSince = Date.now(); log('BMW drive mode list ' + (modeList ? 'shown' : 'gone')); }
            const m = modeOf(v); if (m && m !== last.mode) { last.mode = m; apply('mode'); } }),
        // 0.3.10 torque for the left area (SPORT / SPORT+): actualValueTorqueCrankshaft, raw 2047 = 0 Nm, 0.5 Nm a step
        // (Cluster Redline's notes; to be checked in the drive log). Power from torque and rpm.
        statusActualValueTorque2: N('FES.statusActualValueTorque2', (v) => {
            const r = v && v.actualValueTorqueCrankshaft;
            if (!isNum(r) || r >= 4094) return;
            aux.nm = Math.max(0, (r - 2047) * 0.5); aux.at = Date.now(); showAux(); }) } },
    { id: 'de.bmw.infotainment.KombiIF', tag: 'KombiIF', names: {
        statusRangeTankStatus: N('KombiIF.statusRangeTankStatus', (v) => {   // litres (255 = none; checked: 21 L, range 221 km)
            const l = v && v.fluidLevelFuelTank;
            if (!isNum(l) || l < 0 || l >= 255) return;
            last.fuel = Math.min(1, l / TANK_L); apply('fuel'); }),
        // 0.3.10 trip average for COMFORT's Ø readout: consumptionAverage1BC1 x 0.1 in the cluster's unit
        // 0.4.1 ECO PRO bonus range: displayRangeECOWon x 0.1 km (car 2026-12-15: 3 while the stock cluster said +0.3 km)
        statusECORangeWon: N('KombiIF.statusECORangeWon', (v) => {
            const r = v && v.displayRangeECOWon;
            if (!isNum(r) || r < 0 || r >= 4093) return;
            aux.bonus = r * 0.1; if (ctl) ctl.aux('bonus', aux.bonus); }),
        statusBordcomputerAverage: N('KombiIF.statusBordcomputerAverage', avgSample) } },
    { id: 'de.bmw.infotainment.vehicle.CDS2', tag: 'CDS2', names: {
        statusInjectionVolume: N('CDS2.statusInjectionVolume', injSample) } },
    // 0.4.0 outside temperature: temperatureExterior x 0.5 - 40 = °C, 255 = none (Cluster Redline's notes); the last good kept
    { id: 'de.bmw.infrastructure.EnvironmentalInformation', tag: 'Env', names: {
        ExteriorTemperature: N('Env.ExteriorTemperature', (v) => {
            const r = v && v.temperatureExterior;
            if (!isNum(r) || r < 0 || r >= 255) return;
            const c = r * 0.5 - 40; if (c !== last.outside) { last.outside = c; apply('outside'); } }) } },
    { id: 'de.bmw.infotainment.drivingexcitement.Efficiencytainment', tag: 'Eff', names: {
        statusPowerRelativRecuperation: N('Eff.statusPowerRelativRecuperation', recupSample) } }
], log);
// left area (0.3.10): torque kg.m and power PS from the engine torque; economy and bonus range: signals not confirmed yet
const aux = { nm: 0, at: 0, bonus: null };
function showAux() {
    if (!ctl) return;
    const fresh = Date.now() - aux.at < 3000, nm = fresh ? aux.nm : 0;
    ctl.aux('tq', nm / 9.80665);
    ctl.aux('ps', nm * last.rpm / 7023.5);
}
// COMFORT economy (0.3.10). Signal facts from Cluster Redline's notes (economy-gauge.js / aux-info.js), our own code:
//  - CDS2.statusInjectionVolume.injectionVolumeFuelEngine: a counter of injected fuel in µl that wraps at 65536, about once
//    a second: l/h = counts a second x 0.0036; km/L = km/h / (l/h). Under 3 km/h: no value; under 0.3 l/h moving, or the
//    engine stopped (auto start-stop): fuel cut, the gauge full and a dash.
//  - KombiIF.statusBordcomputerAverage: consumptionAverage1BC1 x 0.1 in statusUnitOfMeasurementConsumptionBC (km/L or
//    l/100 km, mpg turned into km/L).
//  - Efficiencytainment.statusPowerRelativRecuperation: 4 bits, 0 on the accelerator, 10 foot off, 15 none -> the
//    battery cell and a dash.
const eco = { s: [], kml: null, cut: 0 };
function injCount(v) {
    let c = v && typeof v === 'object' && !Buffer.isBuffer(v) ? v.injectionVolumeFuelEngine : v;
    if (Buffer.isBuffer(c) || (c && c.type === 'Buffer')) { const b = Buffer.isBuffer(c) ? c : Buffer.from(c.data); c = b.length >= 2 ? b.readUInt16BE(0) : null; }
    if (typeof c === 'string' && /^[0-9a-f]{4}/i.test(c)) c = parseInt(c.slice(0, 4), 16);
    return isNum(c) && c >= 0 && c < 0xffff ? c : null;
}
function injSample(v) {
    const c = injCount(v); if (c === null) return;
    const now = Date.now();
    eco.s.push({ at: now, c: c });
    while (eco.s.length > 2 && eco.s[1].at <= now - 1200) eco.s.shift();
    showEco();
}
function showEco() {
    const s = eco.s, a = s[0], b = s[s.length - 1], now = Date.now();
    let kml = null, cut = 0;
    if (b && now - b.at <= 3000 && s.length >= 2 && b.at - a.at >= 900) {
        let n = 0; for (let i = 1; i < s.length; i++) n += (s[i].c - s[i - 1].c + 65536) % 65536;
        const lph = n / ((b.at - a.at) / 1000) * 0.0036;
        if (last.rpm < 200) cut = 1;
        else if (last.speed >= 3) { if (lph < 0.3) cut = 1; else kml = Math.min(99.9, last.speed / lph); }
    }
    eco.kml = kml; eco.cut = cut;
    if (ctl) {
        ctl.aux('cut', cut); ctl.aux('cons', kml);
        // 0.3.12: the ECO PRO band is the same live km/L (scale 0-60). Fuel cut: full, like the COMFORT gauge;
        // no value (under 3 km/h, no fresh samples): 0
        ctl.eco(cut ? 60 : kml === null ? 0 : kml);
    }
}
function avgSample(v) {
    const raw = v && v.consumptionAverage1BC1;
    if (!isNum(raw) || raw <= 0 || raw === 4095 || raw >= 65535) return;
    const U = { VERBRAUCH_IN_L_S_100KM: 1, VERBRAUCH_IN_MPG_UK: 2, VERBRAUCH_IN_MPG_US: 3, VERBRAUCH_IN_KM_S_L: 4 };
    const uu = v.statusUnitOfMeasurementConsumptionBC, u = typeof uu === 'string' ? U[uu] : uu, n = raw * 0.1;
    const kml = u === 1 ? 100 / n : u === 2 ? n * 0.3540061899 : u === 3 ? n * 0.425143707 : u === 4 ? n : null;
    if (kml !== null && ctl) ctl.aux('avg', kml);
}
function recupSample(v) {
    const r = pick(v, /recup/i);
    if (!isNum(r)) return;
    if (ctl) ctl.aux('recup', r > 0 && r < 15 ? 1 : 0);
}

// PC check only (tools/cluster-build/mock_render.js): KER_CLUSTER_FAKE=1 feeds made-up values. Never set on the car.
if (process.env.KER_CLUSTER_FAKE === '1') {
    let t = 0;
    setInterval(() => {
        t += 0.05; const s = Math.max(0, 95 + 70 * Math.sin(t * 0.9));
        sp.raw = s * 64; sp.rawAt = Date.now(); showSpeed();
        last.rpm = 1500 + 3000 * (0.5 + 0.5 * Math.sin(t * 2)); apply('rpm');
        last.temp = 90; apply('temp'); last.fuel = 0.6; apply('fuel');
        aux.nm = 250 + 200 * Math.sin(t * 1.3); aux.at = Date.now(); showAux();
        if (ctl) { const k = 8 + 10 * (0.5 + 0.5 * Math.sin(t * 0.7)); ctl.aux('cons', k); ctl.eco(k); ctl.aux('avg', 10.9); }
        gb.pos = 'D'; gb.gear = 1 + Math.floor(s / 40); showGear();
        const m = ['comfort', 'sport', 'sportp', 'eco'][Math.floor(t / 0.4) % 4];   // a mode change every 8 s
        if (m !== last.mode) { last.mode = m; apply('mode'); }
    }, 50);
}
// a signal gone quiet (engine off, service away): speed and rpm fall back to 0
setInterval(() => {
    const now = Date.now();
    if (now - sp.rawAt > 4000 && last.speed) { last.speed = 0; apply('speed'); }
    if (aux.at && now - aux.at > 3000) { aux.at = 0; showAux(); }
    if (eco.s.length && now - eco.s[eco.s.length - 1].at > 3000) { eco.s = []; showEco(); }
}, 1000);

// 0.3.10 rate log (gauge smoothness): once a minute, how often speed / rpm arrived and how many renderer animations each
// gauge started (one animation = one move the renderer draws in between), plus how often the renderer held us back.
let budgetN = 0, lastSeen = {};
cr.on('budget', (c, m, why) => { budgetN++; if (budgetN <= 5) log('budget ' + c + '/' + m + (why ? ': ' + why : '')); });
setInterval(() => {
    if (!ctl || !ctl.rates) return;
    const per = (k) => { const n = seen[k] ? seen[k].n : 0, d = n - (lastSeen[k] || 0); lastSeen[k] = n; return (d / 60).toFixed(1); };
    const r = ctl.rates(), a = (k) => ((r[k] || 0) / 60).toFixed(1);
    log('rates/s: speed in ' + per('Speed.vehicleSpeed') + ', rpm in ' + per('CDS.statusEngineSpeed2') + ', torque in ' + per('FES.statusActualValueTorque2') +
        ', injection in ' + per('CDS2.statusInjectionVolume') + ' (km/L ' + (eco.cut ? 'cut' : eco.kml === null ? '-' : eco.kml.toFixed(1)) + ')' +
        ' | animations plate ' + a('plate') + ', band ' + a('band') + ', left ' + a('left') + ' | renderer budget events ' + budgetN + '/min');
    budgetN = 0;
}, 60000);
