const L=require('./core'),Lab=require('./cell'),a=require('node:assert/strict')
const GENS=5
// 1. Детерминизм, изоляция массивов, контакты (сверка с лобовым перебором)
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
// 2. Конец первого поколения: новый век, еда сброшена, родители назначены
a.equal(s.gen,2);a.equal(s.t,0);a.equal(s.genLog.length,1);a.equal(s.cells.length,64)
a(s.food.every(b=>b.used===0&&b.ready===0))
a(s.cells.every(c=>c.gen===2&&c.age===0&&c.E===60&&c.parent!==null))
// 3. Прогон на 3 поколения: детерминизм и остановка
let x=L.make(8,901,true,true,true,{maxGen:3}),y=L.make(8,901,true,true,true,{maxGen:3})
while(!x.done)L.tick(x)
while(!y.done)L.tick(y)
a.equal(x.gen,3);a.equal(x.genLog.length,3);a.equal(x.total,2400)
a.deepEqual(x.cells,y.cells);a.deepEqual(x.genLog,y.genLog)
// 4. Без отбора — одна жизнь длиной 800 тактов, дальше стоп
let one=L.make(8,901,true,true,false)
for(let i=0;i<900;i++)L.tick(one)
a.equal(one.done,true);a.equal(one.t,800);a.equal(one.gen,1);a.equal(one.total,800);a.equal(one.genLog.length,1)
// 5. Расход энергии: 0.05 в покое, 0.15 на полной скорости (было 0.15 и 0.35)
let w=Lab.make(901,21);Lab.world(w,[0,0]);a(Math.abs(w.E-(60-.05))<1e-12)
w=Lab.make(901,21);Lab.world(w,[1,1]);a(Math.abs(w.E-(60-.15))<1e-12)
// 6. Время жизни без еды: покой 1200 тактов = 60 с, полная скорость 400 = 20 с (было 20 с и 8.6 с)
let idle=L.make(1,901,false,false,false,{genTicks:5000})
idle.cells[0].motor.forEach(r=>r.forEach(l=>{l.v=0;l.initial=0}));idle.food.forEach(b=>b.ready=1e9)
for(let i=0;i<1199;i++)L.tick(idle)
a(idle.cells[0].E>0.01)
L.tick(idle);a(idle.cells[0].E<1e-9);a.equal(idle.cells[0].age,1200)
let fast=Lab.make(901,21)
for(let i=0;i<399;i++)Lab.world(fast,[1,1])
a(fast.E>0.01);Lab.world(fast,[1,1]);a(fast.E<1e-9)
// 7. Конкуренция за один источник: забирает ближайший/меньший номер, повторно через 160 тактов
let duel=L.make(2,901,false,false,false)
duel.food.forEach(b=>b.ready=900);duel.food[0].ready=0
duel.cells.forEach(c=>c.p=duel.food[0].p.slice())
L.tick(duel);a.equal(duel.cells[0].gain,24);a.equal(duel.cells[1].gain,0)
for(let i=0;i<160;i++)L.tick(duel)
a.equal(duel.food[0].used,24)
// 8. Отбор: элита копируется без изменений, потомки — от верхней половины, мутации есть
let sel=L.make(8,901,false,false,true,{maxGen:2,mutRate:.5,mutSigma:.2})
for(let i=0;i<799;i++)L.tick(sel)
let prev=sel.cells.map(c=>({i:c.i,fitness:L.fitness(c),g:Lab.genome(c)}))
let ranked=prev.slice().sort((a,b)=>b.fitness-a.fitness||a.i-b.i)
L.tick(sel)
a.equal(sel.gen,2)
let elite=Math.max(1,Math.ceil(8*.2)),pool=Math.max(1,Math.ceil(8*.5),elite)
let parentSet=new Set(ranked.slice(0,pool).map(z=>z.i))
a.equal(sel.cells.filter(c=>c.elite).length,elite)
for(let k=0;k<elite;k++){
 let child=sel.cells.find(c=>c.elite&&c.parent===ranked[k].i)
 a(child)
 a.deepEqual(child.hidden,ranked[k].g.hidden)
 a.deepEqual(child.motor.map(r=>r.map(l=>l.v)),ranked[k].g.motor)
}
let mutants=0
for(let c of sel.cells){
 a(parentSet.has(c.parent))
 if(!c.elite){
  let pg=prev.find(z=>z.i===c.parent).g
  let same=JSON.stringify(c.hidden)===JSON.stringify(pg.hidden)&&JSON.stringify(c.motor.map(r=>r.map(l=>l.v)))===JSON.stringify(pg.motor)
  if(!same)mutants++
 }
}
a(mutants>0)
// 9. Одинокая клетка не зависит от сигнала соседа
for(let p of [true,false]){
 let u=L.make(1,901,true,p),o=L.make(1,901,false,p)
 for(let i=0;i<800;i++){L.tick(u);L.tick(o)}
 a.deepEqual(u.cells,o.cells)
}
// 10. Сверка с сохранённым results.json (5 поколений, 64 клетки, карта 901, связь+пластичность)
let evo=L.make(64,901,true,true,true,{maxGen:GENS})
while(!evo.done)L.tick(evo)
let rr=L.report(evo),old=require('./results.json').rows.find(z=>z.n===64&&z.seed===901&&z.link&&z.plastic)
a.equal(rr.gen,GENS)
for(let k in rr)a.equal(rr[k],old[k])
console.log('PASS',rr.gen,rr.total,rr.activations,rr.weightUpdates,rr.checks)
