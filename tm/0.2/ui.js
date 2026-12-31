"use strict";
const el=id=>document.getElementById(id),fmt=x=>x.toFixed(5),pct=x=>(100*x).toFixed(1)+'%'
const table=(head,rows)=>'<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const labels=['Общая причина','Действие следует сообщению','Независимый шум']
el('channels').innerHTML=table(['Сценарий','MI · нат','CIC · нат'],Lab.channels.map((v,i)=>[labels[i],fmt(v.MI),fmt(v.CIC)]))
el('test').onclick=()=>{let t=Lab.checks();el('checks').textContent=Object.keys(t).map(k=>(t[k]?'✓ ':'✗ ')+k).join(' · ')}
let width=500,started,elapsedMs
const sizes=document.querySelectorAll('[data-w]')
for(let btn of sizes)btn.onclick=()=>{
 width=+btn.dataset.w
 sizes.forEach(x=>x.setAttribute('aria-pressed',x===btn))
 el('size').textContent='2 → '+2*width+' рабочих нейронов · по '+width+' в А и Б. Один переключатель. Всего '+(2*width+1)+' обучаемых связей и 1 смещение.'
}
sizes[3].click()
let runs=[],config,cancel=false
const title=r=>'×'+r.width+' · '+r.seed+' · '+(!r.learn?'Без обучения':r.budget===1?'Один вызов':'Два вызова')
function draw(h){
 let r=h.at(-1)
 el('a').textContent='А　'+pct(r.loadA);el('b').textContent='Б　'+pct(r.loadB)
 el('plots').innerHTML=[['Ошибка MSE','mse'],['Специализация','spec'],['Нагрузка А / Б','loadA','loadB']].map(([name,...keys])=>{
 let max=keys[0]==='mse'?Math.max(.001,...h.map(v=>v.mse)):1
 return '<article>'+name+'<strong>'+keys.map(k=>k.startsWith('load')?pct(r[k]):fmt(r[k])).join(' / ')+'</strong><svg viewBox="0 0 220 88"><path d="M2 4H218M2 44H218M2 84H218" stroke="#345064"/>'+keys.map((k,i)=>'<polyline fill="none" stroke="'+(i?'#ffbd74':'#60e2c3')+'" stroke-width="2" points="'+h.map(v=>(2+216*v.step/config.steps)+','+(84-80*v[k]/max)).join(' ')+'"/>').join('')+'</svg><small>0 — '+fmt(max)+'</small></article>'
 }).join('')
 el('axis').textContent='Шаги 0 — '+config.steps+' · сейчас '+r.step+'. Шкала ошибки меняется. Специализация от 0 до 1.'
}
function select(){
 let j=+el('pick').value,r=runs[j];if(!r)return
 draw(r.history)
 el('actual').textContent=r.neurons+' нейронов · '+r.parameters+' параметров · '+r.trainCalls+' вычислений tanh при обучении и '+r.testCalls+' при проверке.' 
 el('impact').textContent='Ошибка MSE '+fmt(r[el('off').value])+'　·　изменение '+fmt(r[el('off').value]-r.mse)
 el('results').querySelectorAll('tbody tr').forEach((tr,i)=>tr.classList.toggle('sel',j===i))
}
el('pick').onchange=el('off').onchange=select
el('stop').onclick=()=>cancel=true
el('params').onsubmit=async e=>{
 e.preventDefault();cancel=false;runs=[]
 started=performance.now()
 el('actual').textContent=''
 const widths=width===1?[1]:[width,1]
 config={widths,mode:el('mode').value,...Object.fromEntries(['seed','count','steps','rate'].map(k=>[k,+el(k).value]))}
 for(let x of el('params').elements)x.disabled=x.id!=='stop'
 for(let k of ['off','pick','json','csv'])el(k).disabled=true
 el('off').value='mse';el('results').textContent=el('impact').textContent=el('pick').innerHTML=''
 el('bar').value=0
 outer:for(let i=0;i<config.count;i++)for(let width of widths)for(let [budget,learn] of [[1,true],[1,false],[2,true]]){
 let seed=config.seed+i,it=Lab.trial({...config,seed,width},budget,learn),v
 el('status').textContent=title({seed,budget,learn,width})
 while(!(v=it.next()).done){
 let h=v.value
 {
 draw(h);el('bar').value=(runs.length+h.at(-1).step/config.steps)/(3*config.count*widths.length)
 el('time').textContent=Math.round(el('bar').value*100)+'% · '+((performance.now()-started)/1000).toFixed(2)+' с'
 await new Promise(done=>setTimeout(done,5))
 if(cancel)break outer
 }}
 runs.push(v.value)
 }
 for(let x of el('params').elements)x.disabled=x.id==='stop'
 elapsedMs=performance.now()-started
 el('time').textContent=Math.round(el('bar').value*100)+'% · '+(elapsedMs/1000).toFixed(2)+' с'
 el('status').textContent=(cancel?'Остановлено. ':'Готово. ')+'Завершено '+runs.length+' из '+3*config.count*widths.length+' · '+(config.mode==='mixed'?'случайная':'полезная')+' подсказка · шаг '+config.rate
 if(!runs.length){el('plots').innerHTML='';el('a').textContent='А';el('b').textContent='Б';el('axis').textContent='Нет завершённых опытов';return}
 el('pick').innerHTML=runs.map((r,i)=>'<option value="'+i+'">'+title(r)+'</option>').join('')
 el('results').innerHTML=table(['Старт · вариант','MSE','Спец.','Без А · MSE','Без Б · MSE'],runs.map(r=>[title(r),...['mse','spec','offA','offB'].map(k=>fmt(r[k]))]))
 el('results').querySelectorAll('tbody tr').forEach((tr,i)=>tr.onclick=()=>{el('pick').value=i;select()})
 for(let k of ['pick','off','json','csv'])el(k).disabled=false
 select()
}
const units={elapsedMs:'ms total',trainCalls:'tanh',testCalls:'tanh',mse:'target squared',offA:'MSE',offB:'MSE',loadA:'fraction',loadB:'fraction',spec:'absolute fraction difference',activeA:'calls/512',activeB:'calls/512',budget:'modules/example',MI:'nat',CIC:'nat',step:'training examples scheduled'}
function save(ext){
 let data={version:'0.2',elapsedMs,config,units,runs,channels:Lab.channels,stopped:cancel}
 let rows=runs.flatMap(r=>r.history.map(h=>({mode:config.mode,count:config.count,steps:config.steps,rate:config.rate,width:r.width,neurons:r.neurons,parameters:r.parameters,elapsedMs,seed:r.seed,learn:r.learn,budget:r.budget,...h,stopped:cancel})))
 let keys=Object.keys(rows[0])
 let csv=[keys.map(k=>k+(units[k]?' ['+units[k]+']':'')),...rows.map(o=>Object.values(o))].map(a=>a.join(',')).join('\r\n')
 if(location.hash==="#test")return ext==="csv"?csv:JSON.stringify(data)
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ext==='csv'?csv:JSON.stringify(data,null,2)],{type:'application/'+ext}));a.download='TM-LAB-'+config.seed+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
for(let k of ['json','csv'])el(k).onclick=()=>save(k)
el('plots').innerHTML=['Ошибка MSE','Специализация','Нагрузка А / Б'].map(n=>'<article>'+n+'<strong>—</strong></article>').join('')
if(location.hash==='#test'){
 (async()=>{
 sizes[1].click();sizes[2].click();sizes[3].click();el('test').click()
 el('go').click();el('stop').click()
 const wait=async()=>{while(el('go').disabled)await new Promise(r=>setTimeout(r,50))}
 await wait();const stopped=el('status').textContent.startsWith('Остановлено')
 el('go').click();await wait()
 el('off').value='offA';select()
 document.title=JSON.stringify([stopped,el('checks').textContent.split('✓').length-1,runs.length,JSON.parse(save("json")).runs.length,save("csv").trim().split("\n").length,el('impact').textContent.includes(fmt(runs[0].offA)),runs[0].neurons,runs[3].neurons,el('bar').value,runs[0].mse,el('results').querySelectorAll('tbody tr').length])
 })()
}
