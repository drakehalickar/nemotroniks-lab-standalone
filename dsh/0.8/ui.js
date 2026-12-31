'use strict'
const $=k=>document.getElementById(k),L=Colony,canvas=$('arena'),g=canvas.getContext('2d'),f=x=>x.toFixed(2)
let s,timer=null,job=null,acc={}
const pos=p=>[350+p[0]*335,350-p[1]*335]
function circle(p,r,col,fill){g.beginPath();g.arc(p[0],p[1],r,0,2*Math.PI);g.fillStyle=g.strokeStyle=col;if(fill!==false)g.fill();else g.stroke()}
function line(p,q,col,dash){g.save();g.setLineDash(dash||[]);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.strokeStyle=col;g.stroke();g.restore()}
function modeInfo(){const m=$('mode').value;return {mode:m.startsWith('pair')?'pair':m,link:m==='pair-link'}}
function reset(){
 clearInterval(timer);timer=null
 const mi=modeInfo()
 s=L.make({mode:mi.mode,link:mi.link,plastic:$('plastic').checked,hidden:16,gens:Infinity,genTicks:800,foodEvery:120,seed:+$('seed').value,colonies:1,eatR:.115,plasticSig:false})
 draw()
}
function draw(){
 const col=s.colonies[0]
 g.clearRect(0,0,700,700);g.lineWidth=1
 for(let i=15;i<=685;i+=67){line([15,i],[685,i],'#173343');line([i,15],[i,685],'#173343')}
 const fp=pos(col.food.p)
 circle(fp,.115*335,'#67d9ff22');circle(fp,6,'#67d9ff');circle(fp,2,'#67d9ff')
 const alive=col.cells.filter(c=>c.E>0)
 if(s.cfg.link&&alive.length>1)for(let i=0;i<alive.length;i++)for(let j=i+1;j<alive.length;j++)line(pos(alive[i].p),pos(alive[j].p),'#a388fa99',[5,5])
 col.cells.forEach((c,i)=>{
  const p=pos(c.p)
  if(c.E<=0){for(const d of [-5,5])line([p[0]-5,p[1]+d],[p[0]+5,p[1]-d],'#758593');return}
  circle(p,12,'#07131c');circle(p,9,s.cfg.mode!=='pair'?'hsl('+(1.4*c.E)+' 80% 60%)':i===0?'hsl(172 70% 55%)':'hsl(28 90% 62%)')
  line(p,[p[0]+14*c.m[0],p[1]-14*c.m[1]],'#fff')
 })
 $('status').textContent=(s.t*.05).toFixed(1)+' с · '+(s.done?'колония погибла':timer?'идёт':'пауза')
 const n=col.cells.length
 $('live').innerHTML='Тактов '+s.t+' · живых '+alive.length+' / '+n+'<br>Корм на клетку '+f((s.fedTicks||0)/n)+' тактов<br>Заряд на клетку '+f(avg(col.cells,c=>c.E))+' · собран '+f(avg(col.cells,c=>c.gain))
 $('unit').innerHTML=col.cells.map((c,i)=>{
  const x=L.sensorInput(s.cfg,c,col)
  const role=s.cfg.mode==='single-full'?'x и y':s.cfg.mode==='single-x'?'x':s.cfg.mode==='single-y'?'y':i===0?'x':'y'
  return '<b>№'+(i+1)+' · '+role+'</b><br>заряд '+f(c.E)+' · '+(c.E>0?'жив':'погиб')+' · тактов на корме '+c.hits+'<br>сенсор '+f(x[0])+(x[1]?' / '+f(x[1]):'')+' · принято '+f(c.recv)+' · сигнал '+f(c.signal)+'<br>мотор '+f(c.m[0])+' / '+f(c.m[1])
 }).join('<hr>')
 $('go').disabled=!!timer||s.done;$('stop').disabled=!timer
}
const avg=(arr,fn)=>arr.reduce((a,c)=>a+fn(c),0)/(arr.length||1)
$('go').onclick=()=>{if(s.done)reset();if(timer)return;timer=setInterval(()=>{
 const n=5*(+$('speed').value)
 for(let i=0;i<n&&!s.done;i++)L.tick(s)
 if(s.done){clearInterval(timer);timer=null}
 draw()
},100);draw()}
$('stop').onclick=()=>{clearInterval(timer);timer=null;draw()}
$('reset').onclick=reset
$('mode').onchange=reset;$('seed').onchange=reset;$('plastic').onchange=reset

