'use strict'
const $=id=>document.getElementById(id),fmt=x=>x.toFixed(5),sign=x=>(x>0?'+':'')+fmt(x)
const label={learn:'Обучение',random:'Случайные доли',shuffle:'Перемешано',frozen:'Заморозка'}
let runs=[],cancel=false,plan=[],elapsed=0
function chart(id,series,split){
 let a=series.flat(),lo=Math.min(0,...a),hi=Math.max(.000001,...a)
 $(id).innerHTML='<svg viewBox="0 0 320 120" preserveAspectRatio="none"><path d="M0 24H320M0 65H320M0 106H320" stroke="#345064"/>'+
 series.map((s,i)=>'<polyline fill="none" stroke="'+['#60e2c3','#ffa96b','#bf96ff','#6abaff'][i]+'" stroke-width="1.6" points="'+s.map((v,j)=>(319*j/Math.max(1,s.length-1))+','+(108-84*(v-lo)/(hi-lo))).join(' ')+'"/>').join('')+
 (split&&series[0].length>split?'<path d="M'+319*(split-.5)/(series[0].length-1)+' 19v95" stroke="white" stroke-dasharray="4 4"/>':'')+
 '<text x="0" y="14" fill="#adc1cd" font-size="12">Диапазон '+lo.toFixed(3)+' … '+hi.toFixed(3)+'</text></svg>'
}
function plot(r,o){
 chart('trace',[0,1,2,3].map(k=>r.trace.map(row=>row[k])))
 chart('loss',[r.history],o.steps/100)
}
function show(i){
 let r=runs[i],{o,test:t}=r
 plot(r,o)
 $('cur').textContent='№ '+(i+1)+' · '+label[o.kind]+' · старт '+o.seed+' · '+o.blocks+' блоков'
 $('stats').innerHTML=r.neurons+' нейронов · '+r.parameters+' параметров · '+r.ms.toFixed(1)+' мс расчёта<br>Ошибка сети <b>'+fmt(t.mse)+'</b> · повтор последнего '+fmt(t.base)+' · прогноз нулём '+fmt(t.zero)+'<br>После смены смеси '+fmt(r.shift.mse)+' → после адаптации '+fmt(r.after.mse)
 $('grid').innerHTML=t.load.map((v,b)=>'<button style="background:hsl(181 55% '+Math.min(32,10+15*v*o.blocks)+'%)">Блок '+(b+1)+'<br>'+(v*100).toFixed(2)+'%<br>'+sign(t.impact[b])+'</button>').join('')
 let buttons=$('grid').querySelectorAll('button')
 buttons.forEach((btn,b)=>btn.onclick=()=>{$('detail').textContent='Без блока '+(b+1)+' · MSE '+fmt(t.mse+t.impact[b])+' · изменение по датчикам　'+t.delta[b].map((v,k)=>(k+1)+'  '+sign(v)).join('　')})
 buttons[0].click()
}
function journal(){
 $('list').innerHTML='<table><tr><th>Опыт</th><th>Старт</th><th>Блоки</th><th>Параметры</th><th>MSE</th><th>Повтор</th><th>Смена</th><th>После</th><th>мс</th></tr>'+runs.map((r,i)=>'<tr><td><button>№ '+(i+1)+' · '+label[r.o.kind]+(r.o.fixed?'':' · 4 на блок')+'</button></td>'+[r.o.seed,r.o.blocks,r.parameters,...[r.test.mse,r.test.base,r.shift.mse,r.after.mse].map(fmt),r.ms.toFixed(1)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table>'
 $('list').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{show(i);$('charts').scrollIntoView()})
}
async function start(many){
 if(!$('form').reportValidity()||$('go').disabled)return
 let o={seed:+$('seed').value,noise:+$('noise').value,steps:+$('steps').value,blocks:+$('blocks').value,fixed:$('fixed').value==='yes',kind:$('kind').value}
 plan=many?TM.plan(o):[o];runs=[];cancel=false
 for(let k of ['stats','list','grid','detail'])$(k).innerHTML=''
 for(let x of $('form').elements)x.disabled=x.id!=='stop'
 $('save').disabled=true
 let begin=performance.now()
 outer:for(let c of plan){
  let it=TM.run(c),v
  $('cur').textContent=label[c.kind]+' · '+c.blocks+' блоков · старт '+c.seed
  while(!(v=it.next()).done){
   let step=v.value.history.length*100
   $('bar').value=(runs.length+step/(c.steps+400))/plan.length
   $('status').textContent='Опыт '+(runs.length+1)+' / '+plan.length+' · шаг '+step+' · '+((performance.now()-begin)/1000).toFixed(1)+' с'
   if(!many||step===c.steps+400||step===100)plot(v.value,c)
   if(!many||step%500===0||step===c.steps+400){
    await new Promise(done=>setTimeout(done,many?4:25))
    if(cancel)break outer
   }
  }
  runs.push(v.value)
 }
 elapsed=performance.now()-begin
 for(let x of $('form').elements)x.disabled=x.id==='stop'
 $('save').disabled=!runs.length
 $('bar').value=runs.length/plan.length
 $('status').textContent=(cancel?'Остановлено · ':'Готово · ')+runs.length+' / '+plan.length+' · '+(elapsed/1000).toFixed(2)+' с'
 if(runs.length){journal();show(0)}else $('cur').textContent='Прервано до завершения опыта'
}
$('form').onsubmit=e=>{e.preventDefault();start(false)}
$('compare').onclick=()=>start(true)
$('stop').onclick=()=>cancel=true
function data(){return JSON.stringify({version:'0.3',plan,runs,cancel,elapsedMs:elapsed,units:{load:'fraction',delta:'change in channel MSE',impact:'change in mean MSE',ms:'compute milliseconds',history:'MSE per 100 steps'}})}
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data()],{type:'application/json'}));a.download='TM-LAB-03-'+runs[0].o.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
if(location.hash==='#test')(async()=>{
 const wait=async()=>{while($('go').disabled)await new Promise(d=>setTimeout(d,40))}
 $('go').click();$('stop').click();await wait();let stop=cancel&&!runs.length
 $('go').click();await wait();let first=runs[0].test.mse
 $('compare').click();await wait();$('list').querySelectorAll('button')[10].click();$('grid').lastChild.click()
 document.title=JSON.stringify([stop,first,JSON.parse(data()).runs.length,$('grid').children.length,$('detail').textContent.includes('32'),$('bar').value])
})()
