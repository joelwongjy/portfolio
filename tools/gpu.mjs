// which part of the picture the graphics chip spends its time on
import {chromium} from 'playwright-core';const q=process.argv[2]??'gold';const b=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:810},deviceScaleFactor:2});
await p.goto('http://localhost:5480/?'+q);await p.waitForFunction('document.documentElement.dataset.whole',null,{timeout:400000});await p.evaluate(()=>document.querySelector('.go')?.click());await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>{const g=window.game,c=g.ctx,r=c.renderer,gl=r.getContext(),L=c.parts.light,px=new Uint8Array(4),out=[];Object.assign(c.ride,{x:150,z:-168.5,heading:Math.PI/2,speed:0});g.step(1.5);L.quality.set(3);
const m=(n,n0=24)=>{g.step(.1);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const a=performance.now();g.step(n0/60-.001);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);out.push(n+' '+((performance.now()-a)/n0).toFixed(1)+' ms  tris '+(r.info.render.triangles/1e6).toFixed(2)+'M calls '+r.info.render.calls)};
const target=r.info;m('all');m('all again');
L.lights.forEach((l,i)=>out.push('light'+i+' '+l.shadow.mapSize.x+' auto '+l.shadow.autoUpdate+' cast '+l.castShadow));
r.shadowMap.enabled&&(()=>{const f=L.lights.map(l=>l.shadow.autoUpdate);const s=r.shadowMap.render;r.shadowMap.render=()=>{};m('no shadow drawing');r.shadowMap.render=s})();
for(const n of Object.keys(c.parts)){const o=c.parts[n].group;if(!o||n==='light'||!o.parent)continue;const pa=o.parent;pa.remove(o);m('without '+n,12);pa.add(o)}
for(const l of[0,5]){L.quality.set(l);m('level '+l)}return out.join('\n')}));await b.close();
