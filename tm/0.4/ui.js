'use strict'
const L=BodyLab,$=k=>document.getElementById(k),fmt=x=>x.toFixed(4),green='#60e2c3',gold='#ffbb73'
let s,frames,events,series=[],timer,job,settings
const opts=()=>({open:$('open').checked,freeze:$('freeze').checked,short:$('short').checked})
function ctx(id){let c=$(id).getContext('2d');c.clearRect(0,0,c.canvas.width,c.canvas.height);return c}
function line(c,a,b,col,w=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function dot(c,p,r,col){c.beginPath();c.arc(...p,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
const pos=([x,y])=>[340+x*310,340-y*310]
function draw(){
 let c=ctx('arena')
 for(let i=30;i<=650;i+=62){line(c,[30,i],[650,i],'#173344');line(c,[i,30],[i,650],'#173344')}
 c.strokeStyle=s.contact.some(Boolean)?gold:'#387080';c.strokeRect(18,18,644,644)
 let f=frames.slice(-250)
 f.forEach((a,i)=>{if(i)line(c,pos(f[i-1].p),pos(a.p),'rgba(96,226,195,'+(.15+.85*i/f.length)+')',3)})
 let p=pos(s.p);dot(c,p,22,'#65efd825');dot(c,p,12,green);dot(c,p,6,'#0b2e39')
 let m=$('open').checked?[0,0]:f.at(-1)?.applied||[0,0]
 let a=Math.atan2(-m[1],m[0]),b=[p[0]+60*m[0],p[1]-60*m[1]]
 if(Math.hypot(...m)>.05){line(c,p,b,gold,4);for(let d of [-.55,.55])line(c,b,[b[0]-10*Math.cos(a+d),b[1]-10*Math.sin(a+d)],gold,3)}
 c=ctx('trace')
 ;['p','command'].forEach((key,j)=>{
  let y=52+j*105;line(c,[0,y],[500,y],'#315366')
  f.forEach((v,i)=>{if(i)for(let k=0;k<2;k++)line(c,[(i-1)*2,y-f[i-1][key][k]*46],[2*i,y-v[key][k]*46],k?gold:green,2)})
 })
 c=ctx('net')
 let nodes=s.links.map((_,i)=>[250+223*Math.cos(i*Math.PI/12),135+116*Math.sin(i*Math.PI/12)])
 s.links.forEach((row,i)=>row.forEach(l=>line(c,nodes[l.j],nodes[i],'rgba(140,206,240,'+(.06+Math.abs(l.w)*.37)+')')))
 nodes.forEach((p,i)=>dot(c,p,4+7*Math.abs(s.past[0][i]),s.past[0][i]>=0?green:gold))
 $('clock').textContent=(s.t*.02).toFixed(2)+' / 30 с · '+(timer?'идёт':s.t===1500?'завершено':'пауза')
 $('meter').textContent='Путь '+fmt(s.path)+' · усилие² × с '+fmt(s.effort)+' · Δ весов '+fmt(L.drift(s))+' · контакты '+s.hits
 $('go').disabled=!!timer||s.t>=1500;$('kick').disabled=s.t>=1500;$('stop').disabled=!timer&&!job
}
function pause(){clearInterval(timer);timer=null;draw()}
function reset(){
 clearInterval(job);job=null;$('compare').disabled=false;series=[];settings=null;$('results').textContent=''
 clearInterval(timer);timer=null
 let n=+$('seed').value
 if(!Number.isInteger(n)||n<0||n>999999)$('seed').value=42
 s=L.make(+$('seed').value,+$('eta').value,+$('drag').value)
 frames=[];events=[{step:0,...opts()}];draw()
}
$('go').onclick=()=>{timer=setInterval(()=>{frames.push(L.step(s,opts()));if(s.t===1500)pause();else draw()},20);draw()}
$('stop').onclick=()=>{clearInterval(job);job=null;$('compare').disabled=false;pause()}
$('kick').onclick=()=>{L.kick(s);events.push({step:s.t,kick:true});draw();if(!timer)$('go').click()}
$('reset').onclick=reset
for(let id of ['freeze','open'])$(id).onchange=()=>{events.push({step:s.t,...opts()});draw()}
for(let id of ['seed','eta','drag','short'])$(id).onchange=reset
$('preset').onchange=()=>{$('seed').value=$('preset').value;reset()}
const names={live:'Петля',fixed:'Фикс.',off:'Без тяги',replay:'Повтор',short:'20 мс'}
$('compare').onclick=()=>{
 series=[];settings={seed:s.seed,eta:s.eta,drag:s.drag}
 $('compare').disabled=true
 job=setInterval(()=>{
  let i=series.length
  series.push(L.experiment(settings.seed+Math.floor(i/5),L.modes[i%5],settings.eta,settings.drag))
  $('results').innerHTML='<p>Готово '+series.length+'/15 · трение '+settings.drag+' · шаг '+settings.eta+'</p><table><tr><th>Старт</th><th>Режим</th><th>Путь</th><th>Энергия</th><th>Δ весов</th><th>Гц X</th><th>Δ команд</th><th>Пик разрыва</th><th>Через 5 с</th></tr>'+series.map(r=>'<tr><td>'+r.seed+'</td><td>'+names[r.kind]+'</td>'+[r.path,r.meanK,r.drift,r.rhythm?.Hz,r.motorDelta,r.peak,r.end].map(v=>'<td>'+(v==null?'—':fmt(v))+'</td>').join('')+'</tr>').join('')+'</table>'
  if(series.length===15){clearInterval(job);job=null;$('compare').disabled=false}
  draw()
 },10);draw()
}
const data=()=>JSON.stringify({version:'0.4',dt:L.dt,state:s,frames,events,settings,series})
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data()],{type:'application/json'}));a.download='TM04-'+s.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
reset()
if(location.hash==='#test'){
 $('go').click()
 setTimeout(()=>{
  $('stop').click();let paused=!timer&&s.t>0;$('reset').click();$('open').click();$('freeze').click();$('kick').click()
  setTimeout(()=>{
   $('stop').click();let ok=s.t>0&&s.effort===0&&L.drift(s)===0&&events.some(e=>e.kick)
   $('compare').click()
   let poll=setInterval(()=>{if(!job){clearInterval(poll);document.title=JSON.stringify([paused,ok,JSON.parse(data()).series.length,$('results').querySelectorAll('tr').length,$('arena').getContext('2d').getImageData(...pos(s.p),1,1).data[3]])}},100)
  },300)
 },300)
}
