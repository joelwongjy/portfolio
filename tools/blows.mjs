// recorded blows and voices → public/sound/blows.flac + blows.json. node tools/blows.mjs <folder with c/<freesound id>.wav, dev.json, eval.json (FSD50K)>
import fs from 'fs';import{execFileSync as run}from'child_process';const D=process.argv[2],RATE=24000,CC='http://creativecommons.org/publicdomain/zero/1.0/';
// id: [most seconds, most takes, first take]. gap: silence that parts two takes
const SETS={oofM:{128227:[.8,9],221543:[.8,1],399626:[.8,1],256603:[.7,3],218895:[.6,5]},oofF:{242622:[.5,1],242623:[.5,1],252231:[.5,1]},yelpM:{68136:[.7,1],50924:[.5,1],319104:[.6,4,3],221543:[.8,1]},yelpF:{343948:[.7,1],343930:[.7,1],344056:[1,1]},
 gaspM:{344407:[.7,1],344417:[.7,1],344416:[.7,1],344415:[.8,1],171942:[.6,4],397982:[.5,1]},gaspF:{343878:[.6,1],232472:[.6,7],360469:[1,1],346213:[.8,3]},crowd:{333396:[1.1,1],333402:[1.1,1],333412:[2,1],324895:[1.3,3],353924:[1.2,1],349692:[1,1]},groan:{166124:[2,1]},
 laughM:{389640:[2,1],203719:[2,1],119459:[2,1]},laughF:{238638:[2,1],319346:[2,1],242686:[2,1]},hey:{156510:[.8,1],45603:[.9,1],45604:[.9,1]},
 trunk:{389665:[.5,1],133282:[.6,1],346692:[.6,1],369109:[.4,1],369114:[.4,1],369096:[.45,1],348243:[.4,1]},limb:{369123:[.25,1],369085:[.3,1],369138:[.25,1],405705:[.3,1]},wood:{349267:[.9,1],349268:[.8,1],349272:[.7,1]},tin:{414848:[1,1],369088:[.9,1],400866:[.6,5],13898:[.7,1],13862:[.7,1],13874:[.7,1]},plastic:{369106:[.6,1]},drag:{221650:[.75,4]}};
const HARD=new Set(['trunk','limb','wood','tin','plastic']),info={...JSON.parse(fs.readFileSync(D+'/dev.json')),...JSON.parse(fs.readFileSync(D+'/eval.json'))};
const out=[],map={},credit=[];let at=0;const push=x=>{out.push(x);at+=x.length},still=s=>push(new Float32Array(Math.round(s*RATE)));still(.1);
for(const[name,files]of Object.entries(SETS)){map[name]=[];for(const[id,[most,takes,first=0]]of Object.entries(files)){
  if(info[id].license!==CC)throw Error(id+' '+info[id].license);
  const b=run('ffmpeg',['-v','error','-i',`${D}/c/${id}.wav`,'-af',HARD.has(name)?'highpass=f=35':'highpass=f=90','-ac','1','-ar',''+RATE,'-f','f32le','-'],{maxBuffer:1e9}),d=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),W=RATE*.005|0,n=d.length/W|0,e=new Float32Array(n);let top=0;
  for(let i=0;i<n;i++){let s=0;for(let k=0;k<W;k++)s+=d[i*W+k]**2;e[i]=Math.sqrt(s/W);top=Math.max(top,e[i])}
  const drag=name==='drag',lim=top*(drag?.06:HARD.has(name)?.12:.1),gap=(HARD.has(name)?.25:drag?.12:/laugh|crowd|groan/.test(name)?.5:.14)/.005,runs=[];let a=-1,last=-1e9;
  for(let i=0;i<=n;i++){const on=i<n&&e[i]>lim;if(on){if(a<0)a=i;last=i}else if(a>=0&&(i===n||i-last>gap)){if((last-a)*.005>(HARD.has(name)?.005:.08))runs.push([a,last]);a=-1}}
  const pick=(drag?[[1.42,2.1],[3.65,4.45],[5.8,6.6],[8.1,9]].map(q=>q.map(v=>v/.005|0)):takes===1?[runs.sort((p,q)=>Math.max(...e.slice(q[0],q[1]+1))-Math.max(...e.slice(p[0],p[1]+1)))[0]]:runs).slice(first,first+takes);
  for(const[a,z]of pick){const s0=Math.max(0,a*W-(RATE*.004|0)),s1=Math.min(d.length,s0+Math.round(Math.min(most,(z-a)*.005+(HARD.has(name)?.3:.1))*RATE)),x=d.slice(s0,s1);
    // level: a hard blow by its peak, a voice by its loudest tenth of a second
    let g=0;if(HARD.has(name)){for(const v of x)g=Math.max(g,Math.abs(v));g=.85/g}else{let p=0,m=0;const w=RATE*.1|0;for(let i=0;i<x.length;i++){p+=x[i]**2;if(i>=w)p-=x[i-w]**2;m=Math.max(m,p)}g=.2/Math.sqrt(m/w);let q=0;for(const v of x)q=Math.max(q,Math.abs(v));g=Math.min(g,.95/q)}
    const fi=RATE*(drag?.05:.002),fo=RATE*Math.min(.12,x.length/RATE*.3);for(let i=0;i<x.length;i++)x[i]*=g*Math.min(1,i/fi)*Math.min(1,(x.length-1-i)/fo);map[name].push([+(at/RATE).toFixed(4),+(x.length/RATE).toFixed(3)]);push(x);still(.04)}
  credit.push(`blows.flac\t${name}\t${info[id].title.replace(/\s+/g,' ')}\t${info[id].uploader}\thttps://freesound.org/s/${id}/ (via FSD50K)\t${CC}`)}}
const all=new Float32Array(at);let o=0;for(const x of out){all.set(x,o);o+=x.length}fs.writeFileSync('/tmp/blows.f32',Buffer.from(all.buffer));run('ffmpeg',['-v','error','-y','-f','f32le','-ar',''+RATE,'-ac','1','-i','/tmp/blows.f32','-sample_fmt','s16','-compression_level','12','public/sound/blows.flac']);fs.writeFileSync('public/sound/blows.json',JSON.stringify(map));
const c='public/sound/CREDITS.tsv',old=fs.readFileSync(c,'utf8').split('\n').filter(l=>l&&!l.startsWith('blows.flac'));fs.writeFileSync(c,[...old,...credit].join('\n')+'\n');
console.log((at/RATE).toFixed(1)+' s',fs.statSync('public/sound/blows.flac').size,Object.entries(map).map(([k,v])=>k+' '+v.map(q=>q[1].toFixed(2)).join('/')).join('\n'));
