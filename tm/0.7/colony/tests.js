const L=require('./core'),a=require('node:assert/strict'),base=process.argv.includes('--old')?require('../../0.5/core'):null
let s=L.make(64),t=L.make(64,901,false)
a.deepEqual(s.food,t.food);a.deepEqual(s.cells,t.cells)
a.equal(new Set(s.cells.flatMap(c=>c.motor.flat())).size,2048)
a.equal(new Set(s.cells.flatMap(c=>c.hidden)).size,1024)
for(let i=0;i<800;i++){
 if(i%40===0){
 let v=s.cells.filter(c=>c.E>0),g=L.contacts(v),pairs=0,sets=v.map(x=>new Set([x]))
 for(let c of v){
  let d=b=>Math.hypot(c.p[0]-b.p[0],c.p[1]-b.p[1])
  let next=v.filter(b=>b!==c&&d(b)<=.18).sort((a,b)=>d(a)-d(b))[0]
  a.equal(c.peer,next?.i??null)
  for(let b of v)if(c.i<b.i&&d(b)<=.06){
   pairs++
   let A=sets.find(z=>z.has(c)),B=sets.find(z=>z.has(b))
   if(A!==B){for(let u of B)A.add(u);sets.splice(sets.indexOf(B),1)}
  }
 }
 a.equal(pairs,g.pairs.length);a.equal(g.groups,sets.filter(z=>z.size>=2).length)
 }
 L.tick(s)
}
let r=L.report(s),old=require('./results').rows.find(x=>x.n===64&&x.seed===901&&x.link&&x.plastic)
for(let k in r)a.equal(r[k],old[k])
let duel=L.make(2,901,false,false)
duel.food.forEach(b=>b.ready=900);duel.food[0].ready=0
duel.cells.forEach(c=>c.p=duel.food[0].p.slice())
L.tick(duel);a.equal(duel.cells[0].gain,24);a.equal(duel.cells[1].gain,0)
for(let i=0;i<160;i++)L.tick(duel)
a.equal(duel.food[0].used,24)
for(let p of [true,false]){
 let x=L.make(1,901,true,p),y=L.make(1,901,false,p)
 for(let i=0;i<800;i++){L.tick(x);L.tick(y)}
 a.deepEqual(x.cells,y.cells)
}
if(base){
 let x=L.make(1,901,false,true),y=base.make(901,21)
 y.p=x.cells[0].p.slice();y.sources=[]
 for(let b of x.food)b.ready=900
 for(let i=0;i<200;i++){
  L.tick(x);base.step(y,{plastic:true})
  for(let k of ['p','v','h','motor','E'])a.deepEqual(x.cells[0][k],y[k])
 }
}
console.log('PASS',r.activations,r.weightUpdates,r.checks)

