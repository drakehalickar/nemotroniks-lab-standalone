const assert=require('node:assert/strict'),L=require('./core')
const base=process.argv[2]==="--baseline"?require("../0.1/core.js"):null
let t=performance.now()
for(let width of [1,10,50,500]){
 let o={width,seed:42,mode:'clear',steps:3000,rate:.08}
 let start=L.finish(L.trial(o,1,false))
 for(let [b,learn] of [[1,true],[1,false],[2,true]]){
 let time=performance.now(),r=L.finish(L.trial(o,b,learn))
 console.log(width,b,learn,...[r.mse,r.spec,r.offA,r.offB,performance.now()-time].map(x=>x.toFixed(8)))
 assert.equal(r.w.length,2*width)
 assert.equal(new Set(start.w).size,2*width)
 assert.equal(r.parameters,2*width+2)
 assert.equal(r.w.filter((w,i)=>w!==start.w[i]).length,learn?2*width:0)
 for(let h of r.history){
 assert.equal(h.trainCalls,learn?h.step*b*width:0)
 assert.equal(h.testCalls,(1+h.step/100)*512*b*width)
 assert.equal(h.activeA+h.activeB,b*512)
 }
 if(width===1&&base){
 let old=base.finish(base.trial(o,b,learn))
 for(let [i,row] of old.history.entries())for(let k in row)assert.equal(row[k],r.history[i][k])
 assert.deepEqual(r.w,old.w);assert.deepEqual(r.g,old.g)
 }
 }
}
console.log("PASS",performance.now()-t,process.resourceUsage().maxRSS)
