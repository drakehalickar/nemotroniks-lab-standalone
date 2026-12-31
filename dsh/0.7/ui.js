'use strict'
const $=k=>document.getElementById(k),L=Colony,canvas=$('arena'),c=canvas.getContext('2d'),f=x=>x.toFixed(2),pos=p=>[350+p[0]*335,350-p[1]*335]
const CMP_GENS=5
let s,timer,job,rows=[],historyLog,events
function circle(p,r,col,fill=true){c.beginPath();c.arc(...p,r,0,2*Math.PI);c.fillStyle=c.strokeStyle=col;if(fill)c.fill();else c.stroke()}
function line(p,q,col){c.beginPath();c.moveTo(...p);c.lineTo(...q);c.strokeStyle=col;c.stroke()}
function draw(){
 c.clearRect(0,0,700,700);c.lineWidth=1
 for(let i=15;i<=685;i+=67){line([15,i],[685,i],'#173343');line([i,15],[i,685],'#173343')}
 for(let b of s.food){
  let p=pos(b.p),col=b.ready<=s.t?'#67d9ff':'#30485a'
  circle(p,6,col,false);circle(p,2,col)
 }
 let alive=s.cells.filter(a=>a.E>0),g=L.contacts(alive)
 if(s.link)for(let a of alive)if(a.peer!==null)line(pos(a.p),pos(s.cells[a.peer].p),'#a388fa99')
 for(let a of s.cells.filter(x=>!x.E)){
  let [x,y]=pos(a.p)
  for(let d of [-4,4])line([x-4,y+d],[x+4,y-d],'#758593')
 }
 for(let a of alive){
  let p=pos(a.p)
  circle(p,10,'#07131c');circle(p,8,'hsl('+1.5*a.E+' 80% 60%)')
  line(p,[p[0]+12*a.m[0],p[1]-12*a.m[1]],'#fff')
 }
 let a=s.cells[+$('pick').value],r=L.report(s)
 c.lineWidth=2;circle(pos(a.p),14,'#fff',false)
 $('unit').innerHTML='Поколение '+a.gen+' · предок '+(a.parent===null?'—':'№'+(a.parent+1))+(a.elite?' · элита':'')+'<br>Заряд '+f(a.E)+' · сборов '+a.hits+'<br>Скорость '+f(Math.hypot(...a.v))+' · путь '+f(a.path)+'<br>Возраст '+f(a.age*.05)+' с · приспособленность '+f(L.fitness(a))+'<br>Сосед '+(a.E&&a.peer!==null?'№'+(a.peer+1):'—')+' · вход от соседа '+f(a.E&&s.link ? .5*a.signal : 0)+'<br>Δ весов '+Lab.metrics(a).drift.toFixed(5)
 $('num').textContent=r.alive+' / '+s.n+' · '+Math.round(100*r.alive/s.n)+'%'
 $('metrics').innerHTML='Получено '+f(r.gain)+' · расход '+f(r.spent)+'<br>Пар сейчас '+g.pairs.length+' · групп '+g.groups+'<br>'+r.neurons+' нейронов · '+r.connections+' связей<br>Поколений завершено '+s.genLog.length+' · лучший балл '+f(r.best)
 $('status').textContent=f(s.t*.05)+' / '+f(s.genTicks*.05)+' с · поколение '+s.gen+' / '+s.maxGen+' · '+(s.done?'готово':timer?'идёт':'пауза')
 $('go').disabled=!!timer||s.done;$('stop').disabled=!timer&&!job;$('gens').disabled=!s.evolve
 let h=$('plot').getContext('2d');h.clearRect(0,0,450,108);h.beginPath()
 let span=s.genTicks*s.maxGen
 for(let v of historyLog)h.lineTo(v.total/span*450,103-98*v.alive/s.n)
 h.strokeStyle='#60e2c3';h.lineWidth=3;h.stroke()
}
function pause(){clearInterval(timer);timer=null}
function reset(){
 pause();s=L.make(+$('count').value,+$('seed').value,$('link').checked,$('plastic').checked,$('evolve').checked,{maxGen:+$('gens').value})
 $('pick').innerHTML=s.cells.map(a=>'<option value="'+a.i+'">№ '+(a.i+1)+'</option>').join('')
 historyLog=[L.report(s)];events=[{t:0,link:s.link,plastic:s.plastic,evolve:s.evolve}];draw()
}
$('pick').onchange=draw
canvas.onclick=e=>{
 let r=canvas.getBoundingClientRect(),d=a=>{let [x,y]=pos(a.p);return Math.hypot(x-(e.clientX-r.left)*700/r.width,y-(e.clientY-r.top)*700/r.height)}
 $('pick').value=s.cells.reduce((a,b)=>d(a)<d(b)?a:b).i;draw()
}
$('reset').onclick=$('count').onchange=$('seed').onchange=$('gens').onchange=$('evolve').onchange=reset
for(let k of ['link','plastic'])$(k).onchange=()=>{s[k]=$(k).checked;events.push({t:s.t,total:s.total,gen:s.gen,link:s.link,plastic:s.plastic});draw()}
$('go').onclick=()=>{
 timer=setInterval(()=>{
  for(let i=0;i<2*+$('speed').value&&!s.done;i++){
   let g=s.gen
   L.tick(s)
   if(s.gen!==g)events.push({t:0,total:s.total,gen:s.gen,event:'generation'})
   if(s.total%10===0)historyLog.push(L.report(s))
  }
  if(s.done)pause()
  draw()
 },100);draw()
}
$('stop').onclick=()=>{pause();clearInterval(job);job=null;$('compare').disabled=false;draw()}
function table(){
 $('table').innerHTML='<table><tr><th>Клетки</th><th>Связь</th><th>Пластичность</th><th>Карт</th><th>Живы</th><th>Питание</th><th>Расход</th><th>Пары</th><th>Группы</th><th>Разброс</th><th>Возраст, такты</th><th>мс</th></tr>'+L.summary(rows).map(v=>'<tr>'+[v.n,v.link?'да':'нет',v.plastic?'да':'нет',v.count,f(v.alive/v.n*100)+'%',...[v.gain,v.spent,v.pairs,v.groups,v.sd,v.meanAge,v.ms].map(f)].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</table>'
}
$('compare').onclick=()=>{
 let plan=L.plan(),a,ms=0
 rows=[];$('compare').disabled=true;table()
 job=setInterval(()=>{
  let start=performance.now()
  if(!a)a=L.make(...plan[rows.length],true,{maxGen:CMP_GENS})
  for(let i=0;i<100&&!a.done;i++)L.tick(a)
  ms+=performance.now()-start
  if(a.done){
   rows.push({...L.report(a),ms});a=null;ms=0;table()
   if(rows.length===plan.length){clearInterval(job);job=null;$('compare').disabled=false}
  }
  $('progress').textContent=rows.length+' / '+plan.length+' · '+CMP_GENS+' поколений'
  $('stop').disabled=!job&&!timer
 },5);draw()
}
const data=()=>JSON.stringify({version:'0.7',dt:Lab.dt,state:s,current:L.report(s),events,historyLog,rows,summary:L.summary(rows)})
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data()],{type:'application/json'}));a.download='TM07-'+s.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
reset()
if(location.hash==='#test'){
 $('count').value=64;reset();$('go').click()
 setTimeout(()=>{
  $('stop').click();let ok=s.t>0&&!timer&&s.n===64
  $('link').click();$('plastic').click();$('pick').value=5;draw()
  let controls=!s.link&&!s.plastic&&$('unit').textContent.length>20
  $('reset').click();$('compare').click()
  let poll=setInterval(()=>{if(!job){clearInterval(poll);let v=JSON.parse(data());document.title=JSON.stringify([ok,controls,s.gen,v.rows.length,v.summary.length,v.rows.at(-1).alive,v.rows.at(-1).gain])}},100)
 },400)
}
