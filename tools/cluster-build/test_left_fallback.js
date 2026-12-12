'use strict';
const assert = require('assert');
const {EventEmitter} = require('events');
const path = require('path');
const app = path.resolve(__dirname, '../../native/ker-cluster');
const L = require(path.join(app, 'layout.json'));
const G = require(path.join(app, 'gauges.js'));
class Mock extends EventEmitter {
    constructor(){ super(); this.next=1; this.assets=new Set(); this.layers=new Map(); this.failOnce=false; this.problems=[]; }
    asset(){ if(this.failOnce){ this.failOnce=false; return 0; } const r=this.next++; this.assets.add(r); this.peak=Math.max(this.peak||0,this.assets.size); return r; }
    pixels(){} effect(o){const r=this.next++;this.layers.set(r,{o,b:{}}); return r; }
    bind(r,k,a){ const l=this.layers.get(r); if(!l || !this.assets.has(a)) this.problems.push('bad bind '+r+' '+a); else l.b[k]=a; if(l && l.o.z===-1000) setTimeout(()=>this.emit('layer',r,'shown'),10); }
    drop(r){ if(this.layers.delete(r))return; for(const l of this.layers.values()) if(Object.values(l.b).includes(r)) this.problems.push('drop still bound '+r); this.assets.delete(r); }
    uniform(){} animate(){return 1;} stop(){} set(){} cutout(){}
}
const cr=new Mock(), ctl=G.build(cr,L,()=>({format:'etc2rgba',w:4,h:4,data:Buffer.alloc(16)}),null,()=>{});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ ctl.mode('sport'); await wait(2600); assert.strictEqual(ctl.current(),'sport'); cr.failOnce=true; ctl.mode('eco'); await wait(1600); assert.strictEqual(ctl.current(),'eco'); assert.strictEqual(cr.assets.size,10); assert.deepStrictEqual(cr.problems,[]); const NF=Object.keys(L.fonts).length; assert(cr.peak+NF<=16,'assets in a mode change incl. '+NF+' fonts: '+(cr.peak+NF)); console.log('PASS: normal mode transition and refused-asset fallback, no stale bindings; peak assets incl. '+NF+' fonts '+(cr.peak+NF)+'/16'); })().catch(e=>{console.error(e);process.exitCode=1;});
