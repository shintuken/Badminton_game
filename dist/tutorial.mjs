// Tutorial uses the real flight and combat engine. Incoming feeds stop at a hittable position.
import {Match} from './engine.mjs'
import {RescueMatch} from './rescue-engine.mjs'
import {chargeFraction} from './charge-config.mjs'
import {DASH_BALANCE} from './skill-balance.mjs'
export const LESSONS=[
 ['Chào mừng','Chào bạn! Mình là Lyra. Cùng tập vài động tác để sẵn sàng thi đấu nhé!'],
 ['Di chuyển','Dùng {move} để chạy vào vòng vàng trên sân.'],
 ['Giao cầu','Ngắm ngang bằng {move}. Giữ {j} tích lực, thả để giao chéo sân.'],
 ['Bỏ nhỏ','Chạm nhẹ {j} rồi thả. Đưa cầu rơi vào vòng vàng sát lưới nhé!'],
 ['Phông cầu','Giữ {j} để tích lực, rồi thả để đưa cầu tới vòng vàng cuối sân.'],
 ['Đập cầu','Giữ {k} để tích lực và thả khi cầu cao. Đập vào vòng vàng giữa sân nhé!'],
 ['Lướt cứu cầu','Bấm {shift} để lướt tới cầu.'],
 ['Tuyệt kỹ','Khi thi đấu, đánh cầu sẽ tích nộ. Mình đã nạp đầy thanh nộ cho bạn! Bấm {l} để tung Phong Vũ Đảo Nhịp.'],
 ['Thử thách cuối','Bạn đã học xong các động tác cơ bản! Giờ hãy thắng 3 pha cầu trước mình để hoàn thành khóa huấn luyện nhé.']
]
export const TARGETS={1:{x:2.6,z:4,r:0.8},3:{x:0,z:-1.2,r:.65},4:{x:0,z:-6.25,r:.85},5:{x:0,z:-4.8,r:.85},6:{x:3.2,z:4,r:.85}}
export function landingOK(lesson,b){const t=TARGETS[lesson];return b?.from===0&&b.tz<0&&(![3,4,5].includes(lesson)||(Math.hypot(b.tx-t.x,b.tz-t.z)<=t.r&&(lesson===5?b.type==='smash':lesson===4?b.type==='clear':['drop','net'].includes(b.type))))}
export class TutorialMatch extends Match{
 constructor(ids,mode,difficulty,event,opts){super(ids,mode,difficulty,event,opts);this.lesson=true;this.stage=0;this.state='dialog';this.dashed=false}
 ai(){} // NPC only feeds on cue.
 prepare(stage){
  const old={x:this.p[0].x,z:this.p[0].z}
  this.stage=stage;this.state=stage===0||stage===8?'dialog':stage===1?'ready':'position'
  this.server=1;this.resetPoint();this.p.forEach(p=>{p.rage=0;p.stamina=100;p.cd=0;p.moving=false;p.dx=p.dz=0;p.frost=0;p.ult=0;p.charges=DASH_BALANCE.maxCharges;p.recharge=0});this.holes=[];this.dashed=false
  if(this.state==='position'){
   Object.assign(this.p[0],old)
   this.stand={x:stage===6?1.5:0,z:stage===3?2:4}
  }
 }
 beginFeed(){
  if(this.stage===2){this.server=0;this.state='ready';this.placeServe();this.event('serve',0);return}
  this.p[1].z=this.stage===4?-1.7:-5
  this.launch(1,'serve','good',0)
  const b=this.ball,x=this.stage===6?3.2:0,z=this.stage===3?2:4
  Object.assign(b,{type:'clear',tx:x/.83,tz:(z-b.sz*(1-.83))/.83,arc:this.stage===5?3.6:2.9,duration:1.65})
  this.state='feed'
 }
 // Use ordinary movement for setup, clamping the final step so the player stops exactly in range.
 walkTo(p,target,dt){
  const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz)
  if(d<=.045){p.x=target.x;p.z=target.z;this.move(p,0,0,dt);return true}
  this.move(p,dx,dz,dt)
  if((target.x-p.x)*dx+(target.z-p.z)*dz<=0){p.x=target.x;p.z=target.z;this.move(p,0,0,dt);return true}
  return false
 }
 tickInput(i,dt){const p=this.p[i],c=p.chargeInput;if(i!==0||!c)return;if(c.held){const old=c.age;c.age=Math.min(c.max,c.age+dt);if(old<c.max&&c.age===c.max)this.event('chargeMax',i)}if(c.release){p.chargeInput=null;this.action(i,c.key,chargeFraction(c))}}
 dash(i){if(i!==0||this.stage!==6||this.state!=='ready'||this.dashed)return false;const p=this.p[i],b=this.ball;const ok=super.dash(i,[b.x-p.x,b.z-p.z].map(v=>v/Math.max(.01,Math.hypot(b.x-p.x,b.z-p.z))));if(ok){this.dashed=true;this.state='dash'}return ok}
 press(i,k){
  if(this.state!=='ready'||!([null,null,4,4,4,5,4,6][this.stage]===k))return false
  if(this.stage===6&&(!this.dashed||this.quality(this.p[0])==='miss'))return false
  if(this.stage>=3&&this.quality(this.p[0])==='miss')return false
  if(this.stage!==2)this.p[0].aim=[0,0];return super.press(i,k)
 }
 launch(i,type,q,charge,jStroke){super.launch(i,type,q,charge,jStroke);if(i===0){
   const b=this.ball;const t=Math.abs(b.sz)/(Math.abs(b.sz)+Math.abs(b.tz));b.arc=Math.max(b.arc,(1.85-b.sy*(1-t))/(4*t*(1-t)));this.state='flight'
 }}
 advance(dt,dir){
  if(['dialog','pass','fail'].includes(this.state))return
  const p=this.p[0]
  if(this.stage===7&&['position','feed'].includes(this.state))p.rage=Math.min(100,p.rage+dt*100)
  if(this.state==='position'){
   this.time+=dt
   if(this.walkTo(p,this.stand,dt))this.beginFeed()
   return
  }
  if(this.state==='feed'){
   super.update(Math.min(dt,(.83-this.ball.t)*this.ball.duration),[[0,0],[0,0]])
   if(this.ball.t>=.83-1e-6){this.state='ready';this.p[1].moving=false;if(this.stage===7)p.rage=100}
   return
  }
  if(this.state==='flight'){super.update(dt,[[0,0],[0,0]]);if(this.phase==='point')this.state=landingOK(this.stage,this.ball)?'pass':'fail';return}
  this.time+=dt;p.recovery=Math.max(0,p.recovery-dt);p.swing=Math.max(0,p.swing-dt)
  if(this.state==='dash'){
   if(p.dash>0){this.move(p,0,0,dt);p.dash=Math.max(0,p.dash-dt)}
   else if(this.walkTo(p,{x:this.ball.x,z:this.ball.z},dt)){this.state='ready';p.aim=[0,0]}
   return
  }
  this.move(p,...(this.stage===1||this.stage===2?dir:[0,0]),dt)
  if(this.stage===1&&Math.hypot(p.x-TARGETS[1].x,p.z-TARGETS[1].z)<TARGETS[1].r){this.state='pass';p.moving=false}
  if(p.chargeInput){if(this.stage!==2)p.aim=[0,0];this.tickInput(0,dt)}
 }
}

