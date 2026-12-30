// puts the camera behind a street tree and behind people. node tools/way.mjs out
import {chromium} from 'playwright-core';const[,,out,q='']=process.argv;
const b=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1});p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5480/?'+q);await p.waitForFunction('document.documentElement.dataset.whole',null,{timeout:400000});await p.evaluate(()=>document.querySelector('.go')?.click());await p.waitForTimeout(12000);
const n=await p.evaluate(()=>{const c=window.game.ctx,P=c.parts.people;return P.guests.filter(g=>!g.agent.group.parked&&!g.agent.fall&&(g.act==='stand'||g.act==='sit')).sort((a,b)=>Math.hypot(a.agent.x-2,a.agent.z+24)-Math.hypot(b.agent.x-2,b.agent.z+24)).slice(0,3).map(g=>[g.agent.x,g.agent.z,g.act])});console.log(JSON.stringify(n));
if(process.env.T){n.length=0;n.push(...process.env.T.split(' ').map(s=>s.split(',').map(Number)))}
for(const[i,[x,z]]of n.entries()){const s=x>0?1:-1;await p.evaluate(([x,z,s])=>{const r=window.game.ctx.ride;Object.assign(r,{x:x-s*(window.__d??2),z,heading:s*Math.PI/2,speed:0})},[x,z,s]);await p.waitForTimeout(2500);await p.screenshot({path:`shots/${out}-${i}.png`})}
await b.close();
