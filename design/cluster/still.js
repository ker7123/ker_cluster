const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1100},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/preview.html');await p.waitForTimeout(1500);
await p.evaluate(()=>{
 const $=id=>document.getElementById(id);
 const set=(id,v)=>{$(id).value=v;}; $('i_demo').checked=false;
 set('i_spd',72);set('i_rpm',2400);set('i_eco',12.3);set('i_avg',12.5);set('i_oil',96);set('i_fuel',62);
});
await p.addScriptTag({path:'fx.js'}); await p.evaluate(()=>FX());
await p.waitForTimeout(2500);
await (await p.$('.stage')).screenshot({path:'comfort_still.png'});
console.log(JSON.stringify(errs));await b.close();})();
