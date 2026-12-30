// contact sheet. node tools/sheet.mjs out cols w h files…
import sharp from 'sharp';const[,,out,n,w,h,...f]=process.argv;const N=+n,W=+w,H=+h;
const c=await Promise.all(f.map(async(x,i)=>({input:await sharp(x).resize(W,H,{fit:'cover'}).toBuffer(),left:i%N*(W+4),top:(i/N|0)*(H+4)})));
await sharp({create:{width:N*(W+4),height:Math.ceil(f.length/N)*(H+4),channels:3,background:'#fff'}}).composite(c).jpeg({quality:88}).toFile(out);
