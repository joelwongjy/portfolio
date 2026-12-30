// full-size real-time pictures of named places. node tools/round.mjs dir [name…]  (Q=query)
import {chromium} from 'playwright-core';import fs from 'fs';import sharp from 'sharp';
const AT={gate:[1.9,-8,0],street:[1.9,-60,0],shops:[-3,-75,1.1],hub:[1.9,-140,0],castle:[0,-196,0],court:[0,-262,0],fantasy:[0,-292,0],village:[-20,-330,.8],matter:[45,-215,-.6],tomorrow:[60,-165,1.57],orbit:[120,-170,1.57],fair:[-45,-300,-.7],adv:[-60,-150,-1.57],trail:[-75,-153,-1.4],front:[-100,-150,-.4],river:[-118,-185,-.9],back:[1.9,-120,3.14],small:[60,-330,.4]};
const[,,dir,...names]=process.argv;fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:810},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5480/?'+(process.env.Q??''));await p.waitForFunction('document.documentElement.dataset.whole',null,{timeout:400000});await p.evaluate(()=>document.querySelector('.go')?.click());await p.waitForTimeout(8000);
for(const n of names.length?names:Object.keys(AT)){const a=AT[n]??n.split(',').map(Number);await p.evaluate(([x,z,h])=>{Object.assign(window.game.ctx.ride,{x,z,heading:h,speed:0})},a);await p.waitForTimeout(4000);
const o=await p.evaluate(()=>{const r=window.game.ctx.ride;return[r.x.toFixed(1),r.z.toFixed(1),r.heading.toFixed(2)].join()});console.log(n,o);await sharp(await p.screenshot()).jpeg({quality:92}).toFile(`${dir}/${n}.jpg`)}
await b.close();
