const a=require('node:assert/strict'),L=require('./core'),old=require('./results.json')
const near=(x,y)=>a(Math.abs(x-y)<1e-8)
let p=L.search()
a.deepEqual(p,old.p);a.equal(p.id,21)
let rows=L.maps.flatMap(m=>L.compare(m,p.id))
a.deepEqual(rows.filter(r=>r.kind!=='reverse'),old.rows)
a.equal(rows.length,132)
for(let r of [...p.train.flat(),...rows]){
 near(60+r.gain-r.spent,r.E);a(r.E>=0&&r.E<=100&&r.seconds<=40)
 if(r.kind==='fixed')near(r.drift,0)
}
for(let map of L.maps){
 let s=L.make(map,21),w=L.make(map,51)
 a.deepEqual(w.sources,s.sources);a.deepEqual(w.p,s.p)
 a(!p.train.flat().some(r=>r.map===map))
 let spend=0,gain=0,hits=0,path=0,ready=s.sources.map(()=>0)
 while(s.E>0&&s.t<800){
  let q=s.p.slice(),r=L.step(s,{plastic:true})
  spend=Math.min(60+gain,spend+.15+.1*(r.m[0]**2+r.m[1]**2))
  path+=Math.hypot(q[0]-s.p[0],q[1]-s.p[1])
  s.sources.forEach((src,i)=>{
   if(ready[i]<s.t&&Math.hypot(src.p[0]-s.p[0],src.p[1]-s.p[1])<=.115&&60+gain-spend<100-1e-9&&60+gain-spend>0){
    gain=Math.min(gain+24,40+spend);hits++;ready[i]=s.t+160
   }
  })
  near(s.E,60+gain-spend);near(s.path,path);near(s.hits,hits)
 }
 a.deepEqual({...L.metrics(s),kind:'plastic'},rows.find(r=>r.map===map&&r.kind==='plastic'))
}
let s=L.make(1,1);s.p=[0,0];s.sources=[]
for(let i=0;i<20;i++)L.world(s,[.5,0])
near(s.v[0],.5*(1-Math.exp(-4)));near(s.p[0],.5-s.v[0]/4)
s.p=[.999,0];L.world(s,[1,0]);near(s.p[0],1);near(s.v[0],0)
s.sources=[{p:s.p.slice(),ready:0}];s.E=98;L.world(s,[0,0]);near(s.E,100)
for(let i=0;i<160;i++)L.world(s,[0,0])
a.equal(s.hits,1);L.world(s,[0,0]);a.equal(s.hits,2)
s.E=.01;L.world(s,[0,0]);near(s.E,0);a.equal(L.step(s),null)
console.log('PASS',rows.length,p.train.flat().length)
if(process.argv.includes('--save'))require('fs').writeFileSync('reverse.json',JSON.stringify(rows.filter(r=>r.kind==='reverse')),{flag:'wx'})
