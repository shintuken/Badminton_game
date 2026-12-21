import {chargeMaxFor} from './charge-config.mjs';
import {Match, aiProfile, flightPosition, clamp, CHARGE_MAX} from './engine.mjs';
import {SMASH_STAMINA_BALANCE} from './gd-config.mjs';
import {labProfile} from './lab-balance.mjs';
export class LabMatch extends Match {
 constructor(ids=[0,1], mode='ai', profiles=['normal','hard'], event=()=>{}, options={}){
  super(ids,'duo','normal',event,options);
  this.labMode=mode; this.botProfiles=profiles.map((d,i)=>aiProfile(d,options.ai?.[i]));
  this.difficulties=profiles; this.lab=labProfile(options.lab);
  this.botReads=[null,null]; this.botServe=.65;
  this.p.forEach(p=>{p.diveAt=-999;p.diveUsed=true;p.stats.dives=0;p.stats.lunges=0;p.stats.drops=0;p.stats.clears=0;p.stats.misses=0;});
 }
 resetPoint(){super.resetPoint();this.botServe=.65;this.botReads=[null,null];this.p.forEach(p=>{p.diveAt=-999;p.diveUsed=true;p.diving=0;p.lunging=0;p.moving=false;});}
 dash(i,dir){
  if(this.p[i].diving>0||this.p[i].lunging>0)return false;
  if(!super.dash(i,dir))return false;
  this.p[i].diveAt=this.time;this.p[i].diveUsed=false;return true;
 }
 diveEligible(p){
  const b=this.ball,L=this.lab;
  if(!b||this.phase!=='rally'||b.from===p.i||p.diveUsed||this.time-p.diveAt>L.diveWindow||p.stamina<L.diveStamina||p.recovery>0)return false;
  if(b.z*(p.i?-1:1)<.12||b.y<L.diveMinHeight||b.y>L.diveMaxHeight)return false;
  const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz),r=this.reach(p);
  const [ax,az]=p.burst||[0,0],n=Math.hypot(ax,az)||1;
  return d>=r&&d<=r+L.diveExtraReach&&(dx*ax+dz*az)/(d*n)>=L.diveMinAlignment;
 }
 jSettings(){return {...super.jSettings(),netRange:this.lab.netRange,dropLimit:this.lab.netChargeLimit};}
 lungeEligible(p){
  const b=this.ball,L=this.lab;
  if(!b||this.phase!=='rally'||b.from===p.i||p.recovery>0||p.dash>0||!p.moving||L.lungeExtraReach<=0)return false;
  if(b.z*(p.i?-1:1)<.12||b.y<.08||b.y>L.lungeMaxHeight)return false;
  const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz),r=this.reach(p);
  const ax=p.dx||0,az=p.dz||0,n=Math.hypot(ax,az);
  return n>0&&d>=r&&d<=r+L.lungeExtraReach&&(dx*ax+dz*az)/(d*n)>=.35;
 }
 quality(p){return this._divePlayer===p.i?'good':super.quality(p)}
 hit(i,type='clear',charge=0,buffer=true,jStroke=false){
  if(this.paused||this.presentationHold)return false;
  const p=this.p[i];
  const rescue=type!=='ultimate'&&super.quality(p)==='miss'?(this.diveEligible(p)?'dive':this.lungeEligible(p)?'lunge':null):null;
  if(rescue){
   this._divePlayer=i;
   const b=this.ball;const dir=[b.x-p.x,b.z-p.z];
   let success;try{success=super.hit(i,'clear',0,false)}finally{this._divePlayer=null;}
   if(success){
    p.diveDir=dir;p.moving=false;
    if(rescue==='dive'){p.diveUsed=true;p.diving=this.lab.diveAnimation;p.recovery=this.lab.diveRecovery;p.dash=0;p.stamina=Math.max(0,p.stamina-this.lab.diveStamina);p.stats.dives++;}
    else {p.lunging=this.lab.lungeRecovery;p.recovery=this.lab.lungeRecovery;p.stats.lunges++;}
    this.event(rescue,i,{dir});
   }
   return success;
  }
  return super.hit(i,type,charge,buffer,jStroke);
 }
 tickInput(i,dt){
  const p=this.p[i],c=p.chargeInput;
  if(c?.held&&c.age>=.085&&p.recovery<=0&&(this.diveEligible(p)||this.lungeEligible(p))){
   p.chargeInput=null;this.hit(i,'clear',0,false);return;
  }
  super.tickInput(i,dt);
 }
 move(p,x,z,dt){if(p.diving>0||p.lunging>0){p.moving=false;return;}super.move(p,x,z,dt*((this.labMode==='spectate'||this.labMode==='ai'&&p.i===1)?this.botProfiles[p.i].speed:1));}
 launch(i,type,q,charge,jStroke=false){
  super.launch(i,type,q,charge,jStroke);
  const b=this.ball,L=this.lab,p=this.p[i];
  if(type==='smash'&&Math.abs(b.sz)<=L.nearNetRange&&Math.abs(b.tz)>=L.deepSmashDepth)b.duration=Math.max(b.duration,b.ultimate||b.counter?Math.min(L.nearNetMinFlight,L.nearNetUltimateMinFlight):L.nearNetMinFlight);
  if(type==='net'||type==='drop')p.stats.drops++;
  if(type==='clear')p.stats.clears++;
  this.botReads=[null,null];
 }
 point(i){if(this.phase==='rally')this.p[1-i].stats.misses++;super.point(i);}
 botStep(i,dt){
  const p=this.p[i],o=this.p[1-i],c=this.botProfiles[i],b=this.ball;
  if(this.phase==='serve'){if(this.server===i&&this.botServe<=0)this.hit(i);return [0,0];}
  if(this.phase!=='rally'||!b)return [0,0];
  if(b.from===i)return [-p.x,(i?-3.7:3.7)-p.z].map(v=>Math.abs(v)>.2?v:0);
  let read=this.botReads[i];
  if(!read||read.b!==b){
   const pressure=clamp(Math.hypot(b.tx-p.x,b.tz-p.z)/7,0,1);
   read=this.botReads[i]={b,tx:b.tx+(this.rng()*2-1)*c.error,tz:b.tz+(this.rng()*2-1)*c.error*.6,
    delay:c.reaction*(.8+.4*this.rng())+(this.rng()<c.late?.16+.18*pressure:0),turn:false,started:false,missedTiming:this.rng()<c.late*(.30+.55*pressure)};
   if(b.decoy?.active&&this.rng()<.3){read.tx=b.decoy.tx;read.tz=b.decoy.tz;read.decoy=true;}
  }
  if(read.decoy&&!b.decoy?.active){read.decoy=false;read.tx=b.tx;read.tz=b.tz;read.delay=Math.max(read.delay,c.reaction*.45);}
  read.delay-=dt;if(read.delay>0)return [0,0];
  if(b.turn?.started&&!read.turn){read.turn=true;read.tx=b.tx;read.tz=b.tz;read.delay=c.reaction*.45;return [0,0];}
  const look=this.difficulties[i]==='easy'?1:clamp(b.t+.17/b.duration,.3,1);
  const f=flightPosition(b,look,read.tx,read.tz);
  const dx=f.x-p.x,dz=(i?Math.min(-.65,f.z):Math.max(.65,f.z))-p.z;
  const dist=Math.hypot(dx,dz),dir=dist>.13?[dx,dz]:[0,0];
  if(b.t>.2&&dist>2.2&&p.charges&&p.dash<=0&&this.rng()<c.dash*dt*8)this.dash(i,dir);
  if(!read.missedTiming&&(this.quality(p)!=='miss'||this.diveEligible(p)||this.lungeEligible(p))&&b.t>c.hit&&p.recovery<=0){
   const canSmash=b.y>=1.25&&p.stamina>=SMASH_STAMINA_BALANCE.minStaminaToSmash;
   const cross=this.rng()<c.cross;
   p.aim=[cross?(Math.abs(o.x)<.4?(this.rng()<.5?-1:1):o.x>=0?-1:1):0,0];
   let kind='clear';
   if(p.id===1&&p.rage>=100&&canSmash&&this.rng()<c.ultimate)kind='smash';
   else if(p.id!==1&&p.rage>=100&&this.rng()<c.ultimate)kind='ultimate';
   else if(Math.abs(o.z)>3&&this.rng()<c.drop)kind='drop';
   else if(canSmash&&this.rng()<c.smash)kind='smash';
   else if(this.rng()<c.drop*.35)kind='drop';
   const power=c.charge*Math.min(1,b.elapsed/chargeMaxFor(kind==='smash'||kind==='drive'?5:4,this.chargeConfig));
   this.hit(i,kind,power,false);
   if(this.ball!==b&&this.ball.type==='smash'&&!cross){this.ball.tx=clamp(p.x,-4.05*this.width,4.05*this.width);}
   if(this.ball!==b)return [0,0];
  }
  return dir;
 }
 update(dt,dirs=[[0,0],[0,0]]){
  if(this.paused||this.presentationHold||this.phase==='over')return;
  this.botServe-=dt;
  for(const p of this.p){p.diving=Math.max(0,(p.diving||0)-dt);p.lunging=Math.max(0,(p.lunging||0)-dt);}
  const input=dirs.map(d=>[...d]);
  for(let i=0;i<2;i++)if(this.labMode==='spectate'||(this.labMode==='ai'&&i===1))input[i]=this.botStep(i,dt);
  super.update(dt,input);
 }
}
