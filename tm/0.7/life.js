// CellLife, Copyright (c) 2020 Artem Yashin, MIT (LICENSE).
// TM-LAB browser adaptation: fixed ticks, seeded RNG, custom contact solver and telemetry.
'use strict'
const Life=(()=>{
const dt=.02,pi=Math.PI,limit=29.68,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const template=[[2,1,0,2,5,0,6,6,6,6,1,3,0,7,7,7,7,3,0,0],[7],[7],[6],[0],[0],[0]]
const copy=g=>g.map(r=>r.slice())
function mutate(g,r){
 for(let row of g){
  if(r()<.2)row[Math.floor(r()*row.length)]=Math.floor(r()*8)
  if(r()<.1)row.push(Math.floor(r()*8))
  else if(r()<.1&&row.length>1)row.splice(Math.floor(r()*row.length),1)
 }
 return g
}
function make(seed=42,cap=180){
 return {seed,rng:seed,cap,t:0,cells:[],food:Array(3600).fill(100),soil:Array(3600).fill(0),edges:new Map(),touch:new Set(),lineage:[],births:0,dead:0,blocked:0,formed:0,broken:0,sent:0,eaten:0,recycled:0,returned:0,peak:0}
}
function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function spawn(s,x,y,parent=null,type=0,a=0){
 if(s.cells.length>=s.cap||s.lineage.length>=3000){s.blocked++;return null}
 let id=s.lineage.length+1,gen=parent?parent.gen+1:0
 let c={id,parent:parent?.id||0,gen,x,y,a,spin:0,type,hp:parent?10:40,vx:parent?.vx||0,vy:parent?.vy||0,age:0,timer:0,org:0,glue:1,pc:0,links:new Map(),g:parent?mutate(copy(parent.g),()=>random(s)):copy(template)}
 s.cells.push(c);s.lineage.push({id,parent:c.parent,gen,type,born:s.t,x,y})
 if(parent)s.births++
 s.peak=Math.max(s.peak,s.cells.length)
 return c
}
const pair=(a,b)=>Math.min(a.id,b.id)*4096+Math.max(a.id,b.id)
function link(s,a,b){
 if(a.links.has(b)||a.links.size>=6||b.links.size>=6)return
 let e={a,b,angle:b.a-a.a}
 s.edges.set(pair(a,b),e);a.links.set(b,e);b.links.set(a,e);s.formed++
}
function unlink(s,a,b){
 if(s.edges.delete(pair(a,b))){a.links.delete(b);b.links.delete(a);s.broken++}
}
function grid(s){
 let map=new Map(),key=(x,y)=>Math.floor(x)*100+Math.floor(y)
 function add(a){let k=key(a.x,a.y);if(!map.has(k))map.set(k,[]);map.get(k).push(a)}
 for(let a of s.cells)add(a)
 function near(x,y){
  let k=key(x,y),v=[]
  for(let i=-100;i<=100;i+=100)for(let j=-1;j<=1;j++){
   let row=map.get(k+i+j);if(row)for(let b of row)if(!b.dead)v.push(b)
  }
  return v
 }
 return {near,add}
}
function gene(s,c,space=grid(s)){
 let row=c.g[c.type],n=row.length
 if(row[c.pc]===0)c.pc=row[(c.pc+1)%n]%n
 let op=row[c.pc]
 if(op>=1&&op<=5){
  if(c.hp<11)return
  let a=c.a+(row[(c.pc+1)%n]%6)*pi/3
  // The original computes the third operand but never assigns it.
  let ignored=row[(c.pc+2)%n]%n
  c.pc=(c.pc+3)%n
  let x=c.x-.6*Math.sin(a),y=c.y+.6*Math.cos(a)
  if(Math.max(Math.abs(x),Math.abs(y))>limit||space.near(x,y).some(b=>(b.x-x)**2+(b.y-y)**2<=.47**2))return
  let child=spawn(s,x,y,c,op-1,a)
  if(child){
   c.hp-=10;space.add(child)
   if(op===1){child.vx+=Math.sin(c.a)*10*dt;child.vy-=Math.cos(c.a)*10*dt}
  }
 }else if(op===6||op===7){c.glue+=op===7?1:-1;c.pc=(c.pc+1)%n}
}
const tile=c=>Math.floor(c.x+30)+60*Math.floor(c.y+30)
function kill(s,c){
 if(c.dead)return
 c.dead=true;s.dead++;s.lineage[c.id-1].died=s.t
 s.soil[tile(c)]+=c.org;s.returned+=c.org
 for(let b of c.links.keys())unlink(s,c,b)
}
function exchange(s,c){
 let amount=c.hp*dt*.1
 for(let b of c.links.keys()){c.hp-=amount;b.hp+=amount;s.sent+=amount}
}
function collide(s,a,b){
 if(a.glue+b.glue>1&&(a.age>1||b.age<1))link(s,a,b)
 else if(!a.links.has(b)&&a.age>1&&a.type!==3&&b.type===3){
  let dmg=Math.min(dt*100000,a.hp);b.hp+=dmg;a.hp-=dmg
 }
}
function physics(s){
 for(let {a,b,angle} of s.edges.values()){
  let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1e-9
  let f=95*(d-.64)+6*((b.vx-a.vx)*dx+(b.vy-a.vy)*dy)/d
  let z=wrap(b.a-a.a-angle),torque=30*Math.sign(z)*Math.max(0,Math.abs(z)-pi/12)
  if(Math.abs(f)>20||Math.abs(torque)>20){unlink(s,a,b);continue}
  a.a+=torque*dt;b.a-=torque*dt
  a.vx+=dt*f*dx/d;b.vx-=dt*f*dx/d;a.vy+=dt*f*dy/d;b.vy-=dt*f*dy/d
 }
 let space=grid(s),touch=new Set()
 for(let a of s.cells)for(let b of space.near(a.x,a.y)){
  if(a.id>=b.id)continue
  let x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)
  if(d>.64)continue
  let id=pair(a,b);touch.add(id)
  if(!s.touch.has(id)){collide(s,a,b);collide(s,b,a)}
  let nx=d?x/d:1,ny=d?y/d:0
  let impulse=Math.max(0,(.64-d)*5-.45*((b.vx-a.vx)*nx+(b.vy-a.vy)*ny))
  let tangent=Math.max(-impulse*.25,Math.min(impulse*.25,((b.vy-a.vy)*nx-(b.vx-a.vx)*ny-.32*(a.spin+b.spin))*.12))
  a.spin+=tangent*3;b.spin+=tangent*3
  a.vx-=tangent*ny;b.vx+=tangent*ny;a.vy+=tangent*nx;b.vy-=tangent*nx
  a.vx-=impulse*nx;b.vx+=impulse*nx;a.vy-=impulse*ny;b.vy+=impulse*ny
 }
 s.touch=touch
 for(let c of s.cells){c.spin=Math.max(-4,Math.min(4,c.spin/(1+.05*dt)));c.a=wrap(c.a+c.spin*dt)}
 for(let c of s.cells)for(let k of ['x','y']){
  let v='v'+k;c[v]=Math.max(-5,Math.min(5,c[v]/(1+.1*dt)));c[k]+=dt*c[v]
  if(Math.abs(c[k])>limit){c[k]=Math.sign(c[k])*limit;c[v]*=-.4}
 }
}
function tick(s){
 if(s.t>=6000)return
 let space=grid(s)
 for(let c of s.cells.slice()){
  if(c.timer>.25){gene(s,c,space);c.timer=0}
  let i=tile(c),a=c.type===1?s.food:c.type===4?s.soil:null
  if(a&&a[i]>=8*dt){c.hp+=8*dt;a[i]-=8*dt;s[c.type===1?'eaten':'recycled']+=8*dt}
  if(c.type===2){c.vx-=dt*.1*Math.sin(c.a);c.vy+=dt*.1*Math.cos(c.a);c.hp-=dt;c.org+=dt}
  exchange(s,c)
  c.age+=dt;c.timer+=dt;c.hp-=dt;c.org+=dt
  if(c.hp<0||c.hp>256&&c.type!==3)kill(s,c)
  else if(c.hp>256)c.hp=256
 }
 s.cells=s.cells.filter(c=>!c.dead);physics(s);s.t++
}
function stats(s){
 let seen=new Set(),sizes=[]
 for(let a of s.cells)if(!seen.has(a)){
  let stack=[a],n=0;seen.add(a)
  while(stack.length){
   let b=stack.pop();n++
   for(let c of b.links.keys())if(!seen.has(c)){seen.add(c);stack.push(c)}
  }
  sizes.push(n)
 }
 return {seed:s.seed,sec:s.t*dt,alive:s.cells.length,births:s.births,peak:s.peak,dead:s.dead,edges:s.edges.size,formed:s.formed,broken:s.broken,largest:Math.max(0,...sizes),sizes:sizes.sort((a,b)=>b-a),eaten:s.eaten,recycled:s.recycled,returned:s.returned,sent:s.sent,blocked:s.blocked}
}
function dump(s){return JSON.stringify({...s,touch:[...s.touch],edges:[...s.edges.values()].map(e=>[e.a.id,e.b.id,e.angle]),cells:s.cells.map(c=>({...c,links:[...c.links.keys()].map(x=>x.id)})),stats:stats(s)})}
return {make,spawn,tick,stats,dump,mutate,copy,gene,link,unlink,exchange,kill,physics,collide}
})()
if(typeof module!=='undefined')module.exports=Life
