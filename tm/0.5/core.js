'use strict'
const Lab=(()=>{
 const arr=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i)),clip=(x,a=1)=>Math.max(-a,Math.min(a,x)),dt=.05
 function rng(s){return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}}
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 function make(map,id){
  let r=rng(map+5000),pos=()=>arr(2,()=>1.6*(r()-.5)),p=pos(),centers=[pos(),pos()]
  let sources=arr(6,i=>{
   let q
   for(let n=0;n<100;n++){
    q=map%2||n>70?pos():centers[i%2].map(x=>clip(x+.55*(r()-.5),.9))
    if(distance(p,q)>.21)break
   }
   return {p:q,ready:0}
  })
  r=rng(id);let w=()=>2*r()-1
  const hidden=arr(16,()=>({input:arr(5,w),rec:arr(3,()=>[Math.floor(r()*16),w()*.32])}))
  const motor=arr(2,()=>arr(16,()=>{let v=w()*.48;return {v,initial:v,z:0}}))
  return {map,id,p,v:[0,0],sources,hidden,motor,h:arr(16),t:0,E:60,spent:0,gain:0,hits:0,path:0}
 }
 function sense(s,dir='on'){
  let u=[0,0],d=Infinity
  for(let a of s.sources)if(a.ready<=s.t){
   let v=distance(a.p,s.p)
   if(v<d){d=v;u=a.p.map((x,k)=>(x-s.p[k])/(d||1))}
  }
  if(dir==='off')u=[0,0]
  if(dir==='reverse')u=[-u[0],-u[1]]
  if(dir==='rotated')u=[-u[1],u[0]]
  return [...u,...s.v,(s.E-50)/100]
 }
 function controller(s,x){
  s.h=s.hidden.map(({input,rec},j)=>{
   let v=0
   for(let i=0;i<5;i++)v+=input[i]*x[i]
   for(let [i,w] of rec)v+=w*s.h[i]
   return .35*s.h[j]+.65*Math.tanh(v)
  })
  return s.motor.map(row=>Math.tanh(row.reduce((a,l,j)=>a+l.v*s.h[j],0)))
 }
 function world(s,m){
  let cost=Math.min(s.E,dt*(3+2*(m[0]**2+m[1]**2)))
  s.spent+=cost;s.E-=cost
  const old=s.p.slice(),e=Math.exp(-4*dt)
  for(let i=0;i<2;i++){
   s.p[i]+=m[i]*dt+(s.v[i]-m[i])*(1-e)/4
   s.v[i]=m[i]+(s.v[i]-m[i])*e
   if(Math.abs(s.p[i])>1){s.p[i]=clip(s.p[i]);s.v[i]=0}
  }
  s.t++;s.path+=distance(s.p,old)
  if(s.E<=0)return
  for(let a of s.sources)if(a.ready<s.t&&distance(a.p,s.p)<=.115&&s.E<100){
   let g=Math.min(24,100-s.E)
   s.E+=g;s.gain+=g;s.hits++;a.ready=s.t+160
  }
 }
 function step(s,{dir='on',plastic=false,external=false}={}){
  if(s.E<=0||s.t>=800)return null
  let x=sense(s,dir),m=external?x.slice(0,2):controller(s,x),before=s.E
  world(s,m)
  let delta=s.E-before
  if(!external)for(let k=0;k<2;k++)for(let j=0;j<16;j++){
   let l=s.motor[k][j]
   l.z=.94*l.z+.06*s.h[j]*m[k]
   if(plastic)l.v=clip(l.v+.055*delta/24*l.z,.9)
  }
  return {x,m,delta}
 }
 const drift=s=>Math.sqrt(s.motor.flat().reduce((v,l)=>v+(l.v-l.initial)**2,0)/32)
 function metrics(s){
  let {id,map,hits,gain,E,spent,path,t}=s
  return {id,map,hits,gain,E,spent,path,seconds:t*dt,alive:E>0,drift:drift(s)}
 }
 function run(map,id,kind){
  const s=make(map,id),opt={dir:kind==='off'||kind==='plasticOff'?'off':kind==='reverse'?'reverse':kind==='rotated'?'rotated':'on',plastic:kind==='plastic'||kind==='plasticOff',external:kind==='external'}
  while(step(s,opt)){}
  return {...metrics(s),kind}
 }
 const maps=arr(12,i=>701+i)
 function search(){
  let train=arr(24,i=>arr(6,j=>run(101+j,i+1,'fixed')))
  let score=train.map(g=>g.reduce((v,r)=>v+r.gain,0))
  return {id:score.indexOf(Math.max(...score))+1,score,train}
 }
 function compare(map,id){
  return [...arr(4,i=>run(map,51+i,'random')),...['fixed','plastic','off','rotated','plasticOff','external','reverse'].map(k=>run(map,id,k))]
 }
 function summary(rows){
  return [...new Set(rows.map(r=>r.kind))].map(kind=>{
   let g=rows.filter(r=>r.kind===kind)
   return {kind,...Object.fromEntries(['hits','gain','E','seconds','path','spent','drift','alive'].map(k=>[k,g.reduce((a,r)=>a+Number(r[k]),0)/g.length]))}
  })
 }
 return {make,sense,step,world,metrics,run,search,compare,summary,maps,dt}
})()
if(typeof module!=='undefined')module.exports=Lab
