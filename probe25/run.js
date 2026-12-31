const L=require('./core'),A=require('node:assert/strict')
const D=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])),all={}
for(let seed of [42,43,44])for(let mode of ['live','fixed','zero','passive','freeze25'])for(let count of [0,1,2]){
 let s=L.make(seed),cmd=[0,0],path=0,ref,series=[]
 if(mode==='zero')s.v=[0,0]
 for(let i=0;i<=2500;i++){
 let t=i/50,w=s.links.flat().map(l=>l.w)
 if(i===1250)ref=w
 let r={t,p:s.p.slice(),v:s.v.slice(),speed:Math.hypot(...s.v),cmd,path,d:L.drift(s),dw:ref?D(ref,w)/Math.sqrt(120):0,hits:s.hits}
 series.push(r)
 if(count&&i===1250||count===2&&i===1500){L.kick(s);r.post=Math.hypot(...s.v)}
 if(i<2500){cmd=L.step(s,{open:mode==='passive',freeze:mode==='fixed'||mode==='freeze25'&&i>=1250}).command;path+=D(s.p,r.p)}
 }
 all[[seed,mode,count]]=series
}
A.equal(Object.keys(all).length,45)
for(const [key,series] of Object.entries(all)){
 A.equal(series.length,2501)
 A.ok(series.every(r=>Number.isFinite(r.speed+r.path+r.d)))
 console.log(key,series[1250].speed,series[1500].speed,series.at(-1).speed)
}
