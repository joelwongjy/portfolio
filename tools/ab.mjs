// what each thing costs, with it and without it by turns, processor and graphics chip apart. node tools/ab.mjs "<query>" x,z,heading
import {chromium} from 'playwright-core';const[,,q='',pos='1.9,-24,0',lvl='1']=process.argv;const b=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:810},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5480/?'+q);await p.waitForFunction('document.documentElement.dataset.whole',null,{timeout:400000});await p.evaluate(()=>document.querySelector('.go')?.click());await p.waitForTimeout(6000);
console.log(await p.evaluate(([pos,lvl])=>{const g=window.game,c=g.ctx,r=c.renderer,gl=r.getContext(),L=c.parts.light,px=new Uint8Array(4),out=[];Object.assign(c.ride,{x:pos[0],z:pos[1],heading:pos[2],speed:0});L.quality.set(lvl);g.step(2);
const sync=()=>{const w=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,w)};
const run=(n=12)=>{g.step(.03);sync();let js=0,all=0;const J=[],A=[];for(let i=0;i<n;i++){const a=performance.now();g.step(.001);const m=performance.now();sync();const e=performance.now();J.push(m-a);A.push(e-m)}const med=x=>x.sort((a,b)=>a-b)[x.length>>1];return[med(J),med(A)]};
const base=run(40);out.push(`base  js ${base[0].toFixed(1)}  gpu ${base[1].toFixed(1)}  tris ${(r.info.render.triangles/1e6).toFixed(2)}M calls ${r.info.render.calls} size ${c.renderer.domElement.width} scale ${L.stats().scale.toFixed(2)}`);
const rows=[];const ab=(name,off,on)=>{let j=0,a=0;const K=3;for(let k=0;k<K;k++){const u=run();off();const v=run();on();j+=(u[0]-v[0])/K;a+=(u[1]-v[1])/K}rows.push([name,j,a])};
const sm=r.shadowMap,sr=sm.render;ab('all shadow drawing',()=>{sm.render=()=>{}},()=>{sm.render=sr});
for(const s of[0,3,5]){ab('quality '+s+' instead',()=>L.quality.set(s),()=>L.quality.set(lvl))}
for(const n of Object.keys(c.parts)){const o=c.parts[n].group;if(!o||n==='light'||!o.parent)continue;const pa=o.parent;ab(n,()=>pa.remove(o),()=>pa.add(o))}
const kids=c.parts.people?.group.children.slice()??[];
rows.sort((a,b)=>(b[1]+b[2])-(a[1]+a[2]));return out.concat(rows.map(([n,j,a])=>`${n.padEnd(26)} js ${j.toFixed(1).padStart(6)}  gpu ${a.toFixed(1).padStart(6)}`)).join('\n')},[pos.split(',').map(Number),+lvl]));await b.close();
