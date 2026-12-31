'use strict'
const BodyLab=(()=>{
 const dt=.02,N=24,arr=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i)),clip=(v,l=1)=>Math.max(-l,Math.min(l,v))
 function rng(s){return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
 function make(seed=42,eta=.0003,drag=1.6){
  let r=rng(seed),signed=()=>2*r()-1,angle=r()*Math.PI*2
  const links=arr(N,i=>{
   let used=new Set([i])
   return arr(5,()=>{
    let j;do j=Math.floor(r()*N);while(used.has(j))
    used.add(j)
    let w=.98*signed()
    return {j,w,start:w,d:1+Math.floor(r()*5)}
   })
  })
  return {seed,eta,drag,t:0,p:[0,0],v:[.32*Math.cos(angle),.32*Math.sin(angle)],contact:[0,0],links,
   input:arr(N,()=>[Math.floor(6*r()),signed()*1.5]),output:arr(2,()=>arr(N,()=>signed()*.52)),
   past:arr(5,()=>arr(N)),path:0,effort:0,kin:0,hits:0}
 }
 function move(s,m,h=dt){
  const e=Math.exp(-s.drag*h),old=s.p.slice()
  for(let k=0;k<2;k++){
   let v0=s.v[k],vInf=3*m[k]/s.drag
   s.p[k]+=vInf*h+(v0-vInf)*(1-e)/s.drag
   s.v[k]=vInf+(v0-vInf)*e
   s.contact[k]=0
   if(Math.abs(s.p[k])>=1){
    s.contact[k]=Math.sign(s.p[k]);s.hits++
    s.p[k]=s.contact[k];s.v[k]*=-.45
   }
  }
  s.path+=dist(old,s.p)
  s.effort+=h*(m[0]**2+m[1]**2)
  s.kin+=h*(s.v[0]**2+s.v[1]**2)/2
 }
 function kick(s){s.v[0]=clip(s.v[0]+.38,3);s.v[1]=clip(s.v[1]-.26,3)}
 function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
 function step(s,{freeze=false,open=false,passive=false,short=false,replay=null}={}){
  const sense=[...s.p,...s.v,...s.contact],x=replay||sense
  const y=s.links.map((row,i)=>{
   let [k,w]=s.input[i],v=x[k]*w
   for(let l of row)v+=l.w*s.past[short?0:l.d-1][l.j]
   return .7*s.past[0][i]+.3*Math.tanh(v)
  })
  if(!freeze)for(let i=0;i<N;i++)for(let l of s.links[i]){
   let pre=s.past[short?0:l.d-1][l.j],post=y[i]
   l.w=clip(l.w+s.eta*(post*(pre-post*l.w)-.04*(l.w-l.start)),1.25)
  }
  s.past.pop();s.past.unshift(y)
  const command=s.output.map(row=>Math.tanh(row.reduce((a,w,j)=>a+w*y[j],0)))
  let applied=open||passive?[0,0]:command
  move(s,applied);s.t++
  return {sense,command,applied,p:s.p.slice()}
 }
 function drift(s){
  return Math.sqrt(s.links.flat().reduce((v,l)=>v+(l.w-l.start)**2,0)/120)
 }
 function rhythm(frames){
  let x=frames.slice(-500).map(v=>v.applied[0]),u=x.reduce((a,b)=>a+b)/x.length
  let crossings=[]
  for(let i=1;i<x.length;i++)if(x[i-1]<u&&x[i]>=u)crossings.push(i)
  if(crossings.length<4||Math.max(...x)-Math.min(...x)<.1)return null
  let periods=crossings.slice(1).map((t,i)=>(t-crossings[i])*dt),mean=periods.reduce((a,b)=>a+b)/periods.length
  return {Hz:1/mean,cv:Math.sqrt(periods.reduce((a,b)=>a+(b-mean)**2,0)/periods.length)/mean}
 }
 const modes=['live','fixed','off','replay','short']
 function experiment(seed,kind,eta=.0003,drag=1.6){
  let s=make(seed,eta,drag),frames=[],cfg={freeze:kind==='fixed',open:kind==='off',short:kind==='short'}
  for(let i=0;i<1000;i++)frames.push(step(s,cfg))
  const control=structuredClone(s),pushed=structuredClone(s)
  kick(pushed)
  let peak=0,end=0,motorDelta=0
  for(let i=0;i<250;i++){
   const opt={...cfg,freeze:true},a=step(control,opt)
   let b=step(pushed,kind==='replay'?{...opt,replay:a.sense}:opt)
   end=dist(a.p,b.p);peak=Math.max(peak,end);motorDelta+=dist(a.command,b.command)/250
  }
  return {seed,kind,path:s.path,effort:s.effort,meanK:s.kin/20,hits:s.hits,drift:drift(s),rhythm:rhythm(frames),peak,end,motorDelta}
 }
 return {make,move,step,kick,drift,rhythm,experiment,modes,dt}
})()
if(typeof module!=='undefined')module.exports=BodyLab

