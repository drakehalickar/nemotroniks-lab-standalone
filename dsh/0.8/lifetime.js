'use strict'
// TM-LAB 0.8: непрерывная жизнь без перезапуска (gens=Infinity).
// Берём лучший геном pair-link из обучения, затем одна долгая жизнь:
//   noSwap_frozen  — канал вкл, пластичность выкл, закон среды не меняется
//   swap_frozen    — на такте 3000 оси сенсоров меняются местами, веса заморожены
//   swap_plastic   — то же, но пластичность моторных весов включена (опыт = подкрепление)
//   swap_linkOff   — тот же геном без канала
const fs=require('fs'),C=require('./core'),Lab=require('./cell')
const SEEDS=[901,902,903],TICKS=9000,SWAP=3000
const BASE={mode:'pair',hidden:16,gens:100,colonies:24,genTicks:800,foodEvery:120,plastic:true,plasticSig:false,mutRate:.2,mutSigma:.12,eatR0:.6,eatR:.115,seed:901}
function train(seed){
 const s=C.make({...BASE,seed,link:true})
 while(!s.done)C.tick(s)
 const ranked=s.colonies.slice().sort((a,b)=>C.colonyFitness(b)-C.colonyFitness(a)||a.idx-b.idx)
 return ranked[0].cells.map(c=>Lab.genome(c))
}
function run(genomes,over,seed=5001){
 const s=C.lifetime({...BASE,...over},[genomes],seed)
 const marks=[];let last=0
 while(!s.done&&s.total<TICKS){
  C.tick(s)
  if(s.total%1000===0){
   const r=C.report(s)
   marks.push({t:s.total,fedPerCell:r.fedTicks/r.cells,alive:r.alive,cells:r.cells,EPerCell:r.E/r.cells,dead:r.alive===0})
  }
 }
 const r=C.report(s);const death=s.total
 if(marks.at(-1)?.t!==death)marks.push({t:death,fedPerCell:r.fedTicks/r.cells,alive:r.alive,cells:r.cells,EPerCell:r.E/r.cells,dead:r.alive===0})
 return {deathTick:death,marks}
}
const rows=[]
for(const seed of SEEDS){
 const genomes=train(seed)
 for(const [name,over] of [
  ['noSwap_frozen',{link:true,plastic:false,swapAt:null}],
  ['swap_frozen',{link:true,plastic:false,swapAt:SWAP}],
  ['swap_plastic',{link:true,plastic:true,swapAt:SWAP}],
  ['swap_linkOff',{link:false,plastic:false,swapAt:SWAP}],
 ]){
  const r=run(genomes,over)
  rows.push({trainSeed:seed,cond:name,swapAt:name==='noSwap_frozen'?null:SWAP,deathTick:r.deathTick,marks:r.marks})
  const m=r.marks.at(-1)
  console.log('seed',seed,name,'death',r.deathTick,'fed/cell',m.fedPerCell.toFixed(1),'alive',m.alive+'/'+m.cells)
 }
}
fs.writeFileSync(__dirname+'/lifetime-results.json',JSON.stringify({version:'0.8',ticks:TICKS,swapAt:SWAP,foodEvery:120,rows},null,2))
console.log('saved lifetime-results.json')
