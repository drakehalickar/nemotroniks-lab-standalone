'use strict'
const $=id=>document.getElementById(id),map=$('map'),ctx=map.getContext('2d'),colors=['#eeeaff','#70e595','#5aa3ff','#ff7765','#ffda67']
let s,selected,timer,k,ox,oy
function draw(){
 let a=selected,r=Life.stats(s),zoom=+$('zoom').value
 k=15*zoom;ox=450-k*(zoom===1?0:a?.x||0);oy=450+k*(zoom===1?0:a?.y||0)
 ctx.fillStyle='#040c15';ctx.fillRect(0,0,900,900)
 for(let j=0;j<60;j++)for(let i=0;i<60;i++){
  let x=ox+k*(i-30),y=oy-k*(j-29),n=j*60+i
  if(x>900||x<-k||y>900||y<-k)continue
  let m=s.food[n]/100,b=Math.min(1,s.soil[n]/30)
  ctx.fillStyle='rgb('+(6+125*b)+','+(14+40*m+25*b)+','+(24+36*m)+')'
  ctx.fillRect(x,y,k-.6,k-.6)
 }
 ctx.save();ctx.translate(ox,oy);ctx.scale(k,-k)
 for(let c of s.cells){
  ctx.fillStyle=colors[c.type];ctx.beginPath();ctx.arc(c.x,c.y,.31,0,Math.PI*2);ctx.fill()
  ctx.strokeStyle='#08151c';ctx.lineWidth=.035;ctx.stroke()
  ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x-.27*Math.sin(c.a),c.y+.27*Math.cos(c.a));ctx.stroke()
 }
 ctx.lineWidth=.075;ctx.strokeStyle='#8bf7ff'
 for(let {a,b} of s.edges.values()){
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
 }
 if(a){ctx.beginPath();ctx.strokeStyle='#ffac55';ctx.lineWidth=.06;ctx.arc(a.x,a.y,.42,0,Math.PI*2);ctx.stroke()}
 ctx.restore()
 $('stats').textContent=r.alive+' / '+s.cap+' живых · '+r.edges+' связей'
 $('info').innerHTML='Рождений '+r.births+' · погибло '+r.dead+'<br>Крупнейшая группа '+r.largest+' · разрывов с учётом гибели '+r.broken+'<br>Съедено '+r.eaten.toFixed(1)+' · органики '+r.recycled.toFixed(1)+'<br>Передано по связям '+r.sent.toFixed(1)+' HP'
 $('time').textContent=r.sec.toFixed(2)+' / 120 с · '+(timer?'идёт':s.t>=6000?'завершено':'пауза')+' · старт '+s.seed
 $('warn').textContent=(s.lineage.length>=3000?'Предел 3000 созданных клеток. ':r.alive>=s.cap?'Предел населения. ':'')+(r.blocked?'Отказов из-за лимита '+r.blocked:'')
 $('go').disabled=!!timer||s.t>=6000;$('stop').disabled=!timer;$('center').disabled=s.t>=6000
 $('card').innerHTML=a?'№ '+a.id+' · '+(a.dead?'погибла':'тип '+a.type)+' · поколение '+a.gen+'<br>Родитель '+(a.parent||'—')+' · HP '+a.hp.toFixed(2)+'<br>Клейкость '+a.glue+' · позиция кода '+a.pc:'Добавьте зародыш и нажмите «Запуск»'
 $('genes').textContent=a?a.g.map((row,i)=>(i===a.type?'→ ':'  ')+i+'  '+row.join(' ')).join('\n'):''
}
function pause(){clearInterval(timer);timer=null}
function reset(){
 pause()
 if(!$('seed').checkValidity()||!$('seed').value)$('seed').value=42
 s=Life.make(+$('seed').value,+$('cap').value);selected=null;draw()
}
function add(x,y){
 if(s.t===6000||Math.max(Math.abs(x),Math.abs(y))>29.68)return
 selected=s.cells.find(c=>Math.hypot(c.x-x,c.y-y)<.32)||Life.spawn(s,x,y)||selected
 draw()
}
$('enter').onclick=()=>{$('menu').hidden=true;$('lab').hidden=false;draw()}
$('back').onclick=()=>{pause();$('lab').hidden=true;$('menu').hidden=false}
$('zoom').onchange=draw
$('center').onclick=()=>add(0,0)
map.onclick=e=>{let r=map.getBoundingClientRect();add(((e.clientX-r.left)*900/r.width-ox)/k,(oy-(e.clientY-r.top)*900/r.height)/k)}
$('go').onclick=()=>{
 timer=setInterval(()=>{
  for(let i=0;i<2*+$('speed').value&&s.t<6000;i++)Life.tick(s)
  if(s.t>=6000)pause()
  draw()
 },40);draw()
}
$('reset').onclick=reset
$('stop').onclick=()=>{pause();draw()}
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([Life.dump(s)],{type:'application/json'}));a.download='CellLife-'+s.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
reset()
if(location.hash==='#test'){
 $('enter').click();let r=map.getBoundingClientRect()
 map.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width/2,clientY:r.top+r.height/2}))
 $('zoom').value=3;$('speed').value=10;$('go').click()
 setTimeout(()=>{
  $('stop').click();let v=JSON.parse(Life.dump(s)).stats
  let visible=ctx.getImageData(0,0,900,900).data.some((n,i,p)=>i%4===0&&n===112&&p[i+1]===229)
  reset();document.title=JSON.stringify([v.sec,v.births,v.edges,v.eaten,v.sent,visible,s.t,s.cells.length])
 },3050)
}
