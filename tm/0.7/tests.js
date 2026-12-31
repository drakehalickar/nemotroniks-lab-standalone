const L=require('./life'),A=require('node:assert/strict'),near=(a,b)=>A(Math.abs(a-b)<1e-7)
let s=L.make(),a=L.spawn(s,0,0)
A.deepEqual(a.g,[[2,1,0,2,5,0,6,6,6,6,1,3,0,7,7,7,7,3,0,0],[7],[7],[6],[0],[0],[0]])
let g=L.copy(a.g);g[0][0]=5;A.equal(a.g[0][0],2)
let seq=[.1,.1,.99,.09,.55,.8,.5,.05,.99]
A.deepEqual(L.mutate([[1],[1,2]],()=>seq.shift()),[[7,4],[1]])
for(let i=0;i<13;i++)L.tick(s)
A.equal(s.births,0);L.tick(s);A.equal(s.births,1)
let b=s.cells[1];near(s.lineage[1].x,-.3*Math.sqrt(3));near(s.lineage[1].y,.3);A.equal(b.type,1);near(a.hp,29.72);near(b.hp,10);A.equal(a.links.size,1)
let total=a.hp+b.hp;L.exchange(s,a);near(a.hp+b.hp,total);near(b.hp,10+29.72*.002)
b.x=-2;L.physics(s);A.equal(s.edges.size,0);A.equal(b.links.size,0)
s=L.make();a=L.spawn(s,0,0);a.g[0]=[0,2,6,7];L.gene(s,a);A.equal(a.glue,0);L.gene(s,a);A.equal(a.glue,1)
a.g[0]=[1,0,2];a.pc=0;a.hp=10;L.gene(s,a);A.equal(s.births,0);a.hp=11;L.gene(s,a);A.equal(s.cells[1].pc,0);near(a.hp,1)
a.org=9;L.kill(s,a);L.kill(s,a);near(s.soil[1830],9)
s=L.make();a=L.spawn(s,0,0);a.type=4;s.soil[1830]=1;L.tick(s);near(a.hp,40.14);near(s.soil[1830],.84)
a.type=2;L.tick(s);A(a.vy>0);near(a.hp,40.1)
b=L.spawn(s,1,1);b.type=3;a.age=2;a.glue=-5;L.collide(s,a,b);near(a.hp,0);near(b.hp,80.1)
s=L.make(12,1);a=L.spawn(s,0,0);L.gene(s,a);A.equal(s.blocked,1);near(a.hp,40)
s=L.make();a=L.spawn(s,0,0);for(let j=1;j<=7;j++)L.link(s,a,L.spawn(s,j,0));A.equal(a.links.size,6)
function run(seed){
 let s=L.make(seed);L.spawn(s,0,0)
 for(let i=0;i<3000;i++)L.tick(s)
 let r=L.stats(s)
 A.equal(r.alive,1+r.births-r.dead);A.equal(r.formed-r.broken,r.edges)
 near(360000-s.food.reduce((a,b)=>a+b),s.eaten)
 near(s.soil.reduce((a,b)=>a+b),r.returned-r.recycled)
 for(let c of s.cells){A(Number.isFinite(c.hp+c.a+c.x+c.y));for(let b of c.links.keys())A(b.links.has(c))}
 return r
}
let rows=[42,43,44].map(run);A.deepEqual(rows[0],run(42))
console.log('PASS',rows)
if(process.argv.includes('--save'))require('fs').writeFileSync('results.json',JSON.stringify(rows,null,2),{flag:'wx'})

