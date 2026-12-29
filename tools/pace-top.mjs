// frames a second while riding, real time, vsync on. node tools/pace.mjs "" gold
import {chromium} from 'playwright-core';
for(const q of process.argv.slice(2)){const b=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:810},deviceScaleFactor:2});
const t=Date.now();await p.goto('http://localhost:5480/?'+q);await p.waitForFunction('document.documentElement.dataset.whole',null,{timeout:400000});const up=Date.now()-t;await p.waitForTimeout(1000);await p.evaluate(()=>document.querySelector('.go')?.click());await p.waitForTimeout(9000);
for(const[n,[x,z,h]]of Object.entries({top:[0,-50,0]})){await p.evaluate(([x,z,h])=>{const r=window.game.ctx.ride;Object.assign(r,{x,z,heading:h,speed:0});r.dial=1},[x,z,h]);await p.waitForTimeout(3000);await p.keyboard.down('w');
const r=await p.evaluate(()=>new Promise(done=>{const a=[];let l=performance.now();const f=n=>{a.push(n-l);l=n;a.length<9999&&n-s<11000?requestAnimationFrame(f):done(a.slice(2).sort((x,y)=>x-y))};const s=l;requestAnimationFrame(f)}));await p.keyboard.up('w');
console.log(q||'before',n,'fps',(1000*r.length/r.reduce((a,b)=>a+b)).toFixed(0),'mid',r[r.length>>1].toFixed(1),'p95',r[Math.floor(r.length*.95)].toFixed(1),'worst',r.at(-1).toFixed(0),JSON.stringify(await p.evaluate(()=>{const s=window.game.ctx.parts.light.stats?.();return s&&{level:s.level,scale:+s.scale.toFixed(2),pair:window.game.ctx.parts.light.pair?.get()}})))}
console.log('loaded in',up);await b.close()}
