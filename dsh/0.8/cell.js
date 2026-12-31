'use strict'
// Одна адаптивная сеть (клетка). Входы:
// [own, aux, x, y, vx, vy, e, recv]
// own  — собственный частичный сенсор (одна из координат еды),
// aux  — второй прямой сенсор (только у одиночной полной клетки),
// x,y  — положение тела, vx,vy — скорость, e — заряд, recv — принятый сигнал.
const Lab=(()=>{
 const arr=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i)),clip=(x,a=1)=>Math.max(-a,Math.min(a,x)),dt=.05
 function rng(s){return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}}
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const IN=8
 const HIDDEN=16
 function make(seed,hidden=HIDDEN){
  let r=rng(seed),w=()=>2*r()-1
  const hiddenLayer=arr(hidden,()=>({input:arr(IN,w),rec:arr(3,()=>[Math.floor(r()*hidden),w()*.32])}))
  const motor=arr(2,()=>arr(hidden,()=>{const v=w()*.15;return {v,initial:v,z:0}}))
  const sig=arr(hidden,()=>{const v=w()*.15;return {v,initial:v,z:0}})
  // Прямые вход→выход связи (как дендриты, идущие мимо скрытого слоя):
  // дают сырому сенсору дойти до сигнала и до мотора без обязательной перекодировки.
  const directMotor=arr(2,()=>arr(IN,()=>w()*.5))
  const directSig=arr(IN,()=>w()*.5)
  return {hidden:hiddenLayer,motor,sig,directMotor,directSig,h:arr(hidden)}
 }
 // Возвращает моторную команду [mx,my] и сырой скалярный сигнал sig.
 function controller(s,x){
  s.h=s.hidden.map(({input,rec},j)=>{
   let v=0
   for(let i=0;i<IN;i++)v+=input[i]*x[i]
   for(const [i,w] of rec)v+=w*s.h[i]
   return .35*s.h[j]+.65*Math.tanh(v)
  })
  const m=s.motor.map((row,k)=>{
   let v=s.directMotor[k].reduce((a,d,i)=>a+d*x[i],0)
   for(let j=0;j<row.length;j++)v+=row[j].v*s.h[j]
   return Math.tanh(v)
  })
  let sv=s.directSig.reduce((a,d,i)=>a+d*x[i],0)
  for(let j=0;j<s.sig.length;j++)sv+=s.sig[j].v*s.h[j]
  const sig=Math.tanh(sv)
  return {m,sig}
 }
 // Движение и расход. base — расход в покое / dt (1.6 -> 0.08 за такт).
 function world(s,m,base=1.6){
  const cost=Math.min(s.E,dt*(base+m[0]**2+m[1]**2))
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
 // Геном: входные (IN*H), рекуррентные (3*H), моторные (2*H), сигнальные (H).
 function genome(s){
  return {
   hidden:s.hidden.map(h=>({input:h.input.slice(),rec:h.rec.map(e=>[e[0],e[1]])})),
   motor:s.motor.map(row=>row.map(l=>l.v)),
   sig:s.sig.map(l=>l.v),
   directMotor:s.directMotor.map(row=>row.slice()),
   directSig:s.directSig.slice()
  }
 }
 function inherit(g,r,rate,sigma){
  const mut=rate>0?()=>r()<rate?gauss(r)*sigma:0:()=>0
  return {
   hidden:g.hidden.map(h=>({input:h.input.map(x=>clip(x+mut(),2)),rec:h.rec.map(([i,w])=>[i,clip(w+mut(),.5)])})),
   motor:g.motor.map(row=>row.map(v=>clip(v+mut(),.9))),
   sig:g.sig.map(v=>clip(v+mut(),.9)),
   directMotor:g.directMotor.map(row=>row.map(x=>clip(x+mut(),.9))),
   directSig:g.directSig.map(x=>clip(x+mut(),.9))
  }
 }
 // Создаёт состояние сети из генома (глубокие копии).
 function fromGenome(g){
  return {
   hidden:g.hidden.map(h=>({input:h.input.slice(),rec:h.rec.map(e=>[e[0],e[1]])})),
   motor:g.motor.map(row=>row.map(v=>({v,initial:v,z:0}))),
   sig:g.sig.map(v=>({v,initial:v,z:0})),
   directMotor:g.directMotor.map(row=>row.slice()),
   directSig:g.directSig.slice(),
   h:arr(g.hidden.length)
  }
 }
 return {make,controller,world,metrics,rng,dt,genome,inherit,fromGenome,gauss,clip,distance,IN,HIDDEN}
})()
if(typeof module!=="undefined")module.exports=Lab
