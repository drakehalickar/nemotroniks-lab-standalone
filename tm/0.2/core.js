"use strict";
const Lab=(()=>{
function rng(s){return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)}
function mi(q){
 let n=q.flat().reduce((a,b)=>a+b),v=0
 q.forEach((row,i)=>row.forEach((a,j)=>{
  if(a)v+=a/n*Math.log(a*n/((row[0]+row[1])*(q[0][j]+q[1][j])))
 }))
 return v
}
function channel(kind){
 const table=()=>[[0,0],[0,0]],obs=table(),conditional=[]
 for(let s of [0,1]){
  let q=table()
  for(let m of [0,1])for(let noise of [0,1]){
   let a=kind==='cause'?m:kind==='common'?s:noise
   q[m][a]++
   if(m===s)obs[m][a]++
  }
  conditional.push(q)
 }
 return {kind,obs,conditional,MI:mi(obs),CIC:conditional.map(mi).reduce((a,b)=>a+b)/2}
}
function legacy(q){
 let n=q.flat().reduce((a,b)=>a+b),v=0
 q.forEach(row=>row.forEach((a,j)=>{
  if(a)v+=a/n*Math.log((a/(row[0]+row[1]))/((q[0][j]+q[1][j])/(2*n)))
 }))
 return v
}
const channels=['common','cause','noise'].map(channel)
function* trial({seed,steps,rate,mode,width=1},budget,learn){
 let rand=rng(seed),w=[rand()-.5,rand()-.5],g=[rand()-.5,rand()-.5]
 if(![1,10,50,500].includes(width))throw Error('width')
 const extra=rng(seed^0x75eaf923),act=new Float64Array(width*2)
 while(w.length<2*width)w.push(extra()-.5)
 let trainCalls=0,testCalls=0
 function sample(r,i){
  let x=2*r()-1,c=mode==='mixed'?2*r()-1:i?1:-1
  return [x,c,Math.tanh(2*x*(i?1:-1)),r()]
 }
 function pass([x,c,y,u],train=false){
  let p=1/(1+Math.exp(-g[0]-c*g[1])),a=budget===1?+(u<p):p
  let k=[a,1-a],out=[0,0]
  for(let m=0;m<2;m++)if(k[m]){
   for(let j=m;j<w.length;j+=2)out[m]+=act[j]=Math.tanh(w[j]*x)
   out[m]/=width
   if(train)trainCalls+=width
   else testCalls+=width
  }
  let parts=k.map((v,i)=>v*out[i]),d=parts[0]+parts[1]-y
  if(train){
   let h=budget===1?(d*d-.25)*(a-p):2*d*(out[0]-out[1])*p*(1-p)
   g[0]-=rate*h;g[1]-=rate*h*c
   for(let j=0;j<w.length;j++)if(k[j%2])w[j]-=rate*2*d*k[j%2]*(1-act[j]**2)*x
  }
  return [d,parts,a]
 }
 let test=rng(seed^0xad59fc3b),data=Array.from({length:512},(_,i)=>sample(test,i%2))
 function measure(step){
  let mse=0,offA=0,offB=0,share=[0,0],activeA=0
  data.forEach((z,i)=>{
   let [d,[l,r],a]=pass(z)
   mse+=d*d/512;offA+=(d-l)**2/512;offB+=(d-r)**2/512
   share[i%2]+=a/256;activeA+=+(a>0)
  })
  return {step,trainCalls,testCalls,mse,offA,offB,shareA:share[0],shareB:share[1],spec:Math.abs(share[0]-share[1]),activeA,activeB:512*budget-activeA,loadA:activeA/512,loadB:budget-activeA/512}
 }
 let history=[measure(0)]
 for(let i=1;i<=steps;i++){
  let z=sample(rand,+(rand()>.5))
  if(learn)pass(z,true)
  if(i%100===0){history.push(measure(i));yield history}
 }
 return {seed,budget,learn,width,neurons:w.length,parameters:w.length+2,w,g,history,...history.at(-1)}
}
function finish(it){let r;do r=it.next();while(!r.done);return r.value}
function checks(){
 const near=(x,y)=>Math.abs(x-y)<1e-12,L=Math.LN2
 let [f,c,n]=channels,o={seed:42,steps:3000,rate:.08,mode:'clear'}
 let run=()=>finish(trial(o,1,true)),r=run()
 return {'Независимость':near(n.CIC,0)&&near(n.MI,0),'Общая причина':near(f.MI,L)&&near(f.CIC,0),'Канал':near(c.CIC,L),'Среднее вместо суммы':near(legacy(n.conditional[0]),L)&&near(legacy(c.conditional[0]),2*L),'Повтор':JSON.stringify(run())===JSON.stringify(r),'Бюджет':r.history.every(h=>h.activeA+h.activeB===512),'Обучение':r.mse<r.history[0].mse}
}
return {trial,finish,channels,mi,legacy,checks}
})()
if(typeof module!=='undefined')module.exports=Lab
