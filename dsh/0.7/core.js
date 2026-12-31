'use strict'
const Colony=(()=>{
 const C=typeof module==='undefined'?Lab:require('./cell')
 const array=(n,f)=>Array.from({length:n},(_,i)=>f(i)),sum=(a,f)=>a.reduce((v,x)=>v+f(x),0)
 const dist=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2
 const GENERATION=800,E0=60
 function grid(items,size){
  let buckets=new Map(),key=x=>Math.floor((x+1)/size)
  for(let v of items){
   let k=key(v.p[0])*100+key(v.p[1])
   if(!buckets.has(k))buckets.set(k,[])
   buckets.get(k).push(v)
  }
  return p=>{
   let k=key(p[0])*100+key(p[1]),out=[]
   for(let i=-100;i<=100;i+=100)for(let j=-1;j<=1;j++){
    let b=buckets.get(k+i+j);if(b)out.push(...b)
   }
   return out
  }
 }
 function make(n=32,seed=901,link=true,plastic=true,evolve=true,opts={}){
  let genTicks=opts.genTicks??GENERATION,maxGen=evolve?(opts.maxGen??10):1
  let r=C.rng(seed),point=()=>[1.86*r()-.93,1.86*r()-.93]
  let food=array(48,i=>({i,p:point(),ready:0,used:0}))
  let cells=array(n,i=>{
   let a=C.make(seed,21);delete a.sources
   return {...a,i,p:point(),m:[0,0],signal:0,peer:null,activity:0,gen:1,parent:null,elite:false,age:0,fitness:0}
  })
  return {n,seed,link,plastic,evolve,genTicks,maxGen,
   mutRate:opts.mutRate??.15,mutSigma:opts.mutSigma??.1,eliteFrac:opts.eliteFrac??.2,parentFrac:opts.parentFrac??.5,
   food,near:grid(food,.55),cells,t:0,total:0,gen:1,genLog:[],done:false,
   updates:0,plasticSteps:0,signals:0,pairs:0,groups:0,checks:0}
 }
 function contacts(cells){
  const near=grid(cells,.18),parent=new Map(cells.map(c=>[c,c])),pairs=[],members=[]
  function root(v){while(parent.get(v)!==v)v=parent.get(v);return v}
  let checks=0
  for(let c of cells){
   let best=null,d=.18**2
   for(let a of near(c.p))if(a!==c){
    checks++
    let q=dist(a.p,c.p)
    if(q<=d&&(!best||q<d||a.i<best.i)){best=a;d=q}
    if(a.i>c.i&&q<=.06**2){members.push(c);pairs.push([c.i,a.i]);parent.set(root(a),root(c))}
   }
   c.peer=best?.i??null;c.signal=best?(best.E-c.E)/100:0
  }
  return {checks,pairs,groups:new Set(members.map(root)).size}
 }
 const fitness=a=>(a.age||0)+a.gain
 function tick(s){
  if(s.done)return
  const living=s.cells.filter(c=>c.E>0),g=contacts(living)
  s.checks+=g.checks;s.pairs+=g.pairs.length;s.groups+=g.groups
  const claims=new Map()
  for(let a of living){
   a.age++
   let closest=null,d=.55**2
   for(let b of s.near(a.p))if(b.ready<=s.t){
    let q=dist(b.p,a.p)
    if(q<=d&&(!closest||q<d||b.i<closest.i)){closest=b;d=q}
   }
   const u=closest?closest.p.map((x,k)=>(x-a.p[k])/(Math.sqrt(d)||1)):[0,0]
   if(s.link&&a.peer!==null)s.signals++
   a.before=a.E
   a.m=C.controller(a,[...u,...a.v,(a.E-50)/100+(s.link ? .5*a.signal : 0)])
   a.activity+=Math.hypot(...a.m);s.updates++
   C.world(a,a.m)
   if(a.E>0)for(let b of s.near(a.p))if(b.ready<=s.t){
    let q=dist(a.p,b.p),old=claims.get(b)
    if(q<=.115**2&&(!old||q<old.q))claims.set(b,{q,a})
   }
  }
  for(let [b,{a}] of claims){
   let v=Math.min(24,100-a.E)
   if(v>0){b.ready=s.t+161;b.used+=v;a.E+=v;a.gain+=v;a.hits++}
  }
  for(let a of living){
   if(s.plastic)s.plasticSteps++
   for(let k=0;k<2;k++)for(let j=0;j<16;j++){
    let l=a.motor[k][j]
    l.z=.94*l.z+.06*a.h[j]*a.m[k]
    if(s.plastic)l.v=Math.max(-.9,Math.min(.9,l.v+.055*(a.E-a.before)/24*l.z))
   }
  }
  s.t++;s.total++
  if(s.t>=s.genTicks){
   if(s.evolve&&s.gen<s.maxGen)breed(s)
   else{
    s.done=true
    for(let a of s.cells)a.fitness=fitness(a)
    s.genLog.push(report(s))
   }
  }
 }
 // Конец поколения: фитнес = прожитые такты + собранная энергия.
 // Лучшие eliteFrac копируются без мутаций, остальные — потомки случайных
 // родителей из верхней parentFrac с мутацией каждого гена (шанс mutRate, sigma mutSigma).
 function breed(s){
  for(let a of s.cells)a.fitness=fitness(a)
  s.genLog.push(report(s))
  const N=s.cells.length
  const ranked=s.cells.slice().sort((a,b)=>b.fitness-a.fitness||a.i-b.i)
  const rng=C.rng((s.seed*1000003+s.gen*7919)>>>0)
  const elite=Math.min(N,Math.max(1,Math.ceil(N*s.eliteFrac)))
  const pool=Math.min(N,Math.max(1,Math.ceil(N*s.parentFrac),elite))
  const parents=ranked.slice(0,pool)
  const point=()=>[1.86*rng()-.93,1.86*rng()-.93]
  const next=[]
  for(let k=0;k<N;k++){
   let par,isElite=k<elite,g
   if(isElite){par=ranked[k];g=C.genome(par)}
   else{par=parents[Math.floor(rng()*parents.length)];g=C.inherit(C.genome(par),rng,s.mutRate,s.mutSigma)}
   const a=C.fromGenome(g)
   next.push({...a,map:s.seed,id:21,i:k,p:point(),m:[0,0],signal:0,peer:null,activity:0,gen:s.gen+1,parent:par.i,elite:isElite,age:0,fitness:0})
  }
  s.cells=next
  for(let b of s.food){b.ready=0;b.used=0}
  s.gen++;s.t=0;s.updates=0;s.plasticSteps=0;s.signals=0;s.pairs=0;s.groups=0;s.checks=0
 }
 function report(s){
  let c=s.cells,agg=f=>sum(c,f),T=s.genTicks||GENERATION,mean=agg(a=>a.activity/T)/s.n
  let gain=agg(a=>a.gain),spent=agg(a=>a.spent),E=agg(a=>a.E)
  return {gen:s.gen,total:s.total,n:s.n,seed:s.seed,link:s.link,plastic:s.plastic,t:s.t,alive:c.filter(a=>a.E>0).length,
  gain,spent,E,residual:E0*s.n+gain-spent-E,hits:agg(a=>a.hits),pairs:s.pairs/(s.t||1),groups:s.groups/(s.t||1),
  sd:Math.sqrt(agg(a=>(a.activity/T-mean)**2)/s.n),drift:agg(a=>C.metrics(a).drift)/s.n,
  meanAge:agg(a=>a.age)/s.n,best:Math.max(0,...c.map(fitness)),
  neurons:16*s.n,connections:160*s.n,activations:s.updates*16,weightUpdates:s.plasticSteps*32,signals:s.signals,checks:s.checks}
 }
 const plan=(seed=901)=>[1,8,32,64].flatMap(n=>[seed,seed+1,seed+2].flatMap(k=>[false,true].flatMap(p=>[false,true].map(l=>[n,k,l,p]))))
 function summary(rows){
  let groups=new Map()
  for(let r of rows){
   let k=[r.n,r.link,r.plastic].join('/')
   if(!groups.has(k))groups.set(k,[])
   groups.get(k).push(r)
  }
  return [...groups.values()].map(g=>({n:g[0].n,link:g[0].link,plastic:g[0].plastic,count:g.length,...Object.fromEntries(['alive','gain','spent','E','pairs','groups','sd','drift','meanAge','best','ms'].map(k=>[k,sum(g,r=>r[k]||0)/g.length]))}))
 }
 return {make,tick,contacts,report,plan,summary,breed,fitness}
})()
if(typeof module!=='undefined')module.exports=Colony
