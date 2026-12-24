import fs from "fs";import { MeshoptDecoder } from "../../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js";await MeshoptDecoder.ready;
import { unpack, solver, BONES, B } from "../../src/parts/people/rig.ts";
const raw=fs.readFileSync("../../public/people/people.bin");const kit=unpack(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
const clips=Object.fromEntries(kit.clips.map(c=>[c.name,c]));const rig=solver(kit.parents,clips.idleF1);rig.prime(kit.cast[0]);
const meta=[];
for(const c of kit.cast){const m=kit.mesh(c.lods[0]);fs.writeFileSync(`raw/${c.name}.v`,new Uint8Array(m.words.buffer));fs.writeFileSync(`raw/${c.name}.i`,new Uint8Array(m.index.buffer));
const F=c.female||c.child;const P=(o)=>({cast:c,x:0,y:0,z:0,yaw:0,size:1,b:null,pb:0,mix:0,arms:null,pArms:0,armsMix:0,armsSide:0,look:0,nod:0,lean:0,bob:0,seat:null,kerb:0,knees:0,slump:0,tilt:0,up:0,perch:null,reach:[],pa:0,...o});
const poses={idle:P({a:clips[F?"idleF1":"idleM1"]}),flat:P({a:clips.idleF1})};
for(let i=0;i<4;i++){poses["walk"+i]=P({a:clips[F?"walkF1":"walkM2"],pa:i/4});poses["run"+i]=P({a:clips.runF,pa:i/4,lean:.1})}
const s=c.rest[1]/.92;poses.sit=P({a:clips[F?"sitF1":"sitM1"],perch:{hip:[0,.6*s,0],back:-.05,feet:[[.1,.1,.42*s],[-.1,.1,.42*s]]},reach:[{side:1,x:.25,y:.95*s,z:.4*s,w:1},{side:-1,x:-.25,y:.95*s,z:.4*s,w:1}]});
poses.wave=P({a:clips.idleM1,arms:clips.wave,pArms:.4,armsMix:1,armsSide:-1});poses.phone=P({a:clips[F?"textF":"textM"]});
const out={};for(const[k,p]of Object.entries(poses)){const j=new Float32Array(BONES*12);rig.solve(p,j,0);out[k]=[...j].map(v=>+v.toFixed(6))}
const {bind,lods,straps,sling,...rest}=c;meta.push({...rest,bind:[...bind],poses:out})}
fs.writeFileSync("raw/meta.json",JSON.stringify(meta));
