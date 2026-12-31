'use strict'
// TM-LAB 0.8: протокол пилотного опыта «коллектив из частично зрячих сетей».
// Обучение: отбор колоний (особей-коллективов) + мутации; внутри жизни — пластичность моторных весов.
// Оценка: лучший геном колонии проверяется на 20 свежих мирах, которых не было при обучении.
const fs=require('fs'),C=require('./core'),Lab=require('./cell')
const GENS=+(process.env.GENS||100),P=+(process.env.COLLECTIVES||24)
const TRAIN_SEEDS=(process.env.SEEDS||'901,902,903,904,905').split(',').map(Number)
const TEST_SEEDS=Array.from({length:20},(_,i)=>5001+i)
const BASE={genTicks:800,foodEvery:120,plastic:true,plasticSig:false,mutRate:.2,mutSigma:.12,eatR0:.6,eatR:.115}
const CONDS=[
 {name:'pair-link',mode:'pair',hidden:16,link:true},
 {name:'pair-nolink',mode:'pair',hidden:16,link:false},
 {name:'single-full-16',mode:'single-full',hidden:16,link:false},
 {name:'single-full-32',mode:'single-full',hidden:32,link:false},
 {name:'single-x',mode:'single-x',hidden:16,link:false},
 {name:'single-y',mode:'single-y',hidden:16,link:false},
]
function train(cond,seed){
 const cfg={...BASE,mode:cond.mode,hidden:cond.hidden,link:cond.link,seed,gens:GENS,colonies:P}
 const t0=performance.now()
 const s=C.make(cfg)
 while(!s.done)C.tick(s)
 const ms=performance.now()-t0
 const ranked=s.colonies.slice().sort((a,b)=>C.colonyFitness(b)-C.colonyFitness(a)||a.idx-b.idx)
 const best=ranked[0]
 const genomes=best.cells.map(c=>Lab.genome(c))
 const last=s.genLog.at(-1)
 return {cfg,ms,genomes,last:
   {meanFit:last.meanFit,bestFit:last.bestFit,alive:last.alive,cells:last.cells,gain:last.gain,fedTicks:last.fedTicks,
    colonyFitBest:best.fitness,training:last}}
}
function evalVariant(cond,genomes,over,testSeeds=TEST_SEEDS){
 let fed=0,alive=0,gain=0,E=0,n=0,dist=0
 for(const seed of testSeeds){
  const cfg={...BASE,mode:cond.mode,hidden:cond.hidden,gens:1,eatR0:null,plasticSig:false,...over}
  const r=C.testRun(cfg,[genomes],seed)
  fed+=r.fedTicks;alive+=r.alive;gain+=r.gain;E+=r.E;n+=r.cells
 }
 return {fedPerCell:fed/n,alivePct:alive/n*100,gainPerCell:gain/n,EPerCell:E/n}
}
function variants(cond){
 const out=[]
 if(cond.mode==='pair'){
  out.push(['linkOn_plasticOff',{link:true,plastic:false}])
  out.push(['linkOn_plasticOn',{link:true,plastic:true}])
  out.push(['linkOff_plasticOff',{link:false,plastic:false}])
  out.push(['linkOff_plasticOn',{link:false,plastic:true}])
 }else{
  out.push(['plasticOff',{link:false,plastic:false}])
  out.push(['plasticOn',{link:false,plastic:true}])
 }
 return out
}
const rows=[]
const t0=performance.now()
for(const cond of CONDS){
 for(const seed of TRAIN_SEEDS){
  const tr=train(cond,seed)
  const row={cond:cond.name,mode:cond.mode,hidden:cond.hidden,seed,gens:GENS,colonies:P,
   trainMs:Math.round(tr.ms),train:{meanFit:tr.last.meanFit,bestFit:tr.last.bestFit,alive:tr.last.alive,cells:tr.last.cells,gain:tr.last.gain,fedTicks:tr.last.fedTicks},
   tests:{}}
  for(const [label,over] of variants(cond))row.tests[label]=evalVariant(cond,tr.genomes,over)
  // Смена закона среды: после такта 300 сети меняют оси сенсоров (для pair).
  if(cond.mode==='pair'){
   row.tests.swapOff=evalVariant(cond,tr.genomes,{link:true,plastic:false,swapAt:300})
   row.tests.swapOn=evalVariant(cond,tr.genomes,{link:true,plastic:true,swapAt:300})
  }
  rows.push(row)
  const key=cond.mode==='pair'?(cond.link?'linkOn_plasticOn':'linkOff_plasticOn'):'plasticOn'
  const v=row.tests[key]
  console.log(cond.name,seed,'trainMs',row.trainMs,'test fed',v.fedPerCell.toFixed(1),'alive',v.alivePct.toFixed(0)+'%','| train meanFit',tr.last.meanFit.toFixed(1),'alive',tr.last.alive+'/'+tr.last.cells)
 }
}
const ms=performance.now()-t0
const summary={}
for(const cond of CONDS){
 const rs=rows.filter(r=>r.cond===cond.name)
 const keys=Object.keys(rs[0].tests)
 const agg={}
 for(const k of keys){
  const pick=key=>rs.map(r=>r.tests[k][key])
  agg[k]={fedPerCell:avg(pick('fedPerCell')),alivePct:avg(pick('alivePct')),gainPerCell:avg(pick('gainPerCell')),EPerCell:avg(pick('EPerCell'))}
 }
 summary[cond.name]={n:rs.length,trainMeanFit:avg(rs.map(r=>r.train.meanFit)),trainBestFit:avg(rs.map(r=>r.train.bestFit)),tests:agg}
}
function avg(a){return a.reduce((x,y)=>x+y,0)/(a.length||1)}
const out={version:'0.8',dt:Lab.dt,gens:GENS,colonies:P,trainSeeds:TRAIN_SEEDS,testSeeds:TEST_SEEDS,ms:Math.round(ms),rows,summary}
fs.writeFileSync(__dirname+'/results.json',JSON.stringify(out,null,2))
console.log('\nSUMMARY (test: mean over seeds, fresh worlds)')
for(const [name,s] of Object.entries(summary)){
 console.log(name,'| trainFit',s.trainMeanFit.toFixed(1))
 for(const [k,v] of Object.entries(s.tests))console.log('   ',k,'fed/cell',v.fedPerCell.toFixed(1),'alive',v.alivePct.toFixed(0)+'%','gain/cell',v.gainPerCell.toFixed(1))
}
console.log('total ms',Math.round(ms))
