// loudness of today's generated sounds: loudest 50 ms for single sounds, average for loops
import fs from 'fs'; const s=fs.readFileSync(process.argv[2],'utf8'); const a=s.indexOf('const DSP ='), b=s.indexOf('const Snd =');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k; const D=new Function('clamp','lerp',s.slice(a,b)+';return DSP(48000)')(clamp,lerp);
const db=v=>20*Math.log10(v+1e-9), o={}; const rm=(d,i,n)=>{let q=0;for(let j=i;j<i+n&&j<d.length;j++)q+=d[j]*d[j];return Math.sqrt(q/n)};
for(const n of ['pistol','smg','shotgun','rifle','sniper','street','tile','wood','metal','grass','wet','cash','coin','bag','cloth','thud','clang','rico','splash','crash','vault','thunder','horn','gull','dog','wail','magin','magout','bolt','pump','shell','click']){const d=D.run('',n,0)[0];let m=0;for(let i=0;i<d.length;i+=480)m=Math.max(m,rm(d,i,2400));o[n]=+db(m).toFixed(1)}
for(const n of ['hum','wash','wind','rain','sea','fount','crowd','engine','truck','tyre','heli','train','boat']){const d=D.run('loop',n)[0];o['~'+n]=+db(rm(d,0,d.length)).toFixed(1)}
fs.writeFileSync(process.argv[3],JSON.stringify(o));console.log(JSON.stringify(o));
