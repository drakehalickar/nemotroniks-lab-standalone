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
  return {map,id,p,v:[0,0],sources,hidden,motor,h:arr(16),t:0,E:60,spent:0,gain:0,hits:0,path:0,cost:0}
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
  let cost=Math.min(s.E,dt*(1+(m[0]**2+m[1]**2)))
  s.spent+=cost;s.E-=cost;s.cost=cost
  const old=s.p.slice(),e=Math.exp(-4*dt)
  for(let i=0;i<2;i++){
   s.p[i]+=m[i]*dt+(s.v[i]-m[i])*(1-e)/4
   s.v[i]=m[i]+(s.v[i]-m[i])*e
   if(Math.abs(s.p[i])>1){s.p[i]=clip(s.p[i]);s.v[i]=0}
  }
  s.t++;s.path+=distance(s.p,old)
 }
 const drift=s=>Math.sqrt(s.motor.flat().reduce((v,l)=>v+(l.v-l.initial)**2,0)/32)
 function metrics(s){
  let {id,map,hits,gain,E,spent,path,t}=s
  return {id,map,hits,gain,E,spent,path,seconds:t*dt,alive:E>0,drift:drift(s)}
 }
 function gauss(r){
  let u=0,v=0
  while(u===0)u=r()
  while(v===0)v=r()
  return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)
 }
 // Снимок наследуемых весов: 80 входных, 48 рекуррентных, 32 моторных = 160 генов.
 // Моторные веса берутся текущие (после обучения за поколение), след z не наследуется.
 function genome(s){
  return {
   hidden:s.hidden.map(h=>({input:h.input.slice(),rec:h.rec.map(e=>[e[0],e[1]])})),
   motor:s.motor.map(row=>row.map(l=>l.v))
  }
 }
 function inherit(g,r,rate,sigma){
  const mut=rate>0?()=>r()<rate?gauss(r)*sigma:0:()=>0
  return {
   hidden:g.hidden.map(h=>({input:h.input.map(x=>clip(x+mut(),2)),rec:h.rec.map(([i,w])=>[i,clip(w+mut(),.5)])})),
   motor:g.motor.map(row=>row.map(v=>clip(v+mut(),.9)))
  }
 }
 function fromGenome(g){
  return {hidden:g.hidden,motor:g.motor.map(row=>row.map(v=>({v,initial:v,z:0}))),h:arr(16),v:[0,0],t:0,E:60,spent:0,gain:0,hits:0,path:0,cost:0}
 }
 return {make,controller,world,metrics,rng,dt,genome,inherit,fromGenome,gauss}
})()
if(typeof module!=="undefined")module.exports=Lab
