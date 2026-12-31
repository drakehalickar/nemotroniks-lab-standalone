'use strict'
// TM-LAB 0.8 «Коллектив»: несколько сетей в одном мире, у каждой — частичное зрение.
// Координата еды — глобальная, положение клетки — собственное (проприоцепция).
// Сеть i видит только свою координату: клетка 0 — x еды, клетка 1 — y еды.
// Сырой канал: каждая сеть выдаёт скаляр sig в (-1,1), получает среднее сигналов
// остальных живых сетей своей колонии. Никакой заранее заданной семантики нет.
const Colony=(()=>{
 const C=typeof module==='undefined'?Lab:require('./cell')
 const array=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i)),sum=(a,f)=>a.reduce((v,x)=>v+f(x),0)
 const dist2=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2
 const GENTICKS=800,E0=60,FEED=.6,EAT_R=.115
 const MODES={pair:2,'single-full':1,'single-x':1,'single-y':1}
 const ETA=.055
 function envFor(seed,gen){return C.rng((seed*1000003+gen*7919)>>>0)}
 const envPoint=r=>[1.66*r()-.83,1.66*r()-.83]
 function makeCell(g,i,p,gen){
  const base=C.fromGenome(g)
  return {...base,i,p,gen,v:[0,0],E:E0,spent:0,gain:0,hits:0,path:0,age:0,m:[0,0],signal:0,recv:0,before:E0,cost:0}
 }
 function makeColony(cfg,genomes,gen,idx){
  const k=genomes.length,r=envFor(cfg.seed,gen)
  const food={p:envPoint(r)}
  const cells=genomes.map((g,i)=>makeCell(g,i,envPoint(r),gen))
  return {idx,gen,cells,food,envRng:r,t:0,genRng:null}
 }
 function initialGenomes(cfg,gen){
  const k=MODES[cfg.mode]??2
  return array(cfg.colonies,c=>array(k,i=>{
   const sd=(cfg.seed*2654435761+c*97+i*7919+gen*131)>>>0
   return C.genome(C.make(sd,cfg.hidden))
  }))
 }
 function make(cfg={}){
  const c={mode:'pair',colonies:16,seed:901,link:true,plastic:true,plasticSig:false,hidden:C.HIDDEN,gens:10,genTicks:GENTICKS,foodEvery:200,mutRate:.15,mutSigma:.1,eliteFrac:.2,parentFrac:.5,feed:FEED,eatR:EAT_R,eatR0:null,eatRGens:null,eta:ETA,swapAt:null,...cfg}
  c.k=MODES[c.mode]??2
  const gs=initialGenomes(c,1)
  const s={cfg:c,mode:c.mode,k:c.k,colonies:array(c.colonies,col=>makeColony(c,gs[col],1,col)),
   gen:1,gens:c.gens,t:0,total:0,genLog:[],done:false,checks:0,signals:0,fedTicks:0,updates:0,plasticSteps:0,activations:0,weightUpdates:0}
  s.colonies.forEach(col=>{col.cells.forEach(cell=>{cell.h=array(c.hidden)})})
  return s
 }
 // Частичное зрение: возвращает входной вектор сети для клетки cell колонии colony.
 function sensorInput(cfg,cell,col){
  const f=col.food.p,k=cfg.k
  let own=0,aux=0
  if(cfg.mode==='pair'){
   let axis=cell.i
   if(cfg.swapAt!==null&&col.t>=cfg.swapAt)axis=1-axis
   own=f[axis]
  }else if(cfg.mode==='single-full'){own=f[0];aux=f[1]}
  else if(cfg.mode==='single-x'){own=f[0]}
  else if(cfg.mode==='single-y'){own=f[1]}
  return [own,aux,cell.p[0],cell.p[1],cell.v[0],cell.v[1],(cell.E-50)/100,cell.recv]
 }
 function tick(s){
  if(s.done)return
  const cfg=s.cfg
  for(const col of s.colonies){
   const living=col.cells.filter(c=>c.E>0)
   // 1. принятые сигналы (снимок прошлого такта)
   for(const c of col.cells){
    c.recv=0
    if(cfg.link&&c.E>0&&living.length>1){
     let sum=0,cnt=0
     for(const o of living)if(o!==c){sum+=o.signal;cnt++}
     if(cnt)c.recv=sum/cnt
     s.signals+=cnt>0?1:0
    }
   }
   // 2. решения всех сетей по снимку до движения
   for(const c of living){
    const x=sensorInput(cfg,c,col)
    const out=C.controller(c,x)
    c.m=out.m;c.signal=out.sig;c.before=c.E
    c.age++;s.updates++;s.activations+=cfg.hidden
   }
   // 3. движение, расход
   for(const c of living)if(c.E>0)C.world(c,c.m,1.6)
   // 4. питание: еда — поле, кормит любую живую клетку в радиусе
   let r=cfg.eatR
   if(cfg.eatR0!==null&&s.gens!==Infinity)r=cfg.eatR0+(cfg.eatR-cfg.eatR0)*Math.min(1,(s.gen-1)/Math.max(1,(cfg.eatRGens??s.gens)-1))
   for(const c of living){
    if(c.E<=0)continue
    if(dist2(c.p,col.food.p)<=r*r){
     const add=Math.min(cfg.feed,100-c.E)
     if(add>0){c.E+=add;c.gain+=add}
     c.hits++;s.fedTicks++
    }
   }
   // 5. пластичность: подкрепление изменением заряда (мотор и сигнальный выход)
   for(const c of living){
    if(c.E<=0)continue
    const dE=c.E-c.before
    if(cfg.plastic){
     s.plasticSteps++;s.weightUpdates+=(cfg.plasticSig?3:2)*c.h.length
     for(let kk=0;kk<2;kk++)for(let j=0;j<c.h.length;j++){
      const l=c.motor[kk][j]
      l.z=.94*l.z+.06*c.h[j]*c.m[kk]
      l.v=C.clip(l.v+cfg.eta*dE/24*l.z,.9)
     }
     if(cfg.plasticSig)for(let j=0;j<c.h.length;j++){
      const l=c.sig[j]
      l.z=.94*l.z+.06*c.h[j]*c.signal
      l.v=C.clip(l.v+cfg.eta*dE/24*l.z,.9)
     }
    }else{
     for(let kk=0;kk<2;kk++)for(let j=0;j<c.h.length;j++)c.motor[kk][j].z=.94*c.motor[kk][j].z
     for(let j=0;j<c.h.length;j++)c.sig[j].z=.94*c.sig[j].z
    }
   }
   col.t++
   // 6. перенос еды
   if(cfg.foodEvery>0&&col.t%cfg.foodEvery===0)col.food.p=envPoint(col.envRng)
  }
  s.t++;s.total++
  const endGen=s.t>=cfg.genTicks
  if(endGen&&s.gens!==Infinity){
   if(s.gen<s.gens)breed(s)
   else finish(s)
  }
  // непрерывный режим: если все клетки всех колоний мертвы — конец
  if(s.gens===Infinity&&s.colonies.every(col=>col.cells.every(c=>c.E<=0))){s.done=true}
 }
 function colonyFitness(col){
  const n=col.cells.length
  if(!n)return 0
  // Способность = такты, проведённые на корме (энергия — стимул, но не мера сама по себе:
  // при заполненном запасе прирост прекращается, а кормление продолжается).
  return sum(col.cells,c=>c.hits)/n
 }
 function breed(s){
  const cfg=s.cfg
  for(const col of s.colonies){
   col.fitness=colonyFitness(col)
   for(const c of col.cells)c.fitness=c.hits
  }
  s.genLog.push(report(s))
  const P=s.colonies.length
  const ranked=s.colonies.slice().sort((a,b)=>b.fitness-a.fitness||a.idx-b.idx)
  const r=C.rng((cfg.seed*1000003+s.gen*7919+7777)>>>0)
  const elite=Math.min(P,Math.max(1,Math.ceil(P*cfg.eliteFrac)))
  const pool=Math.min(P,Math.max(1,Math.ceil(P*cfg.parentFrac),elite))
  const parents=ranked.slice(0,pool)
  const nextGen=s.gen+1
  const next=[]
  for(let idx=0;idx<P;idx++){
   let genomes,isElite
   if(idx<elite){
    isElite=true
    genomes=ranked[idx].cells.map(c=>C.genome(c))
   }else{
    isElite=false
    const par=parents[Math.floor(r()*parents.length)]
    genomes=par.cells.map(c=>C.inherit(C.genome(c),r,cfg.mutRate,cfg.mutSigma))
   }
   const col=makeColony(cfg,genomes,nextGen,idx)
   col.elite=isElite
   next.push(col)
  }
  s.colonies=next
  s.gen=nextGen;s.t=0
  for(const col of s.colonies)for(const c of col.cells)c.h=array(cfg.hidden)
 }
 function finish(s){
  s.done=true
  for(const col of s.colonies){col.fitness=colonyFitness(col);for(const c of col.cells)c.fitness=c.hits}
  s.genLog.push(report(s))
 }
 function report(s){
  const cfg=s.cfg,colonies=s.colonies
  const cells=colonies.flatMap(c=>c.cells)
  const alive=cells.filter(c=>c.E>0).length
  const gain=sum(cells,c=>c.gain),spent=sum(cells,c=>c.spent),E=sum(cells,c=>c.E)
  const n=cells.length||1
  const fedTicks=sum(cells,c=>c.hits)
  const fit=colonies.map(colonyFitness)
  const bestFit=Math.max(0,...fit)
  const mean=fit.reduce((a,b)=>a+b,0)/(fit.length||1)
  return {gen:s.gen,t:s.t,total:s.total,mode:cfg.mode,seed:cfg.seed,link:cfg.link,plastic:cfg.plastic,k:cfg.k,
   colonies:colonies.length,cells:cells.length,alive,gain,spent,E,residual:E0*n+gain-spent-E,
   fedTicks,meanFit:mean,bestFit,
   activations:s.activations,weightUpdates:s.weightUpdates,signals:s.signals,checks:s.checks,
  colonyFit:fit}
 }
 // Прогон заданных геномов (набор колоний) на одном свежем мире, без отбора.
 // genomesList: массив колоний, каждая — массив геномов клеток.
 function testRun(cfg,genomesList,seed){
  const s=make({...cfg,seed,gens:1,colonies:genomesList.length,eatR0:null})
  s.colonies.forEach((col,ci)=>{
   col.cells.forEach((c,ci2)=>{
    const g=genomesList[ci][ci2]
    c.hidden=g.hidden.map(h=>({input:h.input.slice(),rec:h.rec.map(e=>[e[0],e[1]])}))
    c.motor=g.motor.map(row=>row.map(v=>({v,initial:v,z:0})))
    c.sig=g.sig.map(v=>({v,initial:v,z:0}))
    c.directMotor=g.directMotor.map(row=>row.slice())
    c.directSig=g.directSig.slice()
    c.h=array(cfg.hidden)
   })
  })
  s.done=false;s.t=0;s.total=0;s.genLog=[]
  while(!s.done)tick(s)
  return s.genLog[0]
 }
 // Непрерывная жизнь без перезапуска: gens=Infinity, отбора и сброса нет.
 // Клетки живут, пока живы; конец — когда все погибли (или по внешнему лимиту тактов).
 function lifetime(cfg,genomesList,seed){
  const s=make({...cfg,seed,gens:Infinity,colonies:genomesList.length,eatR0:null})
  s.colonies.forEach((col,ci)=>{
   col.cells.forEach((c,ci2)=>{
    const g=genomesList[ci][ci2]
    c.hidden=g.hidden.map(h=>({input:h.input.slice(),rec:h.rec.map(e=>[e[0],e[1]])}))
    c.motor=g.motor.map(row=>row.map(v=>({v,initial:v,z:0})))
    c.sig=g.sig.map(v=>({v,initial:v,z:0}))
    c.directMotor=g.directMotor.map(row=>row.slice())
    c.directSig=g.directSig.slice()
    c.h=array(cfg.hidden)
   })
  })
  s.done=false;s.t=0;s.total=0;s.genLog=[]
  return s
 }
 return {make,tick,report,breed,finish,colonyFitness,envFor,testRun,lifetime,sensorInput}
})()
if(typeof module!=='undefined')module.exports=Colony
