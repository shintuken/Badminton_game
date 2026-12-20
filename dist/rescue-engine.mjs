// Offline full-graphics rescue implementation. Uses the normal Match shot,
// score, stamina and AI rules, not the prototype's separate bot/shot balance.
import {Match,clamp,INPUT_WINDOW} from './engine.mjs'
import {labProfile} from './lab-balance.mjs'
export const RESCUE_DEFAULTS=Object.freeze({diveWindow:.42,diveExtraReach:.95,diveMaxHeight:1.60,diveAnimation:.74,diveRecovery:.74,lungeExtraReach:.38})
export class RescueMatch extends Match {
 constructor(ids,mode,difficulty,event,options={}){
  super(ids,mode,difficulty,event,options)
  this.lab=labProfile({...RESCUE_DEFAULTS,...options.rescue})
  this.p.forEach(p=>{this.resetRescue(p);p.stats.dives=0;p.stats.lunges=0})
 }
 resetRescue(p){p.diveAt=-999;p.diveUsed=true;p.diving=0;p.lunging=0;p.diveDir=null;p.rescueSlide=null;p.moving=false}
 resetPoint(){super.resetPoint();this.p.forEach(p=>this.resetRescue(p))}
 dash(i,dir){const p=this.p[i];if(p.diving>0||p.lunging>0)return false;if(!super.dash(i,dir))return false;p.diveAt=this.time;p.diveUsed=false;return true}
 // No automatic saves: the player must have a real incoming shuttle,
 // press a stroke, be outside normal reach, and be moving toward it.
 eligible(p,dive){
  const b=this.ball,L=this.lab
  if(!b||this.phase!=='rally'||b.from===p.i||p.recovery>0||p.diving>0||p.lunging>0)return false
  if(b.z*(p.i?-1:1)<.12||b.y<(dive?L.diveMinHeight:.08)||b.y>(dive?L.diveMaxHeight:L.lungeMaxHeight))return false
  if(dive?(p.diveUsed||this.time-p.diveAt>L.diveWindow||p.stamina<L.diveStamina):(p.dash>0||!p.moving))return false
  const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz),r=this.reach(p)
  const [ax,az]=dive?(p.burst||[0,0]):[p.dx||0,p.dz||0],n=Math.hypot(ax,az)
  return n>0&&d>=r&&d<=r+(dive?L.diveExtraReach:L.lungeExtraReach)&&(dx*ax+dz*az)/(d*n)>=(dive?L.diveMinAlignment:.35)
 }
 diveEligible(p){return this.eligible(p,true)}
 lungeEligible(p){return this.eligible(p,false)}
 hit(i,type='clear',charge=0,buffer=true,jStroke=false){
  const p=this.p[i],b=this.ball
  if(!this.paused&&!this.presentationHold&&type!=='ultimate'&&super.quality(p)==='miss'){
   const rescue=this.diveEligible(p)?'dive':this.lungeEligible(p)?'lunge':null
   if(rescue){
    const dir=[b.x-p.x,b.z-p.z],len=Math.hypot(...dir),L=this.lab
    p.diveDir=dir;p.moving=false
    // Launch a defensive clear, never award Perfect or a charged smash.
    super.launch(i,'clear','good',0,false)
    if(rescue==='dive'){p.diveUsed=true;p.diving=L.diveAnimation;p.recovery=L.diveRecovery;p.dash=0;p.stamina=Math.max(0,p.stamina-L.diveStamina);p.stats.dives++}
    else{p.lunging=L.lungeRecovery;p.recovery=L.lungeRecovery;p.stats.lunges++}
    // Small follow-through takes the body toward the shuttle; collision rules still apply.
    p.rescueSlide={x:dir[0]/len,z:dir[1]/len,left:rescue==='dive'?.24:.12}
    this.event(rescue,i,{dir});return true
   }
  }
  return super.hit(i,type,charge,buffer,jStroke)
 }
 tickInput(i,dt){const p=this.p[i],c=p.chargeInput;if(c?.held&&c.age+dt>=INPUT_WINDOW&&(this.diveEligible(p)||this.lungeEligible(p))){p.chargeInput=null;this.hit(i,'clear',0,false);return}super.tickInput(i,dt)}
 move(p,x,z,dt){
  if(p.diving>0||p.lunging>0){p.moving=false;const s=p.rescueSlide;if(s?.left>0){const step=Math.min(dt,s.left)*1.4;s.left-=dt;this.moveAroundHoles(p,clamp(p.x+s.x*step,-4.42*this.width,4.42*this.width),clamp(p.z+s.z*step,p.i?-7.1:.65,p.i?-.65:7.1))}return}
  super.move(p,x,z,dt)
 }
 update(dt,dirs=[[0,0],[0,0]]){if(this.paused||this.presentationHold||this.phase==='over')return;if(this.review?.waiting){if(!dirs.some(d=>d.some(Boolean))&&!this.p.some(p=>p.dash>0||p.chargeInput||p.pending))return;this.review.waiting=false}for(const p of this.p){p.diving=Math.max(0,p.diving-dt);p.lunging=Math.max(0,p.lunging-dt)}super.update(dt,dirs)}
}
