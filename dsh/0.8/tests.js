'use strict'
const C=require('./core'),Lab=require('./cell'),a=require('node:assert/strict')
const BASE={genTicks:800,foodEvery:120,hidden:16,plastic:false,plasticSig:false,mutRate:.2,mutSigma:.12,eatR:.115}
// ---------- 1. Детерминизм и изоляция массивов ----------
function mk(){return C.make({...BASE,mode:'pair',link:true,plastic:true,hidden:8,gens:2,genTicks:60,foodEvery:30,colonies:4,seed:901,mutRate:.3,mutSigma:.1,eatR0:.5,eatR:.2})}
let s1=mk(),s2=mk()
while(!s1.done)C.tick(s1)
while(!s2.done)C.tick(s2)
a.equal(s1.gen,2);a.equal(s1.genLog.length,2)
a.deepEqual(s1.genLog,s2.genLog)
a.deepEqual(s1.colonies.map(col=>col.cells.map(c=>Lab.genome(c))),s2.colonies.map(col=>col.cells.map(c=>Lab.genome(c))))
a.equal(new Set(s1.colonies.flatMap(col=>col.cells.flatMap(c=>c.motor.flat()))).size,4*2*2*8)
a.equal(new Set(s1.colonies.flatMap(col=>col.cells.flatMap(c=>c.hidden))).size,4*2*8)
a.notEqual(s1.colonies[0].cells[0].hidden[0].input,s1.colonies[0].cells[1].hidden[0].input)
// ---------- 2. Частичное зрение: кто что видит ----------
let w=C.make({...BASE,mode:'pair',gens:1,genTicks:10,foodEvery:0,hidden:4,colonies:1,seed:1,eatR0:null})
let col=w.colonies[0]
col.food.p=[.31,-.72];col.cells[0].p=[0,0];col.cells[1].p=[0,0];col.cells[0].v=[0,0];col.cells[1].v=[0,0]
let x0=C.sensorInput(w.cfg,col.cells[0],col),x1=C.sensorInput(w.cfg,col.cells[1],col),x2=C.sensorInput({...w.cfg,mode:'single-full'},col.cells[0],col)
a.deepEqual(x0.slice(0,2),[.31,0]);a.deepEqual(x1.slice(0,2),[-.72,0]);a.deepEqual(x2.slice(0,2),[.31,-.72])
for(const x of [x0,x1,x2])a.equal(x.length,8)
// смена осей после swapAt
let w2=C.make({...BASE,mode:'pair',gens:1,genTicks:10,foodEvery:0,hidden:4,colonies:1,seed:1,eatR0:null,swapAt:5})
col=w2.colonies[0];col.food.p=[.31,-.72];col.t=5
a.equal(C.sensorInput(w2.cfg,col.cells[0],col)[0],-.72)
a.equal(C.sensorInput(w2.cfg,col.cells[1],col)[0],.31)
// одиночная частичная видит одну координату
let w3=C.make({...BASE,mode:'single-x',gens:1,genTicks:10,foodEvery:0,hidden:4,colonies:1,seed:1,eatR0:null})
col=w3.colonies[0];col.food.p=[.31,-.72];col.cells[0].p=[0,0];col.cells[0].v=[0,0]
a.deepEqual(C.sensorInput(w3.cfg,col.cells[0],col).slice(0,2),[.31,0])
// ---------- 3. Канал: сырой скаляр, снимок прошлого такта, отключаемый ----------
let ch=C.make({...BASE,mode:'pair',link:true,gens:1,genTicks:5,foodEvery:0,hidden:4,colonies:1,seed:2,eatR0:null})
col=ch.colonies[0]
col.cells[0].signal=.5;col.cells[1].signal=-.25
C.tick(ch)
a.equal(col.cells[0].recv,-.25);a.equal(col.cells[1].recv,.5)
let ch2=C.make({...BASE,mode:'pair',link:false,gens:1,genTicks:5,foodEvery:0,hidden:4,colonies:1,seed:2,eatR0:null})
col=ch2.colonies[0];col.cells[0].signal=.5;col.cells[1].signal=-.25
C.tick(ch2)
a.equal(col.cells[0].recv,0);a.equal(col.cells[1].recv,0)
// ---------- 4. Энергия, кормление, баланс ----------
function zeroGenome(hidden=16,seed=1){
 const g=Lab.genome(Lab.make(seed,hidden))
 g.hidden.forEach(h=>{h.input.fill(0);h.rec=h.rec.map(e=>[e[0],0])})
 g.motor.forEach(row=>row.fill(0));g.sig.fill(0)
 g.directMotor.forEach(row=>row.fill(0));g.directSig.fill(0)
 return g
}
const zg=zeroGenome(4)
let e=C.make({...BASE,mode:'single-full',gens:1,genTicks:10,foodEvery:0,hidden:4,colonies:1,seed:3,eatR0:null})
col=e.colonies[0];let cell=col.cells[0]
cell.hidden=zg.hidden.map(h=>({input:h.input.slice(),rec:h.rec.map(v=>[v[0],v[1]])}))
cell.motor=zg.motor.map(row=>row.map(v=>({v,initial:v,z:0})))
cell.sig=zg.sig.map(v=>({v,initial:v,z:0}))
cell.directMotor=zg.directMotor.map(row=>row.slice());cell.directSig=zg.directSig.slice();cell.h=[0,0,0,0]
cell.p=[0,0];col.food.p=[.8,.8]
C.tick(e)
a(Math.abs(cell.spent-.05*(1.6))<1e-12);a.equal(cell.hits,0)
a(Math.abs(cell.E-(60-cell.spent))<1e-9)
// кормление: поле кормит в радиусе, заряд не выше 100
let f=C.make({...BASE,mode:'single-full',gens:1,genTicks:10,foodEvery:0,hidden:4,colonies:1,seed:4,eatR0:null})
col=f.colonies[0];cell=col.cells[0];cell.p=col.food.p.slice();cell.E=100
C.tick(f)
a.equal(cell.hits,1);a(Math.abs(cell.E-100)<1e-9);a(Math.abs(cell.gain-cell.spent)<1e-9)
a(cell.cost<=0.1+1e-12)
// гибель при нуле
let d=C.make({...BASE,mode:'single-full',gens:1,genTicks:10,foodEvery:0,hidden:4,colonies:1,seed:5,eatR0:null})
col=d.colonies[0];cell=col.cells[0];cell.E=.001;cell.p=[0,0];col.food.p=[.9,.9]
C.tick(d)
a.equal(cell.E,0);a.equal(cell.hits,0)
// баланс на длинном прогоне
let bal=C.make({...BASE,mode:'pair',link:true,plastic:true,gens:3,genTicks:200,foodEvery:50,hidden:8,colonies:6,seed:6,eatR0:.4,eatR:.1})
while(!bal.done)C.tick(bal)
for(const r of bal.genLog)a(Math.abs(r.residual)<1e-7)
a(Math.abs(bal.genLog.at(-1).residual)<1e-7)
// ---------- 5. Пластичность: с подкреплением веса меняются, без — нет ----------
function plast(flag,hidden=4,seed=7){
 const p=C.make({...BASE,mode:'single-full',gens:1,genTicks:20,foodEvery:0,hidden,colonies:1,seed,plastic:flag,eta:.055,eatR0:null})
 const c=p.colonies[0].cells[0],co=p.colonies[0]
 c.p=co.food.p.slice();c.E=60
 const beforeV=c.motor.map(row=>row.map(l=>l.v)),beforeS=c.sig.map(l=>l.v)
 C.tick(p)
 return {changed:c.motor.some((row,k)=>row.some((l,j)=>l.v!==beforeV[k][j])),sigChanged:c.sig.some((l,j)=>l.v!==beforeS[j]),c,p}
}
const pl=plast(true),fz=plast(false)
a.equal(pl.changed,true)
a.equal(pl.sigChanged,false) // сигнальные веса по умолчанию обучаются только отбором
a.equal(fz.changed,false);a.equal(fz.sigChanged,false)
// ---------- 6. Отбор: элита копируется, потомки мутируют ----------
let sel=C.make({...BASE,mode:'single-x',gens:2,genTicks:40,foodEvery:0,hidden:4,colonies:6,seed:8,mutRate:1,mutSigma:.1,eliteFrac:.2,parentFrac:.5,eatR0:null})
for(let i=0;i<39;i++)C.tick(sel)
const ranked=sel.colonies.slice().sort((u,v)=>C.colonyFitness(v)-C.colonyFitness(u)||u.idx-v.idx)
const before=ranked.map(col=>col.cells.map(c=>Lab.genome(c)))
a.equal(sel.t,39)
C.breed(sel)
a.equal(sel.gen,2);a.equal(sel.genLog.length,1)
const elite=Math.max(1,Math.ceil(6*.2))
a.equal(sel.colonies.filter(c=>c.elite).length,elite)
for(let k=0;k<elite;k++)a.deepEqual(sel.colonies[k].cells.map(c=>Lab.genome(c)),before[k])
let mutated=0
for(let k=elite;k<6;k++){
 const g=sel.colonies[k].cells.map(c=>Lab.genome(c))
 const same=before.some(pg=>JSON.stringify(pg)===JSON.stringify(g))
 if(!same)mutated++
}
a(mutated>0)
// ---------- 7. Ручной навигатор: механизм канала работает ----------
function designPair(){
 const g0=zeroGenome(16,1),g1=zeroGenome(16,2)
 // клетка 0: own = food_x; x = own-x, y = recv-y, сигнал = tanh(0.5*own)
 g0.directMotor[0][0]=1.2;g0.directMotor[0][2]=-1.2
 g0.directMotor[1][7]=2.4;g0.directMotor[1][3]=-1.2
 g0.directSig[0]=.5
 // клетка 1: own = food_y; y = own-y, x = recv-x, сигнал = tanh(0.5*own)
 g1.directMotor[1][0]=1.2;g1.directMotor[1][3]=-1.2
 g1.directMotor[0][7]=2.4;g1.directMotor[0][2]=-1.2
 g1.directSig[0]=.5
 return [g0,g1]
}
const pairGen=designPair()
const RUN={...BASE,mode:'pair',gens:1,genTicks:1200,foodEvery:120,hidden:16,plastic:false,eatR0:null}
const rOn=C.testRun({...RUN,link:true},[pairGen],5001),rOff=C.testRun({...RUN,link:false},[pairGen],5001)
const rOn2=C.testRun({...RUN,link:true},[pairGen],5001)
a.deepEqual(rOn,rOn2)
a(rOn.fedTicks/rOn.cells>600)
a(rOn.fedTicks>2*(rOff.fedTicks||1))
console.log('designed pair: on',rOn.fedTicks,'off',rOff.fedTicks,'cells',rOn.cells)
// одиночная полная копия той же идеи
const full=zeroGenome(16,3)
full.directMotor[0][0]=1.2;full.directMotor[0][2]=-1.2;full.directMotor[1][1]=1.2;full.directMotor[1][3]=-1.2
const rFull=C.testRun({...RUN,mode:'single-full'},[[full]],5001)
a(rFull.fedTicks>600)
console.log('designed full:',rFull.fedTicks)
// ---------- 8. testRun и lifetime: без отбора, детерминизм ----------
const lifeCfg={...BASE,mode:'pair',gens:Infinity,foodEvery:100,hidden:16,plastic:false,swapAt:200}
const life1=C.lifetime(lifeCfg,[pairGen],5001),life2=C.lifetime(lifeCfg,[pairGen],5001)
while(!life1.done&&life1.total<600)C.tick(life1)
while(!life2.done&&life2.total<600)C.tick(life2)
a.deepEqual(C.report(life1),C.report(life2))
a.equal(life1.genLog.length,0)
console.log('PASS', 'designed pair on/off', rOn.fedTicks, rOff.fedTicks, 'full', rFull.fedTicks)
