const L=require('./core'),a=require('node:assert/strict')
const near=(u,v)=>a(Math.abs(u-v)<1e-8)
const o={seed:42,noise:.3,steps:1600,blocks:16,kind:'learn',fixed:true}
for(let blocks of [4,8,16,32]){
 let p={...o,blocks},r=L.stream(p,1,400),m=L.model(p),s=L.score(m,r,blocks)
 a.deepEqual(r,L.stream(p,1,400));a.notDeepEqual(r,L.stream(p,0,400))
 a.deepEqual([...r].sort(),L.stream({...p,kind:'shuffle'},1,400).sort())
 near(s.load.reduce((x,y)=>x+y),1)
 let e=0,b=0,d=Array(4).fill(0)
 for(let t=6;t<406;t++){
  let {parts,y}=m.pass(r,t,false)
  for(let k=0;k<4;k++){
   let off=parts.slice(1).reduce((u,v)=>u+v[k],0)
   near(off+parts[0][k],y[k])
   e+=(y[k]-r[t][k])**2;b+=(r[t-1][k]-r[t][k])**2
   d[k]+=(off-r[t][k])**2-(y[k]-r[t][k])**2
  }
 }
 near(s.mse,e/1600);near(s.base,b/1600);d.forEach((v,k)=>near(v/400,s.delta[0][k]))
 let orig=structuredClone(m.weights)
 for(let j of [0,24,28]){
  let w=m.weights[0],v=w[j];w[j]=v+1e-5;let u=m.pass(r,6,false).loss;w[j]=v-1e-5;let l=m.pass(r,6,false).loss;w[j]=v
  let copy=L.model(p);copy.pass(r,6,true);near((v-copy.weights[0][j])/.025,(u-l)/2e-5)
 }
 m.pass(r,6,true);a(orig.every((w,j)=>w.some((x,k)=>x!==m.weights[j][k])))
}
let result=L.plan(o).map(c=>L.finish(L.run(c)))
for(let r of result){
 a(Number.isFinite(r.after.mse))
 if(r.o.kind==='frozen')a.deepEqual(r.shift,r.after)
}
console.log('PASS',result.length,result.reduce((s,r)=>s+r.ms,0))
for(let b of [4,16,32])for(let k of ['learn','frozen','shuffle','random','wide']){
 let g=result.filter(r=>r.o.blocks===b&&(r.o.fixed?r.o.kind:'wide')===k)
 console.log(b,k,...[r=>r.test.mse,r=>r.test.base,r=>r.shift.mse,r=>r.after.mse,r=>Math.max(...r.test.impact)].map(f=>L.avg(g.map(f)).toFixed(4)))
}
if(process.argv.includes('--save'))require('fs').writeFileSync('results.json',JSON.stringify(result),{flag:'wx'})
