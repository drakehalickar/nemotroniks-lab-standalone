const L=require('./core'),a=require('node:assert/strict')
const g=process.argv.find(x=>x.startsWith('--gens=')),GENS=g?+g.split('=')[1]:5
let start=performance.now(),rows=L.plan().map(args=>{
 let tic=performance.now(),s=L.make(...args,true,{maxGen:GENS})
 while(!s.done)L.tick(s)
 let r=L.report(s)
 r.ms=performance.now()-tic
 a(Math.abs(r.residual)<1e-7)
 a(Math.abs(s.food.reduce((v,b)=>v+b.used,0)-r.gain)<1e-7)
 a(s.food.every(b=>b.used<=120))
 a(r.gen===GENS)
 return r
})
let ms=performance.now()-start,peakKiB=process.resourceUsage().maxRSS,summary=L.summary(rows)
console.log(ms,peakKiB)
for(let v of summary)console.log(v.n,+v.link,+v.plastic,...['alive','gain','pairs','groups','sd','meanAge','ms'].map(k=>v[k].toFixed(2)))
if(process.argv.includes('--save'))require('fs').writeFileSync('results.json',JSON.stringify({version:'0.7',gens:GENS,rows,ms,peakKiB,summary},null,2),{flag:'wx'})