// ---- Полный протокол в браузере (тот же, что experiment.js) ----
const GENS=100,P=24,SEEDS=[901,902,903,904,905],TEST_SEEDS=Array.from({length:20},(_,i)=>5001+i)
const CONDS=[
 {name:'pair-link',mode:'pair',link:true,hidden:16},
 {name:'pair-nolink',mode:'pair',link:false,hidden:16},
 {name:'single-full-16',mode:'single-full',link:false,hidden:16},
 {name:'single-full-32',mode:'single-full',link:false,hidden:32},
 {name:'single-x',mode:'single-x',link:false,hidden:16},
 {name:'single-y',mode:'single-y',link:false,hidden:16},
]
function cfgFor(cond,seed){return {mode:cond.mode,link:cond.link,hidden:cond.hidden,gens:GENS,colonies:P,genTicks:800,foodEvery:120,plastic:true,plasticSig:false,mutRate:.2,mutSigma:.12,eatR0:.6,eatR:.115,seed}}
function evGenomes(testBase,genomes,link){let fed=0,alive=0,n=0;for(const sd of TEST_SEEDS){const r=L.testRun({...testBase,link},[genomes],sd);fed+=r.fedTicks;alive+=r.alive;n+=r.cells}return {fed:fed/n,alive:alive/n*100}}
function renderCompare(){
 const names=CONDS.map(c=>c.name)
 $('table').innerHTML='<table><tr><th>Условие</th><th>Опытов</th><th>Обучение, корм/такт</th><th>Тест: корм/такт</th><th>Тест: живы</th><th>Канал разорван: корм/такт</th><th>живы</th></tr>'+
  names.filter(n=>acc[n]).map(n=>{const v=acc[n],nFit=v.fit/v.n,nFed=v.fed/v.n,nAlive=v.alive/v.n;return '<tr><td>'+n+'</td><td>'+v.n+'</td><td>'+nFit.toFixed(1)+'</td><td>'+nFed.toFixed(1)+'</td><td>'+nAlive.toFixed(0)+'%</td><td>'+(v.ablN?(v.abl/v.ablN).toFixed(1):'—')+'</td><td>'+(v.ablN?(v.ablAlive/v.ablN).toFixed(0)+'%':'—')+'</td></tr>'}).join('')+'</table>'
}
function startJob(){
 const cond=CONDS[job.ci],seed=SEEDS[job.si],cfg=cfgFor(cond,seed)
 job.cond=cond;job.seed=seed;job.cfg=cfg;job.state=L.make(cfg)
 stepJob()
}
function stepJob(){
 if(!job)return
 const st=job.state,t0=performance.now()
 while(!st.done&&performance.now()-t0<25)L.tick(st)
 if(!st.done){setTimeout(stepJob,0);return}
 const cond=job.cond,cfg=job.cfg
 const ranked=st.colonies.slice().sort((a,b)=>L.colonyFitness(b)-L.colonyFitness(a)||a.idx-b.idx)
 const genomes=ranked[0].cells.map(c=>Lab.genome(c))
 const testBase={...cfg,gens:1,eatR0:null,plastic:false}
 const a=acc[cond.name]||(acc[cond.name]={n:0,fit:0,fed:0,alive:0,abl:0,ablAlive:0,ablN:0})
 const mf=st.genLog.at(-1).meanFit,primary=cond.mode==='pair'?cond.link:false
 const t1=evGenomes(testBase,genomes,primary)
 a.n++;a.fit+=mf;a.fed+=t1.fed;a.alive+=t1.alive
 if(cond.mode==='pair'){const t2=evGenomes(testBase,genomes,!primary);a.abl+=t2.fed;a.ablAlive+=t2.alive;a.ablN++}
 renderCompare()
 job.si++
 if(job.si>=SEEDS.length){job.si=0;job.ci++}
 const done=job.ci*SEEDS.length+job.si,total=CONDS.length*SEEDS.length
 $('progress').textContent=done+' / '+total+' опытов';$('bar').value=done/total*100
 if(job.ci>=CONDS.length){$('compare').disabled=false;$('progress').textContent='готово';$('bar').value=100;job=null;return}
 setTimeout(startJob,0)
}
$('compare').onclick=()=>{
 if(job)return
 acc={};renderCompare();$('compare').disabled=true;job={ci:0,si:0};$('progress').textContent='0 / '+(CONDS.length*SEEDS.length)+' опытов';$('bar').value=0
 startJob()
}
$('save').onclick=()=>{
 const data=JSON.stringify({version:'0.8',mode:$('mode').value,dt:Lab.dt,report:L.report(s),acc},null,2)
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download='TM08-'+$('seed').value+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
reset()
if(location.hash==='#test'){
 const t=L.make({mode:'pair',link:true,plastic:true,hidden:8,gens:1,genTicks:60,foodEvery:30,colonies:2,seed:901,eatR0:null})
 while(!t.done)L.tick(t)
 const r=t.genLog[0]
 document.title=JSON.stringify([r.cells===4,r.alive,r.fedTicks,typeof Lab.genome])
}
