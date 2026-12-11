// SPDX-License-Identifier: GPL-3.0-or-later
// LineSocket: Copyright (C) 2026 Isaak (from carplay_map_toggle/src/control.js, unchanged)
/**
 * control - the "Custom cluster" app's client of ker-cluster's control socket (0.2.0+).
 *
 *   app     -> service  {"cmd":"status"} | {"cmd":"on"} | {"cmd":"off"}
 *   service -> app      {"ev":"status", version, enabled, renderer, upSec, speedSource, seen}
 *                       (on connect, after each switch and every 2 s)
 *
 * ClusterControl turns the status into the page's two lines and the button.
 */
'use strict';

const EventEmitter = require('events');
const net = require('net');

const CTL_PATH = '/dev/shm/ker-cluster/ctl.sock';
const RETRY_MS = 1000;

/* One newline-delimited-JSON stream socket, reconnecting while open.
 * link: 'down' | 'up' | 'absent' (ENOENT) | 'refused' (ECONNREFUSED) | 'failed'.
 * Emits 'connect' and 'close'; each parsed object goes to onMessage(msg). */
class LineSocket extends EventEmitter {
    constructor(options) {
        super();
        const o = options || {};
        this.path = o.path;
        this.retryMs = o.retryMs || RETRY_MS;
        this._log = o.log || { info() {}, warn() {} };
        this._onMessage = o.onMessage || function () {};
        this.link = 'down';
        this.linkCode = null;
        this._open = false;
        this._socket = null;
        this._buf = '';
        this._retryTimer = null;
    }

    open() {
        if (!this._open) {
            this._open = true;
            this._connect();
        }
    }

    close() {
        this._open = false;
        clearTimeout(this._retryTimer);
        this._retryTimer = null;
        if (this._socket) {
            /* forgotten here, so its late events cannot touch a new connection */
            this._socket.end();
            this._socket = null;
        }
        this.link = 'down';
    }

    connected() {
        return this.link === 'up';
    }

    send(obj) {
        if (this._socket && this.link === 'up') {
            this._socket.write(JSON.stringify(obj) + '\n');
        }
    }

    _connect() {
        if (!this._open || this._socket) {
            return;
        }
        const socket = net.connect(this.path);
        this._socket = socket;
        this._buf = '';
        socket.setEncoding('utf8');
        socket.on('connect', () => {
            if (this._socket === socket) {
                this._log.info(`connected to ${this.path}`);
                this.link = 'up';
                this.linkCode = null;
                this.emit('connect');
            }
        });
        socket.on('data', (chunk) => {
            if (this._socket === socket) {
                this._onData(chunk);
            }
        });
        socket.on('error', (err) => {
            if (this._socket !== socket) {
                return;
            }
            const code = (err && err.code) || 'ERROR';
            this.link = code === 'ENOENT' ? 'absent' : code === 'ECONNREFUSED' ? 'refused' : 'failed';
            this.linkCode = code;
            this._log.warn(`${this.path}: ${code}`);
        });
        socket.on('close', () => {
            if (this._socket !== socket) {
                return;
            }
            this._socket = null;
            if (this.link === 'up') {
                this._log.info(`${this.path}: connection closed`);
                this.link = 'refused';
            }
            this.emit('close');
            this._retryTimer = setTimeout(() => {
                this._retryTimer = null;
                this._connect();
            }, this.retryMs);
        });
    }

    _onData(chunk) {
        this._buf += chunk;
        let nl;
        while ((nl = this._buf.indexOf('\n')) >= 0) {
            const line = this._buf.slice(0, nl).trim();
            this._buf = this._buf.slice(nl + 1);
            if (!line) {
                continue;
            }
            let msg = null;
            try {
                msg = JSON.parse(line);
            } catch (e) {
                this._log.warn(`bad line from ${this.path}: ${line.slice(0, 80)}`);
            }
            if (msg) {
                this._onMessage(msg, line);
            }
        }
    }
}

class ClusterControl extends EventEmitter {
    /* options: ctlPath, retryMs, log ({info, warn}). Emits 'change'. */
    constructor(options) {
        super();
        const o = options || {};
        this._log = o.log || { info() {}, warn() {} };
        this.status = null;
        this.pending = null;   /* 'on' | 'off' sent, the service has not said so yet */
        this.ctl = new LineSocket({
            path: o.ctlPath || CTL_PATH,
            retryMs: o.retryMs,
            log: this._log,
            onMessage: (msg) => this._onMessage(msg)
        });
        this.ctl.on('connect', () => { this.status = null; this.emit('change'); });
        this.ctl.on('close', () => { this.status = null; this.pending = null; this.emit('change'); });
    }

    open() { this.ctl.open(); }

    close() {
        this.ctl.close();
        this.status = null;
        this.pending = null;
        this.emit('change');
    }

    connected() { return this.ctl.connected() && !!this.status; }

    canToggle() { return this.connected() && !this.pending; }

    toggle() {
        if (!this.canToggle()) {
            return;
        }
        this.pending = this.status.enabled ? 'off' : 'on';
        this.ctl.send({ cmd: this.pending });
        this.emit('change');
        setTimeout(() => {
            if (this.pending) {
                this.pending = null;
                this.emit('change');
            }
        }, 5000);
    }

    stateText() {
        if (this.ctl.link === 'down' || (this.ctl.connected() && !this.status)) {
            return 'Connecting…';
        }
        if (!this.ctl.connected()) {
            return 'Not running (install Custom cluster (ker7123) 0.2.0)';
        }
        if (this.pending) {
            return this.pending === 'on' ? 'Turning on…' : 'Turning off…';
        }
        return this.status.enabled ? 'Custom cluster: ON' : 'Custom cluster: OFF (stock cluster)';
    }

    infoText() {
        if (!this.connected()) {
            return ' ';
        }
        const s = this.status;
        if (s.renderer !== 'ready') {
            return `v${s.version} · waiting for the cluster renderer`;
        }
        const seen = s.seen || {};
        const n = (k) => seen[k] || 0;
        const sig = n('Speed.vehicleSpeed') + n('Veh2.statusCarSpeed2') > 0 ? 'speed OK' : 'no speed yet';
        const rpm = n('CDS.statusEngineSpeed2') > 0 ? 'rpm OK' : 'no rpm yet';
        return `v${s.version} · ${sig} · ${rpm}`;
    }

    buttonText() {
        if (!this.connected()) {
            return 'Turn on / off';
        }
        if (this.pending) {
            return 'Please wait…';
        }
        return this.status.enabled ? 'Turn off (stock cluster)' : 'Turn on';
    }

    _onMessage(msg) {
        if (msg && msg.ev === 'status') {
            this.status = msg;
            if (this.pending && (msg.enabled === (this.pending === 'on'))) {
                this.pending = null;
            }
            this.emit('change');
        }
    }
}

module.exports = { ClusterControl, LineSocket, CTL_PATH };
