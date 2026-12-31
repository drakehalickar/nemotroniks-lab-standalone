'use strict'
// Быстрый прогон всех условий TM-LAB 0.8 без сохранения results.json.
// node bench.js [--gens=10] [--colonies=8]
const C=require('./core'),Lab=require('./cell'),a=require('node:assert/strict')
const arg=k=>{const p=process.argv.find(x=>x.startsWith('--'+k+'='));return p?+p.split('=')[1]:null}
const GENS=arg('gens')??10,P=arg('colonies')??8
const BASE={genTicks:800,foodEvery:120,hidden:16,plastic:true,plasticSig:false,mutRate:.2,mutSigma:.12,eatR0:.6,eatR:.115,seed:901,gens:GENS,colonies:P}
const CONDS=[
 {name:'pair-link',mode:'pair',link:true,hidden:16},
 {name:'pair-nolink',mode:'pair',link:false,hidden:16},
 {name:'single-full-16',mode:'single-full',link:false,hidden:16},
 {name:'single-full-32',mode:'single-full',link:false,hidden:32},
 {name:'single-x',mode:'single-x',link:false,hidden:16},
 {name:'single-y',mode:'single-y',link:false,hidden:16},
]
let total=0
for(const cond of CONDS){
 const t0=performance.now()
 const s=C.make({...BASE,...cond})
 while(!s.done)C.tick(s)
 const ms=performance.now()-t0;total+=ms
 for(const r of s.genLog)a(Math.abs(r.residual)<1e-7)
 const r=s.genLog.at(-1)
 console.log(cond.name,'ms',Math.round(ms),'| last meanFit',r.meanFit.toFixed(1),'bestFit',r.bestFit.toFixed(0),'alive',r.alive+'/'+r.cells,'gain',r.gain.toFixed(0),'fedTicks',r.fedTicks)
}
console.log('TOTAL ms',Math.round(total),'peakKiB',process.resourceUsage().maxRSS)
console.log('PASS')
