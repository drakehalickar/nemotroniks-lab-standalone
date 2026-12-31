'use strict'
const $=k=>document.getElementById(k),f=x=>x.toFixed(2),best=Lab.search(),canvas=$('arena'),c=canvas.getContext('2d')
const names={random:'Случайные ×4',fixed:'Выбранная',plastic:'Обучение',off:'Без направления',rotated:'Поворот 90°',plasticOff:'Обучение без направления',external:'Внешний ориентир',reverse:'Разворот 180°*'}
$('map').innerHTML=Lab.maps.map(m=>'<option value="'+m+'">'+m+(m%2?' · россыпь':' · группы')+'</option>').join('')
let s,timer,job,log,events,rows=[],seq
const opt=()=>({dir:$('off').checked?'off':$('dir').value,plastic:!$('freeze').checked})
const point=([x,y])=>[325+310*x,325-310*y]
function circle(p,r,col,fill=true){c.beginPath();c.arc(...p,r,0,Math.PI*2);c.fillStyle=c.strokeStyle=col;if(fill)c.fill();else c.stroke()}
function arrow(p,u,col){
 if(!u||Math.hypot(...u)<.001)return
 let a=Math.atan2(-u[1],u[0]),b=[p[0]+67*u[0],p[1]-67*u[1]]
 c.lineWidth=3;c.beginPath();c.moveTo(...p);c.lineTo(...b)
 for(let d of [-.55,.55]){c.moveTo(...b);c.lineTo(b[0]-10*Math.cos(a+d),b[1]-10*Math.sin(a+d))}
 c.strokeStyle=col;c.stroke()
}
function draw(){
 c.clearRect(0,0,650,650);c.lineWidth=1;c.strokeStyle='#1e3948'
 for(let i=15;i<=635;i+=62){c.strokeRect(15,i,620,0);c.strokeRect(i,15,0,620)}
 c.strokeStyle='#4c7384';c.strokeRect(15,15,620,620)
 for(let a of s.sources){
  let p=point(a.p),wait=a.ready-s.t
  circle(p,35.65,wait>0?'#60717a':'#56f39377',false);circle(p,8,wait>0?'#60717a':'#9cff7b')
  if(wait>0){c.fillStyle='white';c.font='14px Segoe UI';c.fillText(Math.ceil(wait/20),p[0]-4,p[1]+5)}
 }
 c.strokeStyle='#8bdfea99';c.lineWidth=2;c.beginPath()
 for(let r of log)c.lineTo(...point(r.p))
 c.stroke()
 let p=point(s.p)
 circle(p,13,s.E?'#65dded':'#d87575');circle(p,9,'#0e2833');circle(p,8*s.E/100,'#95ffbc')
 arrow(p,Lab.sense(s,opt().dir).slice(0,2),'#65dded');arrow(p,log.at(-1)?.m,'#ffbc68')
 $('bar').value=s.E;$('charge').textContent=f(s.E)+' / 100'
 $('status').textContent=f(s.t*.05)+' с · '+(!s.E?'заряд исчерпан':s.t===800?'финиш':timer?'в движении':'пауза')
 $('choice').textContent='Сеть №'+s.id+' · '+(opt().plastic?'веса меняются':'веса фиксированы')+' · победитель отбора №'+best.id
 $('live').innerHTML='Сборы　'+s.hits+'　 Получено　'+f(s.gain)+'<br>Расход　'+f(s.spent)+'　 Путь　'+f(s.path)+'<br>Изменение весов　'+Lab.metrics(s).drift.toFixed(5)
 $('go').disabled=!!timer||!s.E||s.t===800;$('stop').disabled=!timer&&!job
}
function pause(){clearInterval(timer);timer=null}
function reset(){
 pause();seq=0;log=[];s=Lab.make(+$('map').value,$('mode').value==='random'?51:best.id)
 events=[{t:0,...opt(),start:s.p.slice(),sources:structuredClone(s.sources)}];draw()
}
$('mode').onchange=()=>{$('freeze').checked=$('mode').value!=='plastic';reset()}
$('map').onchange=$('reset').onclick=reset
for(let k of ['freeze','dir','off'])$(k).onchange=()=>{events.push({t:s.t,...opt()});draw()}
$('go').onclick=()=>{
 timer=setInterval(()=>{
  for(let i=0;i<+$('speed').value;i++){
   let q=Lab.step(s,opt())
   if(q)log.push({...q,p:s.p.slice(),E:s.E,drift:Lab.metrics(s).drift})
   if(!s.E||s.t>=800){pause();break}
  }
  draw()
 },50);draw()
}
$('stop').onclick=()=>{pause();clearInterval(job);job=null;$('compare').disabled=false;draw()}
function edit(){events.push({t:s.t,sources:structuredClone(s.sources)});draw()}
$('move').onclick=()=>{
 let a=Lab.make(s.map+1000*(++seq),s.id).sources
 s.sources.forEach((v,i)=>v.p=a[i%6].p.map((x,k)=>i<6?x:-x))
 edit()
}
canvas.onclick=e=>{
 if(s.sources.length>=12){$('status').textContent='Предел 12 источников';return}
 let r=canvas.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*650-325)/310,y=(325-(e.clientY-r.top)/r.height*650)/310
 if(Math.max(Math.abs(x),Math.abs(y))<=1){s.sources.push({p:[x,y],ready:s.t});edit()}
}
function data(){return JSON.stringify({version:'0.5',selection:best,state:s,events,log,rows,summary:Lab.summary(rows),dt:.05})}
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data()],{type:'application/json'}));a.download='TM05-'+s.map+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('compare').onclick=()=>{
 let i=0;rows=[];$('compare').disabled=true
 job=setInterval(()=>{
  rows.push(...Lab.compare(Lab.maps[i++],best.id))
  $('info').textContent=i+' / 12 карт'
  $('results').innerHTML='<table><tr><th>Режим</th><th>Сборы</th><th>Получено</th><th>Расход</th><th>Остаток</th><th>Путь</th><th>Жизнь, с</th><th>Дожили</th><th>Δ весов</th></tr>'+Lab.summary(rows).map(r=>'<tr><td>'+names[r.kind]+'</td>'+[r.hits,r.gain,r.spent,r.E,r.path,r.seconds].map(x=>'<td>'+f(x)+'</td>').join('')+'<td>'+f(100*r.alive)+'%</td><td>'+r.drift.toFixed(5)+'</td></tr>').join('')+'</table><p>* Разворот добавлен после основной проверки. Отбор не менялся.</p>'
  if(i===12){clearInterval(job);job=null;$('compare').disabled=false}
  draw()
 },15);draw()
}
reset()
if(location.hash==='#test'){
 $('mode').value='plastic';$('mode').onchange();$('speed').value='10';$('go').click()
 setTimeout(()=>{
  $('stop').click();let ok=s.t>0&&Lab.metrics(s).drift>0
  $('off').click();$('freeze').click();$('move').click()
  let r=canvas.getBoundingClientRect()
  canvas.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width/2,clientY:r.top+r.height/2}))
  let edits=s.sources.length===7&&opt().dir==='off'&&!opt().plastic
  $('reset').click();$('compare').click()
  let poll=setInterval(()=>{if(!job){clearInterval(poll);let v=JSON.parse(data());document.title=JSON.stringify([best.id,ok,edits,s.t,v.rows.length,v.summary.length,v.summary[1].gain])}},100)
 },500)
}
