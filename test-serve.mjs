// Node test-serve.mjs ./dist/engine.mjs
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const engines=process.argv.slice(2)
if(!engines.length)engines.push('./dist/engine.mjs')
for(const file of engines){
 const {Match,COURT_WIDTHS,flightPosition}=await import(pathToFileURL(resolve(file)))
 const eps=1e-6
 const inside=(b,x,z)=>x>=b.minX-eps&&x<=b.maxX+eps&&z>=b.minZ-eps&&z<=b.maxZ+eps
 const close=(a,b)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`)
 const tick=(m,n,dirs)=>{for(let i=0;i<n;i++)m.update(1/60,dirs)}
 const begin=(i,score,width,id,mode='duo',difficulty='normal',rng=()=>.25)=>{
   const m=new Match([id,(id+1)%5],mode,difficulty,()=>{},{width,rng})
   m.server=i;m.p[i].score=score;m.p[1-i].score=score%2?2:1;m.resetPoint()
   return m
 }
 function checkServe(m,i,b){
   assert.equal(m.phase,'rally')
   const ball=m.ball
   assert.equal(ball.from,i);assert.equal(ball.type,'serve')
   assert(inside(b,ball.tx,ball.tz),'outside service court')
   assert(ball.sx*ball.tx<0&&ball.sz*ball.tz<0,'not diagonal')
   const crossing=flightPosition(ball,ball.sz/(ball.sz-ball.tz))
   close(crossing.z,0);assert(crossing.y>1.55,'net clearance')
   assert(ball.duration>0)
 }
 const fresh=new Match()
 assert(fresh.p[0].x>0&&fresh.p[1].x<0,'0-0 position')
 let movement=0,shots=0,bots=0
 for(const i of [0,1])for(const score of [0,1,2,3,4,5,6,7])for(const width of COURT_WIDTHS){
   const m=begin(i,score,width,score%5),s=m.p[i],r=m.p[1-i],b=m.serveBox()
   const dir=(i?-1:1)*(score%2?-1:1)
   assert(s.x*dir>0&&r.x*dir<0&&inside(b,r.x,r.z),'parity error')
   assert(Math.abs(b.minZ)>=1.98*1.1-eps&&Math.abs(b.maxZ)<=6.7*1.1+eps&&Math.abs(b.maxZ)>=1.98*1.1-eps&&Math.abs(b.minZ)<=6.7*1.1+eps)
   assert(b.minX*b.maxX>=-eps&&b.minZ*b.maxZ>0)
   close(b.maxX-b.minX,2.72*1.45*width)
   close(b.maxZ-b.minZ,(6.7-1.98)*1.1)
   const saved=[s.x,s.z],receiverStart=[r.x,r.z]
   for(const p of m.p){
     const stock=p.charges;p.rage=100
     assert(!m.dash(p.i,[1,0]));assert.equal(stock,p.charges)
     assert(!m.active(p.i));assert(!m.press(p.i,6))
   }
   assert(!m.press(r.i,4));assert(!m.press(r.i,5))
   for(const d of [[1,-1],[-1,1],[1,1],[-1,-1]]){
     const start=[r.x,r.z]
     for(let n=0;n<100;n++){
       m.update(1/60,[d,d]);assert(inside(b,r.x,r.z));assert.deepEqual([s.x,s.z],saved)
     }
     assert.notDeepEqual(start,[r.x,r.z])
   }
   assert.notDeepEqual(receiverStart,[r.x,r.z])
   assert(m.press(i,4));m.cancelInput(i);tick(m,60);assert.equal(m.phase,'serve')
   assert(m.action(i,4));checkServe(m,i,b)
   tick(m,1,[[1,0],[1,0]]);assert.notDeepEqual([s.x,s.z],saved)
   const leaveBox=[Math.sign(-r.x),0]
   assert(m.dash(r.i,leaveBox))
   for(let n=0;n<65&&m.phase==='rally'&&inside(b,r.x,r.z);n++)m.update(1/60,[leaveBox,leaveBox])
   assert(!inside(b,r.x,r.z),'receiver still confined after service')
   movement++
 }
 for(const i of [0,1])for(const score of [0,1])for(const width of COURT_WIDTHS)for(const id of [0,1,2,3,4])for(const key of [4,5]){
   const lateral=[]
   for(const x of [-1,0,1]){
     let prev=0
     for(const frames of [0,12,24,36,48,90]){
       const m=begin(i,score,width,id),b=m.serveBox(),s=m.p[i],dirs=[[x,0],[x,0]]
       tick(m,1,dirs);assert(m.press(i,key));tick(m,frames,dirs)
       assert.equal(m.phase,'serve');assert(!m.ball)
       const target=m.serveTarget()
       close(target.charge,Math.min(1,frames/48));assert(inside(b,target.x,target.z))
       assert(m.release(i,key));tick(m,1,dirs);checkServe(m,i,b)
       close(target.x,m.ball.tx);close(target.z,m.ball.tz)
       if(frames<=48)assert(Math.abs(m.ball.tz)>prev,'depth must increase')
       else close(Math.abs(m.ball.tz),prev)
       prev=Math.abs(m.ball.tz)
       assert(!s.chargeInput);shots++
       if(frames===24)lateral.push(m.ball.tx)
     }
   }
   assert(lateral[0]<lateral[1]&&lateral[1]<lateral[2],'lateral aim')
 }
 for(const mode of ['ai','training'])for(const difficulty of ['easy','normal','hard'])for(const score of [0,1])for(const roll of [.01,.3,.55,.99]){
   const m=begin(1,score,1.45,0,mode,difficulty,()=>roll),b=m.serveBox()
   for(let n=0;n<180&&m.phase==='serve';n++)tick(m,1)
   checkServe(m,1,b);bots++
 }
 for(const i of [0,1]){
   const rally=begin(i,2,1.45,0),receiver=rally.p[1-i]
   assert(rally.press(i,4));tick(rally,18)
   rally.paused=true;tick(rally,60);close(rally.serveTarget().charge,.375);rally.paused=false
   assert(rally.release(i,4));tick(rally,1)
   const ball=rally.ball
   receiver.x=ball.tx;receiver.z=ball.tz
   for(let n=0;n<180&&rally.phase==='rally'&&rally.quality(receiver)==='miss';n++)tick(rally,1)
   assert.equal(rally.phase,'rally');assert.notEqual(rally.quality(receiver),'miss')
   assert(rally.action(receiver.i,4,.7));assert.equal(rally.ball.from,receiver.i)
   assert.notEqual(rally.ball.type,'serve')
 }
 const m=new Match()
 for(const winner of [0,0,1,1,0,1,0]){
   assert(m.action(m.server,4));m.point(winner);m.update(20)
   assert.equal(m.server,winner);assert.equal(m.phase,'serve')
   assert(m.p[winner].x*(winner?-1:1)*(m.p[winner].score%2?-1:1)>0)
 }
 const set=begin(1,7,1.45,2);set.action(1,4);set.point(1);set.update(20)
 assert.equal(set.set,2);assert.equal(set.p[1].score,0);assert(set.p[1].x<0)
 console.log('PASS',file,{movement,shots,bots,transitions:8})
}