const escapeKey=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function tutorialKey(label){return '<kbd class="coach-key'+(label.length>1?' coach-key-wide':'')+'"><span>'+escapeKey(label)+'</span></kbd>'}
export function tutorialKeys(message,keys){const map={move:keys.slice(0,4).map(tutorialKey).join(' '),j:tutorialKey(keys[4]),k:tutorialKey(keys[5]),l:tutorialKey(keys[6]),shift:tutorialKey('Shift'),space:tutorialKey('Space')};return message.replace(/\{(move|j|k|l|shift|space)\}/g,(_,k)=>map[k])}

// Real rally scoring, separate from the guided drills and the BO3 match rules.
// No loss limit: a beginner can keep trying until winning three rallies.
export const TRAINING_GOAL=3
export class GraduationMatch extends RescueMatch{
 constructor(ids,event,opts={}){
  super(ids,'ai','easy',event,opts);this.challenge=true;this.completed=false;this.server=0
 }
 point(i){
  if(this.phase!=='rally'||this.completed)return
  // Reuse normal point cleanup, stats and events without triggering a BO3 set.
  const mode=this.mode;this.mode='training'
  try{super.point(i)}finally{this.mode=mode}
  this.server=i;this.p[i].score++
  if(this.p[0].score>=TRAINING_GOAL){this.completed=true;this.phase='over';this.p.forEach(p=>{p.moving=false;p.dash=0})}
 }
}
