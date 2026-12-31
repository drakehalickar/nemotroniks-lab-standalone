const L=require('./core'),assert=require('node:assert/strict')
function H(a){let n=a.reduce((a,b)=>a+b);return -a.reduce((v,x)=>v+(x?x/n*Math.log(x/n):0),0)}
let near=(a,b)=>assert(Math.abs(a-b)<1e-11)
for(let [a,b,c,d] of [[1,1,1,1],[2,0,0,2],[3,5,2,9],[0,1,3,7]]){
 let q=[[a,b],[c,d]],m=H([a+b,c+d])+H([a+c,b+d])-H(q.flat())
 near(L.mi(q),m);near(L.legacy(q),m+Math.LN2)
}
assert(Object.values(L.checks()).every(Boolean))
for(let mode of ['clear','mixed'])for(let [budget,learn] of [[1,true],[1,false],[2,true]]){
 let rows=[42,43,44].map(seed=>L.finish(L.trial({mode,seed,steps:3000,rate:.08},budget,learn)))
 for(let r of rows){
 assert.equal(r.history.length,31)
 for(let h of r.history){
 assert.equal(h.activeA+h.activeB,512*budget)
 assert(h.spec>=0&&h.spec<=1&&h.mse>=0&&h.mse<=4)
 if(!learn)near(h.mse,r.history[0].mse)
 }
 // Independent replay of held-out predictions using integer arithmetic for PRNG
 let s=BigInt((r.seed^0xad59fc3b)>>>0),u=()=>Number(s=(1664525n*s+1013904223n)%4294967296n)/4294967296
 let err=[0,0,0]
 for(let j=0;j<512;j++){
 let x=u()*2-1,t=j%2?1:-1,c=mode==='clear'?t:2*u()-1,v=u()
 let z=Math.exp(r.g[0]+r.g[1]*c),p=z/(1+z),a=budget===1?Number(v<p):p
 let A=a*Math.tanh(x*r.w[0]),B=(1-a)*Math.tanh(x*r.w[1])
 ;[A+B,B,A].forEach((y,i)=>err[i]+=(y-t*Math.tanh(2*x))**2/512)
 }
 ;[r.mse,r.offA,r.offB].forEach((v,i)=>near(v,err[i]))
 }
 console.log(mode,budget,learn,...['mse','spec','offA','offB'].map(k=>rows.reduce((s,r)=>s+r[k],0)/3))
}
console.log('PASS')

