'use strict';
// Deterministic fake-clock regression for update cadence, draw visibility and mode changes.
const assert = require('assert');
const {EventEmitter} = require('events');
const L = require('../../native/ker-cluster/layout.json');
const G = require('../../native/ker-cluster/gauges.js');
let now=100000, id=0; const timers=new Map();
Date.now=()=>now;
global.setTimeout=(fn,ms)=>{const k=++id;timers.set(k,{fn,at:now+Math.max(1,ms)});return k;};
global.clearTimeout=(k)=>timers.delete(k);
global.setInterval=(fn,ms)=>{const k=++id;timers.set(k,{fn,at:now+ms,ms});return k;};
global.clearInterval=global.clearTimeout;
function advance(ms){const end=now+ms;while(true){let entry=null;for(const x of timers){if(x[1].at<=end&&(!entry||x[1].at<entry[1].at))entry=x;}if(!entry)break;const [k,t]=entry;now=t.at;if(t.ms)t.at+=t.ms;else timers.delete(k);t.fn();}now=end;}
class Mock extends EventEmitter {
 constructor(){super();this.n=0;this.layers=new Map();this.assets=new Set();this.anims=[];this.unis=[];this.failOnce=false;}
 asset(){if(this.failOnce){this.failOnce=false;return 0;}let r=++this.n;this.assets.add(r);return r;}
 pixels(){} effect(o){let r=++this.n;this.layers.set(r,{o:Object.assign({},o),b:{}});return r;}
 bind(r,k,a){assert(this.assets.has(a),'invalid asset bind');let l=this.layers.get(r);assert(l);l.b[k]=a;if(l.o.z===-1000)setTimeout(()=>this.emit('layer',r,'shown'),10);}
 drop(r){if(this.layers.delete(r))return;for(const l of this.layers.values())assert(!Object.values(l.b).includes(r),'still-bound asset');this.assets.delete(r);}
 uniform(r,name,v){this.unis.push({r,name,v,t:now});}
 animate(r,o){this.anims.push({r,name:o.name,keys:o.keys,t:now});return o.anim||1;}
 stop(){} set(r,o){Object.assign(this.layers.get(r).o,o);}cutout(){}
 layer(z){return [...this.layers.entries()].find(x=>x[1].o.z===z);}
 visible(z){return this.layer(z)[1].o.visible!==false;}
 count(z,name){let r=this.layer(z)[0];return this.anims.filter(x=>x.r===r&&x.name===name).length;}
}
const cr=new Mock(), ctl=G.build(cr,L,()=>({format:'etc2rgba',w:4,h:4,data:Buffer.alloc(16)}),null,()=>{});
assert(cr.visible(11)&&!cr.visible(13)&&!cr.visible(35));
for(let i=0;i<100;i++){ctl.speed(100);ctl.rpm(3000);advance(10);}
assert.strictEqual(cr.count(30,'u_ny'),1);assert.strictEqual(cr.count(20,'u_ny'),1);
console.log('PASS repeated signals: plate 1, band 1 animation for 100 identical samples each');
cr.anims=[];
for(let i=0;i<100;i++){ctl.speed(100+i/2);ctl.rpm(3000+i*10);ctl.temp(60+i/2);ctl.fuel(i/100);advance(10);}advance(200);
let p=cr.count(30,'u_ny'),b=cr.count(20,'u_ny'),t=cr.count(40,'u_ty'),f=cr.count(40,'u_fy');
assert(p>=45&&p<=52&&b>=45&&b<=52);assert(t<=6&&f<=6);assert(t>=4&&f>=4);
console.log('PASS 100 changing samples/second: plate '+p+', band '+b+', temperature '+t+', fuel '+f+' (includes final pending update)');
ctl.mode('sportp');advance(1000);assert(cr.visible(11)&&cr.visible(13)&&cr.visible(35));ctl.rpm(6500);advance(100);assert(cr.unis.some(x=>x.r===cr.layer(35)[0]&&x.name==='u_lvl'&&x.v[0]<264));advance(1500);assert.strictEqual(ctl.current(),'sportp');assert(cr.visible(11)&&!cr.visible(13)&&cr.visible(35));
ctl.show(false);assert([...cr.layers.values()].every(x=>x.o.visible===false));ctl.show(true);assert(cr.visible(11)&&!cr.visible(13)&&cr.visible(35));
ctl.mode('comfort');advance(2600);assert.strictEqual(ctl.current(),'comfort');assert(cr.visible(11)&&!cr.visible(13)&&!cr.visible(35));
cr.failOnce=true;ctl.mode('sportp');advance(1600);assert.strictEqual(ctl.current(),'sportp');assert(cr.visible(11)&&!cr.visible(13)&&cr.visible(35));
cr.failOnce=true;ctl.mode('eco');advance(1600);assert.strictEqual(ctl.current(),'eco');assert(cr.visible(11)&&!cr.visible(13)&&!cr.visible(35));assert.strictEqual(cr.assets.size,10);
console.log('PASS hidden idle overlays; SPORT+ indicator on entry, exit, on/off, and memory fallback');
// Numeric speed text stays on its own 33 ms path; unrelated slow gauges cannot throttle it.
const cr2=new Mock(), texts=[];
class FakeText { constructor(cr,font,fref,o){this.ref=cr.effect(o);this.values=[];texts.push(this);} set(s){this.values.push({s,t:now});} }
const text={Font:{fromGlyphs(){return {asset(){return 0;}};}},Text:FakeText,bytes:s=>Buffer.from(s,'base64')};
const c2=G.build(cr2,L,()=>({format:'etc2rgba',w:4,h:4,data:Buffer.alloc(16)}),text,()=>{});
const speedText=texts[Object.keys(L.text).indexOf('speed')];speedText.values=[];
for(let i=1;i<=100;i++){c2.speed(i);c2.temp(80+i/10);advance(10);}advance(40);
assert(speedText.values.length>=28&&speedText.values.length<=32);
assert.strictEqual(speedText.values[speedText.values.length-1].s,'100');
for(let i=1;i<speedText.values.length;i++)assert(speedText.values[i].t-speedText.values[i-1].t>=33);
console.log('PASS numeric speed text: '+speedText.values.length+' updates, final value retained, >=33 ms between updates');

