// real-time cost of each material on screen: swaps one at a time for plain lit paint. node tools/mats.mjs "<query>" x,z,h
import {chromium} from 'playwright-core';const[,,q='',pos='1.9,-24,0']=process.argv;
const b=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-gpu-vsync','--disable-frame-rate-limit']});const p=await b.newPage({viewport:{width:1440,height:810},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5480/?free&'+q);await p.waitForFunction('document.documentElement.dataset.whole',null,{timeout:400000});await p.evaluate(()=>document.querySelector('.go')?.click());await p.waitForTimeout(7000);
console.log(await p.evaluate(async pos=>{const g=window.game,c=g.ctx,L=c.parts.light,T=g.T,r=c.renderer,put=()=>Object.assign(c.ride,{x:pos[0],z:pos[1],heading:pos[2],speed:0});
const take=ms=>new Promise(d=>{let n=0,s;const f=()=>{n++;const t=performance.now();t-s<ms?requestAnimationFrame(f):d((t-s)/n)};setTimeout(()=>{n=0;s=performance.now();requestAnimationFrame(f)},250)});
put();L.quality.set(1);await take(1500);
// which materials reach the picture, and how much of it: draw ids
const mats=new Map();c.scene.traverseVisible(o=>{if(!o.material||o.isSprite||o.isPoints||o.isLine)return;for(const m of [o.material].flat()){if(!mats.has(m))mats.set(m,[]);mats.get(m).push(o)}});
const name=o=>{const n=[];for(let x=o;x&&x!==c.scene;x=x.parent)if(x.name)n.push(x.name);return n.reverse().join('/')||o.type};
const W=360,H=203,to=new T.WebGLRenderTarget(W,H),px=new Uint8Array(W*H*4),list=[...mats.keys()],was=new Map(),area=new Map();
// coarse coverage: count pixels that change when the material is hidden is slow, so colour each by index
const flat=list.map((m,i)=>new T.MeshBasicMaterial({color:new T.Color().setRGB(((i+1)&255)/255,((i+1)>>8)/255,0,T.LinearSRGBColorSpace),fog:false,toneMapped:false,side:m.side}));
c.scene.traverseVisible(o=>{if(!o.material||!o.isMesh)return;was.set(o,o.material);const one=m=>{const k=m.transparent?null:flat[list.indexOf(m)];if(!k){const x=new T.MeshBasicMaterial({visible:false});return x}return k};o.material=Array.isArray(o.material)?o.material.map(one):one(o.material)});
const cs=r.outputColorSpace,sh=r.shadowMap.autoUpdate,fog=c.scene.fog;c.scene.fog=null;r.shadowMap.autoUpdate=false;r.setRenderTarget(to);r.clear();r.render(c.scene,c.camera);r.readRenderTargetPixels(to,0,0,W,H,px);r.setRenderTarget(null);r.shadowMap.autoUpdate=sh;c.scene.fog=fog;for(const[o,m]of was)o.material=m;
for(let i=0;i<W*H;i++){const k=px[i*4]+px[i*4+1]*256;if(k)area.set(k-1,(area.get(k-1)||0)+1)}
const rank=[...area].filter(([,n])=>n>W*H*.004).sort((a,b)=>b[1]-a[1]).slice(0,26),out=[];
for(const[i,n]of rank){const m=list[i],os=mats.get(m),plain=new T.MeshStandardMaterial({color:0x888888,side:m.side,vertexColors:false});const A=[],B=[];
const swap=on=>os.forEach(o=>{if(Array.isArray(o.material)||Array.isArray(was.get(o)))o.material=was.get(o).map(x=>on&&x===m?plain:x);else o.material=on?plain:m});
swap(true);await take(300);for(let k=0;k<3;k++){put();swap(false);A.push(await take(700));swap(true);B.push(await take(700))}swap(false);const md=a=>a.sort((x,y)=>x-y)[1];
out.push([md(A)-md(B),`${(md(A)-md(B)).toFixed(1).padStart(5)} ms  ${(100*n/W/H).toFixed(1).padStart(5)}% of picture  ${(m.name||m.type).padEnd(26)} ${name(os[0]).slice(0,60)} x${os.length} ${m.alphaTest?'cut-out ':''}${m.normalMap?'normal ':''}${m.isMeshPhysicalMaterial?'PHYSICAL ':''}`])}
return out.sort((a,b)=>b[0]-a[0]).map(x=>x[1]).join('\n')},pos.split(',').map(Number)));await b.close();
