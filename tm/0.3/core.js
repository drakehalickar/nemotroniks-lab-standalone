'use strict'
const TM=(()=>{
const arr=(n,f=()=>0)=>Array.from({length:n},(_,i)=>f(i))
const sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>sum(a)/a.length
function rng(s){return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}}
function stream(o,part,n){
 const changed=part>=2,m=rng(o.seed^(changed?997:101)),mix=arr(4,()=>arr(3,()=>m()*2-1))
 const source=arr(3,j=>rng(o.seed^(1234567+part*901+j*57))),noise=rng(o.seed^(4444+part)),shuffle=rng(o.seed^(8900+part))
 const phase=source.map(r=>r()*6.28)
 let rows=arr(n+6,()=>{
  const z=phase.map((v,j)=>Math.sin(phase[j]+= [0.12,0.48,1.17][j]+.12*(source[j]()-.5)))
  return mix.map(row=>sum(row.map((a,j)=>a*z[j]))*.7+o.noise*(noise()*2-1))
 })
 if(o.kind==='shuffle')for(let i=rows.length-1;i>0;i--){
  let j=Math.floor(shuffle()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]
 }
 return rows
}
function model(o){
 const B=o.blocks,H=o.fixed?64:B*4,W=H/B,r=rng(o.seed^773355)
 const weights=arr(H,()=>arr(29,()=>(r()-.5)*.5)),h=arr(H),scale=1/Math.sqrt(H),q=Math.sqrt(W)
 let random=rng(o.seed^99003)
 function pass(rows,t,update){
  const x=rows.slice(t-6,t).flat(),z=arr(B),parts=arr(B,()=>arr(4))
  for(let j=0;j<H;j++){
   const b=Math.floor(j/W),w=weights[j]
   let v=0
   for(let i=0;i<24;i++)v+=x[i]*w[i]
   h[j]=Math.tanh(v);z[b]+=h[j]*w[28]/q
   for(let k=0;k<4;k++)parts[b][k]+=h[j]*w[24+k]*scale
  }
  if(o.kind==='random')for(let b=0;b<B;b++)z[b]=(random()-.5)*.6
  let mx=Math.max(...z),ex=z.map(v=>Math.exp(v-mx)),total=sum(ex),gate=ex.map(v=>v/total)
  let y=arr(4)
  for(let b=0;b<B;b++)for(let k=0;k<4;k++)y[k]+=parts[b][k]*=B*gate[b]
  const e=y.map((v,k)=>v-rows[t][k]),loss=avg(e.map(v=>v*v))
  if(update&&o.kind!=='frozen'){
   const rate=.025
   for(let b=0;b<B;b++){
    let dz=0
    if(o.kind!=='random')for(let k=0;k<4;k++)dz+=.5*e[k]*(parts[b][k]-gate[b]*y[k])
    for(let j=b*W;j<(b+1)*W;j++){
     let w=weights[j],dh=dz*w[28]/q
     for(let k=0;k<4;k++){
      let d=.5*e[k]*B*gate[b]*scale
      dh+=d*w[24+k];w[24+k]-=rate*d*h[j]
     }
     w[28]-=rate*dz*h[j]/q
     let d=rate*dh*(1-h[j]*h[j])
     for(let i=0;i<24;i++)w[i]-=d*x[i]
    }
   }
  }
  return {parts,gate,y,e,loss}
 }
 return {weights,pass,reset:(key=99004)=>{random=rng(o.seed^key)}}
}
function score(net,rows,B){
 net.reset();let n=rows.length-6,load=arr(B),delta=arr(B,()=>arr(4)),base=0,zero=0,mse=0
 for(let t=6;t<rows.length;t++){
  const {parts,gate,e,loss}=net.pass(rows,t,false)
  mse+=loss/n;zero+=avg(rows[t].map(x=>x*x))/n
  for(let k=0;k<4;k++)base+=(rows[t][k]-rows[t-1][k])**2/(4*n)
  for(let b=0;b<B;b++){
   load[b]+=gate[b]/n
   for(let k=0;k<4;k++)delta[b][k]+=((e[k]-parts[b][k])**2-e[k]**2)/n
  }
 }
 return {mse,base,zero,load,delta,impact:delta.map(avg)}
}
function* run(o){
 let net=model(o),history=[],ms=0,trace
 for(let phase=0;phase<2;phase++){
  net.reset(phase?99005:99003)
  let tic=performance.now(),n=phase?400:o.steps,rows=stream(o,phase*2,n)
  if(!phase)trace=rows.slice(0,96)
  ms+=performance.now()-tic
  for(let i=0;i<n;i+=100){
   tic=performance.now();let loss=0
   for(let t=i+6;t<i+106;t++)loss+=net.pass(rows,t,true).loss/100
   history.push(loss);ms+=performance.now()-tic
   yield {history,trace}
  }
  tic=performance.now()
  if(!phase){
   var test=score(net,stream(o,1,400),o.blocks),shift=score(net,stream(o,3,400),o.blocks)
  }else var after=score(net,stream(o,3,400),o.blocks)
  ms+=performance.now()-tic
 }
 return {o,ms,neurons:net.weights.length,parameters:net.weights.length*29,history,trace,test,shift,after}
}
function plan(o){return [0,1,2].flatMap(i=>[4,16,32].flatMap(blocks=>['learn','shuffle','frozen','random','wide'].map(k=>({...o,seed:o.seed+i,blocks,kind:k==='wide'?'learn':k,fixed:k!=='wide'}))))}
function finish(it){let t;do t=it.next();while(!t.done);return t.value}
return {model,stream,score,run,plan,finish,avg}
})()
if(typeof module!=='undefined')module.exports=TM