// 0.4.1 bonus range: 0-1, then 0-2 ... when passed; also across a mode change; back to 0-1 when the car starts at 0
const cr3=new Mock(), tx3=[], logs3=[];
class T3 { constructor(cr,font,fref,o){this.ref=cr.effect(o);this.o=o;this.s='';tx3.push(this);} set(s){this.s=s;} }
const c3=G.build(cr3,L,()=>({format:'etc2rgba',w:4,h:4,data:Buffer.alloc(16)}),{Font:text.Font,Text:T3,bytes:text.bytes},(s)=>logs3.push(s));
const nums=()=>{const from=Object.keys(L.text).length+L.leftText.comfort.length+L.leftText.eco.findIndex(x=>x.q===0);return tx3.slice(from,from+5).map(t=>t.s).join(' ');};
const yEnd=()=>{const b=L.leftGauges.eco[0],r=cr3.layer(12)[0];const a=cr3.anims.filter(x=>x.r===r&&x.name==='u_n0').pop(),u=cr3.unis.filter(x=>x.r===r&&x.name==='u_n0').pop();const v=a&&a.t>=u.t?+a.keys.split(' ').pop().split(':')[1]:u.v[0];return (v-b.y[0])/(b.y[1]-b.y[0]);};
c3.mode('eco');advance(3000);c3.aux('bonus',0.3);advance(1500);
assert.strictEqual(nums(),'0 0.25 0.5 0.75 1');assert(Math.abs(yEnd()-0.3)<0.01,'0.3 of 1: '+yEnd());
c3.aux('bonus',1.0);advance(1500);assert.strictEqual(nums(),'0 0.25 0.5 0.75 1');
c3.aux('bonus',1.1);advance(2500);assert.strictEqual(nums(),'0 0.5 1 1.5 2');assert(Math.abs(yEnd()-0.55)<0.01,'1.1 of 2: '+yEnd());
c3.aux('bonus',2.1);advance(200);c3.mode('comfort');advance(3500);assert.strictEqual(c3.current(),'comfort');
c3.aux('bonus',4.5);advance(500);c3.mode('eco');advance(3500);assert.strictEqual(nums(),'0 2 4 6 8');assert(Math.abs(yEnd()-4.5/8)<0.01,'4.5 of 8: '+yEnd());
c3.aux('bonus',0);advance(2500);assert.strictEqual(nums(),'0 0.25 0.5 0.75 1');
console.log('PASS bonus range: 0-1, 0-2, 0-8 across a mode change, back to 0-1');
