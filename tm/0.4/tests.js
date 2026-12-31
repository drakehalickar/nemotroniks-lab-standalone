const L=require('./core'),a=require('node:assert/strict')
const near=(x,y)=>a(Math.abs(x-y)<1e-10)
for(let dt of [.02,.01,.005]){
 let s=L.make();s.v=[.2,0]
 for(let i=0;i<.5/dt;i++)L.move(s,[.1,0],dt)
 near(s.v[0],.1875+.0125*Math.exp(-.8));near(s.p[0],.09375+.0125*(1-Math.exp(-.8))/1.6)
}
let z=L.make();z.p=[.999,0];z.v=[1,0];L.move(z,[0,0])
near(z.v[0],-.45*Math.exp(-.032));a.equal(z.contact[0],1)
let x=L.make();x.v=[0,0];x.input.forEach(u=>u[1]=0)
x.links.flat().forEach(l=>l.w=0)
let l=x.links[0][0];l.d=3;l.w=.6;x.past[0][l.j]=1
for(let i=0;i<3;i++){L.step(x,{freeze:true});near(x.past[0][0],i===2?.3*Math.tanh(.6):0)}
for(let seed of [42,43,44]){
 let s=L.make(seed),r=L.make(seed)
 for(let i=0;i<1500;i++){
  let q=L.step(s),p=L.step(r);a.deepEqual(q,p)
  a(s.p.every(v=>Math.abs(v)<=1)&&s.links.flat().every(e=>Math.abs(e.w)<=1.25))
 }
 a(L.drift(s)>0)
 let old=L.drift(s);L.step(s,{freeze:true});near(old,L.drift(s))
}
let results=[]
for(let eta of [.0003,.003])for(let seed of [42,43,44]){
 let batch=L.modes.map(k=>L.experiment(seed,k,eta))
 let [live,fixed,off,replay]=batch
 near(off.path,.32/1.6*(1-Math.exp(-32)));near(fixed.drift,0);near(off.effort,0)
 near(live.path,replay.path);near(replay.motorDelta,0)
 a(live.motorDelta>0)
 results.push(...batch.map(r=>({...r,eta})))
}
if(process.argv.includes('--save'))require('fs').writeFileSync('results.json',JSON.stringify(results,null,2),{flag:'wx'})
console.log('PASS',results.length)
for(let k of L.modes){
 let v=results.filter(r=>r.kind===k&&r.eta===.0003)
 console.log(k,...['path','meanK','drift','motorDelta','peak','end'].map(f=>v.reduce((s,r)=>s+r[f]/3,0).toFixed(5)))
}
