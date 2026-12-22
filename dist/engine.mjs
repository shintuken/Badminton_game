import {CHARGE_DEFAULTS,chargeProfile,chargeFraction,chargeMaxFor} from './charge-config.mjs'
import {SKILL_BALANCE as S, HERO_BALANCE, RAGE_BALANCE as R, ULT_BALANCE, DASH_BALANCE, FLOW_BALANCE, J_BALANCE, RALLY_PACE, SMASH_STAMINA_BALANCE as STAMINA} from './gd-config.mjs'
export {ULT_BALANCE}
export const TARGET=8
// LOG-003 PA1. Singles lines are laid out in game.mjs then scaled by arena.scale.
export const serveRules={
 enabled:true, maxSeconds:.8, halfWidth:2.72*1.45, shortLine:1.98*1.1, backLine:6.7*1.1,
 footMargin:.27, aimMargin:.34,
 // Short / middle / long. Advanced bots favour corners and exploit the last missed serve.
 ai:{easy:[.15,.60,.25],normal:[.30,.30,.40],hard:[.35,.10,.55]}
}
export const COURT_WIDTHS=[1.35,1.45,1.5]
export const CHARGE_MAX=CHARGE_DEFAULTS.maxSeconds
export const INPUT_WINDOW=.085
export const NET_CHARGE_LIMIT=J_BALANCE.dropLimit
export const NET_RANGE=J_BALANCE.netRange
export const AI_PROFILES={
 easy:{reaction:.52,late:.26,error:1.45,speed:.58,hit:.72,smash:.12,drop:0,cross:0,charge:.12,dash:0,ultimate:.12},
 normal:{reaction:.25,late:.12,error:.8,speed:.95,hit:.52,smash:.48,drop:.06,cross:0,charge:.48,dash:.25,ultimate:.55},
 hard:{reaction:.11,late:.06,error:.36,speed:1.08,hit:.38,smash:.78,drop:.42,cross:.88,charge:.92,dash:.62,ultimate:.95}
};
export const AI_LIMITS={reaction:[.03,.8],late:[0,.5],error:[0,2.5],speed:[.4,1.5],hit:[.25,.85],smash:[0,1],drop:[0,1],cross:[0,1],charge:[0,1],dash:[0,1],ultimate:[0,1]};
export function aiProfile(difficulty,overrides={}){const base=AI_PROFILES[difficulty]||AI_PROFILES.normal;return Object.fromEntries(Object.entries(base).map(([k,v])=>[k,Number.isFinite(overrides?.[k])?Math.max(AI_LIMITS[k][0],Math.min(AI_LIMITS[k][1],overrides[k])):v]))}
export const HOLE_RADIUS=S.kael.craterRadius

export const heroes=[
{name:'Lyra',title:'Nữ hoàng băng giá',role:'Kiểm soát',color:0x74d9ff,armor:0x215988,s:HERO_BALANCE[0].stats,passives:[`Hàn khí – bỏ nhỏ làm chậm trong ${S.lyra.dropSlowTime}s`,`Băng tâm – mỗi ${S.lyra.streakEvery} lần đánh trả nhận +${S.lyra.streakRage} nộ`],active:'Vùng băng',activeDesc:`Tự động khi bỏ nhỏ Perfect: làm chậm ${S.lyra.perfectSlowTime}s`,ult:'Hàn Băng Phong Tỏa',ultDesc:`Cầu qua lưới: làm chậm đối thủ ${Math.round((1-S.lyra.ultimateSpeed)*100)}% trong ${S.lyra.ultimateTime}s`,cd:S.lyra.cooldown},
{name:'Kael',title:'Chiến thần hỏa diệm',role:'Tấn công',color:0xff7844,armor:0x8f2527,s:HERO_BALANCE[1].stats,passives:[`Hỏa lực – giảm thời gian bay Smash ${Math.round((1-S.kael.smashDuration)*100)}%`,`Bạo kích – Smash Perfect thêm ${S.kael.perfectRage} nộ`],active:'Hỏa ấn',activeDesc:`Sau Smash Perfect tích lực ≥ ${Math.round(S.kael.chargeTrigger*100)}%: cường hóa đòn kế trong ${S.kael.buffTime}s`,ult:'Hỏa Long Phá Địa',ultDesc:`100 nộ: tự cường hóa Smash +${Math.round((S.kael.ultimateSpeed-1)*100)}% tốc độ; hoàn ${S.kael.refundRage} nộ nếu bị đỡ. Tối đa ${S.kael.craterLimit} hố/set`,cd:S.kael.cooldown},
{name:'Zephyr',title:'Lãng khách phong vũ',role:'Tốc độ',color:0x6df6c3,armor:0x176352,s:HERO_BALANCE[2].stats,passives:['Phong bộ – tốc độ di chuyển cao','Tĩnh phong – mở rộng vùng Perfect'],active:'Phong bộ',activeDesc:`Đánh Perfect: giảm ${S.zephyr.dashRefund}s hồi lướt`,ult:'Phong Vũ Đảo Nhịp',ultDesc:`Đổi hướng khoảng ${S.zephyr.ultimateAngle}° ở ${S.zephyr.ultimateTurnAt*100}% hành trình; nhịp sau chậm ${Math.round((1-S.zephyr.ultimateSecondSpeed)*100)}%`,cd:S.zephyr.cooldown},
{name:'Titan',title:'Hộ thần đại địa',role:'Phòng thủ',color:0xffc36b,armor:0x816337,s:HERO_BALANCE[3].stats,passives:['Thạch giáp – giảm hiệu ứng chậm',`Kiên thủ – đỡ Smash nhận thêm ${S.titan.smashReturnRage} nộ riêng (ngoài nộ chung)`],active:'Thạch vệ',activeDesc:`Đỡ Smash: tự động tăng tầm đỡ ${S.titan.guardReach} trong ${S.titan.guardTime}s`,ult:'Đại Địa Phản Kích',ultDesc:`${S.titan.ultimateTime}s: tầm đỡ +${Math.round((S.titan.ultimateReach-1)*100)}%, tốc độ +${Math.round((S.titan.ultimateSpeed-1)*100)}%, phản công Smash đầu tiên nhanh hơn ${Math.round((S.titan.counterSpeed-1)*100)}%`,cd:S.titan.cooldown},
{name:'Volt',title:'Lôi đình ma nữ',role:'Biến hóa',color:0xc49bff,armor:0x50308c,s:HERO_BALANCE[4].stats,passives:['Lôi tuyến – cầu chéo sát biên hơn',`Biến chiêu – đổi kiểu đánh cộng ${S.volt.changeShotRage} nộ`],active:'Lôi quỹ',activeDesc:'Đổi kiểu đánh Perfect: cú kế có quỹ đạo cong',ult:'Phân Thân Chi Thuật',ultDesc:'Tách cầu thành 2 hướng: 1 cầu thật không hiệu ứng, 1 cầu giả mờ kèm tia sét',cd:S.volt.cooldown}
];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const SHOTS={clear:[1.7,3.9],drop:[1.23,1.65],smash:[.91,.72],drive:[1.12,1.0],net:[1.05,1.15],serve:[1.75,2.9],ultimate:[.94,1.15]};
export function flightPosition(b,t,tx=b.tx,tz=b.tz){
 const u=b.type==='smash'||b.ultimate?t+.18*t*(1-t):t;
 if(b.turn?.started&&t<ULT_BALANCE.zephyrTurn){tx=b.turn.oldX;tz=b.turn.oldZ}
 let x=b.sx+(tx-b.sx)*u+(b.curve||0)*Math.sin(Math.PI*u),z=b.sz+(tz-b.sz)*u;
 if(b.turn?.started&&t>=ULT_BALANCE.zephyrTurn){const w=b.turn,v=clamp((t-ULT_BALANCE.zephyrTurn)/(1-ULT_BALANCE.zephyrTurn),0,1),r=1-v;x=r*r*w.x+2*r*v*w.cx+v*v*tx;z=r*r*w.z+2*r*v*w.cz+v*v*tz}
 return {x,z,y:b.sy*(1-u)+4*b.arc*u*(1-u)}
}
export class Match{
constructor(ids=[0,1],mode='duo',difficulty='normal',event=()=>{},options={}){this.chargeConfig=chargeProfile(options.charge);this.width=COURT_WIDTHS.includes(options.width)?options.width:1.45;this.rng=options.rng||Math.random;if(options.hitBufferBonus)this.hitBufferBonus=options.hitBufferBonus;this.mode=mode;this.difficulty=AI_PROFILES[difficulty]?difficulty:'normal';this.aiProfile=aiProfile(this.difficulty,mode==='ai'?options.ai:null);this.holes=[];this.event=event;this.ids=ids;this.p=ids.map((id,i)=>({id,i,h:heroes[id],x:0,z:i?-4:4,score:0,sets:0,rage:mode==='training'?100:0,stamina:100,smashChain:0,lastSmashTime:-Infinity,staminaRegenDelay:0,cd:0,blind:0,frost:0,counterReady:false,slow:0,buff:0,ult:0,charges:DASH_BALANCE.maxCharges,recharge:0,dash:0,swing:0,recovery:0,aim:[0,0],last:'',streak:0,stats:{hits:0,perfect:0,smash:0,ult:0,points:0}}));this.history=[];this.set=1;this.server=0;this.phase='serve';this.rally=0;this.maxRally=0;this.ball=null;this.wait=0;this.time=0;this.aiDelay=.7;this.paused=false;this.presentationHold=false
 if(this.mode==='training')this.server=1
 if(this.usesServeRules())this.placeServe()
}
usesServeRules(){return serveRules.enabled&&(!this.lesson||(this.stage===2&&this.state==='ready'))}
serveBox(){
 const side=this.server?1:-1,half=side*(this.p[this.server].score%2?-1:1)
 const edge=half*serveRules.halfWidth*this.width
 const front=side*serveRules.shortLine,back=side*serveRules.backLine
 return {minX:Math.min(0,edge),maxX:Math.max(0,edge),minZ:Math.min(front,back),maxZ:Math.max(front,back)}
}
placeServe(){
 if(!this.usesServeRules()||this.phase!=='serve')return
 const b=this.serveBox()
 for(const p of this.p){
  const sign=p.i===this.server?-1:1
  p.x=sign*(b.minX+b.maxX)/2;p.z=sign*(b.minZ+b.maxZ)/2
  p.aim=[0,0];p.moving=false;p.dx=p.dz=0
 }
}
serveTarget(charge=chargeFraction(this.p[this.server].chargeInput)){
 const b=this.serveBox(),margin=serveRules.aimMargin
 const aim=clamp(this.p[this.server].aim[0]||0,-1,1)
 const x=(b.minX+b.maxX)/2+aim*((b.maxX-b.minX)/2-margin)
 charge=clamp(charge,0,1)
 const z=(this.server?1:-1)*(serveRules.shortLine+margin+charge*(serveRules.backLine-serveRules.shortLine-2*margin))
 return {x,z,charge}
}
botServe(){
 const [short,mid]=serveRules.ai[this.difficulty],pick=this.rng()
 const power=pick<short?this.rng()*.3:pick<short+mid ? .3+this.rng()*.3:.6+this.rng()*.4
 const hard=this.difficulty==='hard',edge=hard ? .82+.18*this.rng():this.rng()*(this.difficulty==='easy' ? .4:1)
 const direction=hard&&this.lastAceAim&&this.rng()<.55?Math.sign(this.lastAceAim):this.rng()<.5?-1:1
 this.p[1].aim=[edge*direction,0]
 this.hit(1,'serve',power)
}
resetPoint(){this.fooled=false;this.late=false;this.readX=this.readZ=null;this.phase='serve';this.ball=null;this.rally=0;this.aiDelay=.65;for(const p of this.p){p.x=0;p.z=p.i?-4:4;p.blind=0;p.slow=0;p.dash=0;p.swing=0;p.recovery=0;p.buff=0;if(p.id!==3)p.ult=0;p.streak=0;p.smashChain=0;p.lastSmashTime=-Infinity;p.pending=null;p.chargeInput=null;p.armed=false;p.burst=null;p.aim=[0,0]}this.placeServe();this.event('serve',this.server)}
setChargeConfig(config){this.chargeConfig=chargeProfile(config);for(const p of this.p)this.cancelInput(p.i);return this.chargeConfig}
gain(p,n){p.rage=clamp(p.rage+n,0,100)}
move(p,x,z,dt){if(this.presentationHold||this.phase!=='serve'&&this.phase!=='rally')return;
const serving=this.phase==='serve'&&this.usesServeRules()
if(serving&&p.i===this.server){
 p.aim=[clamp(x||0,-1,1),0];p.moving=false;p.dx=p.dz=0
 return
}
if(p.dash>0&&p.burst){[x,z]=p.burst;dt=Math.min(dt,p.dash)}let n=Math.hypot(x,z);if(n){x/=n;z/=n;p.aim=[x,z];p.moving=true}else p.moving=false;p.dx=x;p.dz=z;let speed=(4.05+p.h.s[0]*.24)*Math.min(p.slow>0?(p.id===3?S.titan.slowResistanceSpeed:S.lyra.slowSpeed):1,p.frost>0?ULT_BALANCE.frostSpeed:1)*(p.id===3&&p.ult>0?ULT_BALANCE.titanSpeed:1)*(p.stamina<8?.72:1)*(p.dash>0?(p.burst?DASH_BALANCE.speedMultiplier:2.8):1)*(p.chargeInput?.held?1-this.chargeConfig.moveSlow*chargeFraction(p.chargeInput):1);if(p.dash<=0)speed*=RALLY_PACE.runSpeed;if(p.i&&this.mode==="ai")speed*=this.aiProfile.speed;const nx=clamp(p.x+x*speed*dt,-4.42*this.width,4.42*this.width),nz=clamp(p.z+z*speed*dt,p.i?-7.1:.65,p.i?-.65:7.1);if(serving){
 const b=this.serveBox(),m=serveRules.footMargin
 const limitX=v=>clamp(v,b.minX+m,b.maxX-m),limitZ=v=>clamp(v,b.minZ+m,b.maxZ-m)
 this.moveAroundHoles(p,limitX(nx),limitZ(nz))
 // Keep even a collision slide inside the receiving box.
 p.x=limitX(p.x);p.z=limitZ(p.z)
 return
}
this.moveAroundHoles(p,nx,nz)
if(this.phase==='serve'&&p.i===this.server){
 const center=p.i?-4:4
 p.x=clamp(p.x,-1.6,1.6);p.z=clamp(p.z,center-.75,center+.75)
}}
moveAroundHoles(p,nx,nz){
 // Prevent crossing a crater even during a dash. A player spawning inside can walk out.
 if(!this.holes.some(h=>h.side===p.i)){p.x=nx;p.z=nz;return}
 const ox=p.x,oz=p.z,d=Math.hypot(nx-ox,nz-oz),steps=Math.max(1,Math.ceil(d/.14));
 for(let j=1;j<=steps;j++){const x=j===steps?nx:ox+(nx-ox)*j/steps,z=j===steps?nz:oz+(nz-oz)*j/steps;let blocked=false;
  for(const h of this.holes){if(h.side!==p.i)continue;const old=Math.hypot(p.x-h.x,p.z-h.z),next=Math.hypot(x-h.x,z-h.z);if(next<h.radius&&next<old-1e-6){blocked=true;break}}
  if(blocked){
   // slide the bot around the obstacle instead of repeatedly running into it.
   if(p.i===1&&this.mode==='ai'&&d>0){
    const h=this.holes.find(h=>h.side===p.i&&Math.hypot(x-h.x,z-h.z)<h.radius);
    if(h){const ax=p.x-h.x,az=p.z-h.z,len=Math.hypot(ax,az)||1;
     const dir=(nx-p.x)*(-az)+(nz-p.z)*ax>=0?1:-1;
     const step=d/steps,xx=clamp(p.x+(-az*dir+.2*ax)/len*step,-4.42*this.width,4.42*this.width),zz=clamp(p.z+(ax*dir+.2*az)/len*step,-7.1,-.65);
     if(!this.holes.some(h=>h.side===p.i&&Math.hypot(xx-h.x,zz-h.z)<h.radius)){p.x=xx;p.z=zz}
    }
   }break;
  }p.x=x;p.z=z
 }
}
// Only J inputs use this curve; explicit AI/skill/rescue strokes retain their existing tuning.
jSettings(){return J_BALANCE}
jDepth(charge,toward=0){
 const j=this.jSettings(),c=clamp(charge,0,1),cut=j.dropLimit,midAt=Math.max(.6,cut+.1);
 const mix=(a,b,t)=>a+(b-a)*t;
 const base=c<=cut?mix(j.tapDepth,j.dropDepth,cut>0?c/cut:0):
 c<=midAt?mix(j.dropDepth,j.midDepth,(c-cut)/(midAt-cut)):
 mix(j.midDepth,j.fullDepth,(c-midAt)/(1-midAt));
 // Direction is a small adjustment; strength remains the dominant factor.
 const offset=(toward>.4?-.25:toward<-.4?.25:0)*(c<=cut?0:1);
 return clamp(base+offset,j.tapDepth,j.fullDepth);
}
shotType(p,k,charge=0){
 if(k===6)return 'ultimate'
 if(k===4){const j=this.jSettings();return charge<=j.dropLimit?(Math.abs(p.z)<j.netRange?'net':'drop'):'clear'}
 return this.ball.y>=1.25&&p.stamina>=STAMINA.minStaminaToSmash?'smash':Math.abs(p.z)<2.2?'net':'drive'
}
action(i,k,charge=0){
 const p=this.p[i]
 if(this.paused||this.presentationHold||!['serve','rally'].includes(this.phase))return false
 if(this.phase==='serve'){if(k===6){this.event(p.id===1&&p.rage>=100?'autoReady':'lowrage',i);return false}return this.server===i&&(k===4||k===5)&&this.hit(i,'serve',charge)}
 if(!this.ball||this.ball.from===i)return false
 if(k===6){if(p.id===1){this.event(p.rage>=100?'autoReady':'lowrage',i);return false}if(p.rage<100){this.event('lowrage',i);return false}this.cancelInput(i);return this.hit(i,'ultimate')}
 if(![4,5].includes(k))return false
 const ok=this.hit(i,this.shotType(p,k,charge),charge,true,k===4);if(!ok&&p.pending)p.pending.key=k;return ok
}
// First held stroke wins; no combinations. Holding never causes repeated strokes.
press(i,k){
 const p=this.p[i]
 if(this.phase==='serve'&&this.usesServeRules()){
  if(this.paused||this.presentationHold||i!==this.server||![4,5].includes(k)||p.chargeInput)return false
  p.chargeInput={key:k,held:true,age:0,max:serveRules.maxSeconds,release:false}
  return true
 }
 if(k===6||this.phase==='serve')return this.action(i,k)
 if(this.paused||this.presentationHold||this.phase!=='rally'||!this.ball||this.ball.from===i||![4,5].includes(k))return false
 const c=p.chargeInput
 if(c?.held)return false
 p.pending=null;p.chargeInput={key:k,held:true,age:0,max:chargeMaxFor(k,this.chargeConfig),release:false};return true
}
release(i,k){
 const c=this.p[i].chargeInput;if(!c||c.key!==k)return false
 if(this.phase==='serve'&&this.usesServeRules()){
  this.cancelInput(i)
  return this.action(i,k,chargeFraction(c))
 }
 c.held=false;c.release=true;return true
}
cancelInput(i){const p=this.p[i];p.chargeInput=null;p.pending=null}
tickInput(i,dt){
 const p=this.p[i],c=p.chargeInput;if(!c)return
 if(this.phase==='serve'&&this.usesServeRules()&&i===this.server){
  if(c.held)c.age=Math.min(c.max,c.age+dt)
  return
 }
 if(this.phase!=='rally'||this.ball?.from===i){p.chargeInput=null;return}
 if(c.held){const max=c.max||chargeMaxFor(c.key,this.chargeConfig),prev=c.age;c.age=Math.min(max,c.age+dt);if(prev<max&&c.age===max)this.event('chargeMax',i)}
 if(c.release){p.chargeInput=null;this.action(i,c.key,chargeFraction(c));return}
 if(c.age>=INPUT_WINDOW&&this.quality(p)!=='miss'&&p.recovery<=0){p.chargeInput=null;this.action(i,c.key,chargeFraction(c))}
}
preview(i,k=4){const b=this.ball,p=this.p[i],o=this.p[1-i];if(!b||this.phase!=='rally'||b.from===i)return null;const charge=p.chargeInput?chargeFraction(p.chargeInput):0;const type=this.shotType(p,p.chargeInput?.key??k,charge);const dist=p.aim[0],toward=p.aim[1]*(i?1:-1);const tx=Math.abs(dist)>.15?Math.sign(dist)*(p.id===4?S.volt.wideAim:3.65)*this.width:clamp(-o.x*.35,-1.2*this.width,1.2*this.width);let base=type==='drop'||type==='net'?1.3:type==='clear'?5.35+1.4*charge:type==='drive'?4.15:4.8;if(toward>.4&&type!=='net')base=Math.max(1.2,base-1.1);else if(toward<-.4&&type!=='net')base=Math.min(6.85,base+.6);if(type==='net')base=.98+.42*charge;if((p.chargeInput?.key??k)===4)base=this.jDepth(charge,toward);return{x:tx,z:base*(i?1:-1),type}}
 dash(i,dir=[0,0]){
 const p=this.p[i]
 if(this.paused||this.presentationHold||this.phase!=='rally'||!p.charges||p.dash>0)return false
 this.cancelInput(i);p.burst=dir.some(Boolean)?dir:p.aim.some(Boolean)?p.aim:[0,i?1:-1]
 if(p.charges===DASH_BALANCE.maxCharges)p.recharge=DASH_BALANCE.cooldown
 p.charges--;p.dash=DASH_BALANCE.duration;this.event('dash',i,{x:p.x,z:p.z,direction:[...p.burst]});return true
}
active(i){const p=this.p[i],o=this.p[1-i];if(this.presentationHold||this.phase!=='rally'||p.cd>0)return false;p.cd=p.h.cd;if(p.id===0)o.slow=Math.max(o.slow,S.lyra.perfectSlowTime);if(p.id===1||p.id===4)p.buff=HERO_BALANCE[p.id].buffTime;if(p.id===2){p.burst=null;p.dash=S.zephyr.activeDashTime}if(p.id===3)p.buff=S.titan.guardTime;this.event('active',i);return true}
reach(p){return ((this.mode==='ai'&&this.difficulty==='easy'?(p.i?.65:1.32):1.3)+HERO_BALANCE[p.id].reachOffset+ (p.id===3&&p.buff>0?S.titan.guardReach:0))*(p.id===3&&p.ult>0?ULT_BALANCE.titanReach:1)}
quality(p){const b=this.ball;if(!b||b.from===p.i||b.z*(p.i?-1:1)<.12||b.y<.08||b.y>3.25)return 'miss';const dist=Math.hypot(b.x-p.x,b.z-p.z);return dist<this.reach(p)*(p.id===2?S.zephyr.perfectRadiusRatio:.62)&&b.y>0.5&&b.y<2.65?'perfect':dist<this.reach(p)?'good':'miss'}
hit(i,type='clear',charge=0,buffer=true,jStroke=false){if(this.paused||this.presentationHold)return false;const p=this.p[i],b=this.ball;if(p.recovery>0)return false;if(this.phase==='serve'&&this.server===i){if(type==='ultimate')return false;this.launch(i,'serve','good',this.usesServeRules()?charge:0);return true}if(this.phase!=='rally'||!b||b.from===i)return false;if(type==='ultimate'&&p.id===1)return false;if(type==='ultimate'&&p.rage<100){this.event('lowrage',i);return false}let q=this.quality(p);if(q==='miss'){if(buffer){p.pending={type,charge,jStroke,left:.30+clamp(this.hitBufferBonus?.(i)||0,0,.055)};p.swing=.22;this.event('miss',i)}return false}if(type==='drop'&&Math.abs(p.z)<2.2)type='net';if(type==='smash'&&p.stamina<STAMINA.minStaminaToSmash)type='drive';if(type==='smash'&&b.y<1.25)type='drive';this.launch(i,type,q,charge,jStroke);return true}
launch(i,type,q,charge,jStroke=false){let p=this.p[i],o=this.p[1-i],prev=this.ball,serve=type==='serve';const kaelUltimate=p.id===1&&type==='smash'&&p.rage>=100,ultimate=type==='ultimate'||kaelUltimate;
if(!serve&&prev?.kaelUltimate&&prev.from!==i&&!prev.refunded){prev.refunded=true;this.gain(o,ULT_BALANCE.kaelRefund);this.event('rageRefund',o.i,{amount:ULT_BALANCE.kaelRefund})}
const counter=!ultimate&&p.id===3&&p.ult>0&&p.counterReady&&prev?.type==='smash';
if(counter){p.counterReady=false;this.event('counter',i)}
if(ultimate){p.armed=false;p.rage=0;p.stats.ult++;p.ult=p.id===3?ULT_BALANCE.titanTime:0;if(p.id===3)p.counterReady=true;this.event('ultimate',i)}

charge=clamp(charge,0,1);let dist=p.aim[0],toward=p.aim[1]*(i?1:-1),tx=Math.abs(dist)>.15?Math.sign(dist)*(p.id===4?S.volt.wideAim:3.65)*this.width:clamp(-o.x*.35,-1.2*this.width,1.2*this.width);if(q!=='perfect'&&!serve)tx=clamp(tx+(this.rng()-.5)*(11-p.h.s[2])*.09*(1-.55*charge),-4.22*this.width,4.22*this.width);
let base=type==='drop'||type==='net'?1.3:type==='clear'?5.35+1.4*charge:serve?6.25:type==='drive'?4.15:4.8;
if(toward>.4&&!serve&&type!=='net')base=Math.max(1.2,base-1.1);else if(toward<-.4&&type!=='net')base=Math.min(6.85,base+.6);
const easy=this.mode==='ai'&&this.difficulty==='easy'
if(i&&this.mode==='training'&&this.lesson){tx=0;base=5}else if(i&&easy&&type!=='drop'&&type!=='net'&&type!=='smash'){base=4.6+this.rng()*.9}
if(i&&this.mode==='ai'&&p.aiStraight&&type==='smash')tx=clamp(p.x,-4.05*this.width,4.05*this.width);
if(type==='net'&&(!i||(!easy&&!this.lesson)))base=.98+.42*charge;else if(type==='drop')base=Math.max(.78,base-.42*charge);if(jStroke&&!serve)base=this.jDepth(charge,toward);let tz=base*(i?1:-1),sx=serve?p.x:prev.x,sz=serve?p.z:prev.z,sy=serve?1.3:prev.y;
const diagonal=serve&&this.usesServeRules()
if(diagonal){const target=this.serveTarget(charge);tx=target.x;tz=target.z;if(i===1)this.botServeAim=p.aim[0]}
let [duration,arc]=SHOTS[type];
if(diagonal){duration=1.03+.72*charge;arc=1.18+2.15*charge}
if(jStroke&&type==='clear')arc=1.65+2.25*charge;duration+=Math.hypot(tx-sx,tz-sz)*.033;
if(q==='perfect')duration*=.93;
if(type==='smash'){
 if(this.time-p.lastSmashTime>=STAMINA.chainResetSec)p.smashChain=0;
 const costs=STAMINA.chainCosts;
 p.stamina=clamp(p.stamina-costs[Math.min(p.smashChain,costs.length-1)],0,100);
 p.smashChain++;p.lastSmashTime=this.time;p.staminaRegenDelay=STAMINA.regenDelay;
 p.stats.smash++;duration*=1-(p.h.s[1]-5)*.023;if(p.id===1)duration*=S.kael.smashDuration;
}else p.smashChain=0;

if(p.id===1&&p.buff>0&&!serve){duration*=S.kael.buffDuration;p.buff=0}
if(type==='smash'||type==='drive')duration/=1+this.chargeConfig.smashSpeedBonus*charge;else if(type==='clear')duration/=1+this.chargeConfig.clearSpeedBonus*charge;
let curve=(p.id===4&&(p.buff>0||ultimate))?(tx>0?-1:1)*(ultimate?S.volt.ultimateCurve:S.volt.curve):0;if(curve)p.buff=0;
if(type==='smash')duration*=q==='perfect'?.79:.89
if(ultimate&&p.id===0)duration=clamp(duration,S.lyra.ultimateFlightMin,S.lyra.ultimateFlightMax)
if(i&&easy)duration*=1.23
if(i&&this.lesson)duration=2.3
duration=Math.max(duration,type==='smash'?.57:.72)
if(kaelUltimate)duration/=ULT_BALANCE.kaelSpeed;if(counter)duration/=ULT_BALANCE.titanCounter
// Scale final smash flight after minimum duration and character modifiers.
if(type==='smash'&&!this.lesson)duration/=RALLY_PACE.smashFlightSpeed
let cross=Math.abs(sz)/(Math.abs(sz)+Math.abs(tz));arc=Math.max(arc,(1.72-sy*(1-cross))/(4*cross*(1-cross)));
const decoy=ultimate&&p.id===4?{
 tx:clamp((tx>0?-1:1)*(S.volt.decoyMinOffset+this.rng()*S.volt.decoyRandomOffset)*this.width,-4.1*this.width,4.1*this.width),
 tz,arc:arc+S.volt.decoyArc,curve:curve*S.volt.decoyCurve,active:true
}:null
const profile=this.aiProfile
if(!i&&this.mode==='ai'){
 const distance=Math.hypot(tx-o.x,tz-o.z),pressure=clamp(distance/7+(type==='smash'||type==='drop'?.2:0)+charge*.18,0,1)
 const error=profile.error*(.5+pressure)
 this.readX=clamp(tx+(this.rng()*2-1)*error,-4.22*this.width,4.22*this.width)
 this.readZ=tz+(this.rng()*2-1)*error*.6
 this.late=!serve&&this.rng()<profile.late*(.45+.8*pressure)
 this.aiReadUntil=this.late?.40:.28
 this.aiPressure=pressure
}
this.fooled=!!(decoy&&!i&&this.mode==='ai'&&this.rng()<S.volt.aiFooled[this.difficulty])
if(this.fooled){this.readX=decoy.tx;this.readZ=decoy.tz;this.late=false}
this.ball={returnFrom:serve?null:prev?.type??null,returnX:p.x,returnZ:p.z,returnReach:this.reach(p),decoy,x:sx,z:sz,y:sy,sx,sz,sy,tx,tz,arc,duration,t:0,from:i,type,curve,ultimate,charge,elapsed:0,kaelUltimate,counter,frost:ultimate&&p.id===0?{applied:false}:null,turn:ultimate&&p.id===2?{started:false}:null,crater:p.id===1&&(kaelUltimate||type==='smash'&&q==='perfect'&&charge>=S.kael.craterCharge)};p.pending=null;p.chargeInput=null;p.swing=.34;p.recovery=.19;p.stats.hits++;p.streak++;if(q==='perfect')p.stats.perfect++;
if(!ultimate){let n=R.base+(q==='perfect'?R.perfect:0)+(type==='smash'?R.smash:0)+(prev?.type==='smash'?R.returnSmash:0);
if(p.id===0&&p.streak%S.lyra.streakEvery===0)n+=S.lyra.streakRage;if(p.id===1&&type==='smash'&&q==='perfect')n+=S.kael.perfectRage;if(p.id===3&&prev?.type==='smash')n+=S.titan.smashReturnRage;if(p.id===4&&p.last&&p.last!==type)n+=S.volt.changeShotRage;this.gain(p,n*(R.baseMultiplier+p.h.s[4]*R.statMultiplier))}
if(p.id===0&&['drop','net'].includes(type))o.slow=Math.max(o.slow,S.lyra.dropSlowTime);if(!ultimate&&!serve&&p.cd<=0){
 if(p.id===0&&q==='perfect'&&['drop','net'].includes(type))this.active(i)
 if(p.id===1&&type==='smash'&&q==='perfect'&&charge>=S.kael.chargeTrigger)this.active(i)
 if(p.id===2&&q==='perfect'&&p.charges<DASH_BALANCE.maxCharges){p.cd=p.h.cd;p.recharge=Math.max(.05,p.recharge-S.zephyr.dashRefund)}
 if(p.id===3&&prev?.type==='smash')this.active(i)
 if(p.id===4&&p.last&&p.last!==type&&q==='perfect')this.active(i)
}
p.last=type;this.phase='rally';this.rally++;this.maxRally=Math.max(this.maxRally,this.rally);this.aiDelay=profile.reaction*(.8+.4*this.rng());if(this.late&&!i)this.aiDelay+=.12+.18*(this.aiPressure||0);
if(this.fooled)this.aiDelay=Math.min(this.aiDelay,duration*.24);
this.event('hit',i,{type,q,charge,ultimate,kaelUltimate,counter});}
point(i){if(this.phase!=='rally')return;const p=this.p[i];if(this.ball?.crater&&this.holes.filter(h=>h.owner===i).length<S.kael.craterLimit&&!this.holes.some(h=>Math.hypot(h.x-this.ball.tx,h.z-this.ball.tz)<2*HOLE_RADIUS+.1)){const hole={x:this.ball.tx,z:this.ball.tz,radius:HOLE_RADIUS,side:1-i,owner:i};this.holes.push(hole);this.event('crater',i,hole)}p.stats.points++;this.server=i;this.gain(this.p[1-i],R.lostPoint);if(this.ball.decoy)this.ball.decoy={...this.ball.decoy,active:false};for(const a of this.p)this.cancelInput(a.i);this.phase='point';this.wait=1.25;this.event('point',i);
if(this.mode==='training'){this.server=1;return}
if(this.mode==='ai'&&this.ball?.type==='serve'&&this.ball.from===1)this.lastAceAim=this.botServeAim
p.score++;if(p.score===TARGET){p.sets++;this.history.push(this.p.map(x=>x.score));if(p.sets===2){this.phase='over';this.event('over',i)}else{this.phase='setbreak';this.wait=FLOW_BALANCE.celebrationDuration;this.event('set',i)}}}
update(dt,dirs=[[0,0],[0,0]]){if(this.paused||this.presentationHold||this.phase==='over')return;this.time+=dt;for(const p of this.p){
 p.blind=Math.max(0,p.blind-dt);
 if(this.time-p.lastSmashTime>=STAMINA.chainResetSec)p.smashChain=0;
}
if(this.phase==='setbreak'||this.phase==='point'){
 for(const p of this.p)p.staminaRegenDelay=Math.max(0,p.staminaRegenDelay-dt);
 this.wait-=dt;
 if(this.wait<=0){
  if(this.phase==='setbreak'){
   this.set++;this.holes=[];
   for(const p of this.p){p.ult=0;p.frost=0;p.counterReady=false;p.score=0;p.rage=0;p.cd=0;p.charges=DASH_BALANCE.maxCharges;p.recharge=0;p.stamina=100;p.staminaRegenDelay=0}
  }
  this.resetPoint()
 }
 return
}
for(const p of this.p){
 for(const k of ['cd','slow','frost','buff','ult','swing','recovery'])p[k]=Math.max(0,p[k]-dt);
 const regenTime=Math.max(0,dt-p.staminaRegenDelay);
 p.staminaRegenDelay=Math.max(0,p.staminaRegenDelay-dt);
 p.stamina=clamp(p.stamina+regenTime*(p.moving?6:13),0,100)
}
this.aiDelay-=dt;
for(const p of this.p){
 if(p.charges<DASH_BALANCE.maxCharges&&(p.recharge-=dt)<=1e-8){
  p.recharge=++p.charges===DASH_BALANCE.maxCharges?0:p.recharge+DASH_BALANCE.cooldown
 }
}
this.move(this.p[0],...dirs[0],dt);
if(this.mode==='duo')this.move(this.p[1],...dirs[1],dt);else this.ai(dt);
for(const p of this.p)p.dash=Math.max(0,p.dash-dt);
if(this.phase==='serve'&&this.usesServeRules())this.tickInput(this.server,dt)
if(this.presentationHold||this.phase!=='rally')return;let b=this.ball;b.elapsed=(b.elapsed||0)+dt;
let step=dt;
if(b.turn){const w=b.turn,at=ULT_BALANCE.zephyrTurn;
 if(!w.started&&b.t+step/b.duration>=at){
  const before=Math.max(0,(at-b.t)*b.duration);b.t=at;step-=before;
  const u=at+.18*at*(1-at);const x=b.sx+(b.tx-b.sx)*u,z=b.sz+(b.tz-b.sz)*u;
  const dx=b.tx-x,dz=b.tz-z,angle=ULT_BALANCE.zephyrAngle*Math.PI/180;
  const signs=this.rng()<.5?[-1,1]:[1,-1],choices=signs.map(sign=>({x:x+dx*Math.cos(angle)-dz*Math.sin(angle)*sign,z:z+dx*Math.sin(angle)*sign+dz*Math.cos(angle)}));
  const legal=q=>Math.abs(q.x)<=4.22*this.width&&q.z*(b.from?1:-1)>=.85&&Math.abs(q.z)<=6.85;
  const target=choices.find(legal)||choices.reduce((a,c)=>Math.abs(a.x)<=Math.abs(c.x)?a:c);
  w.started=true;w.x=x;w.z=z;w.oldX=b.tx;w.oldZ=b.tz;w.cx=x+dx*.23;w.cz=z+dz*.23;
  b.tx=clamp(target.x,-4.22*this.width,4.22*this.width);b.tz=clamp(target.z,b.from?.85:-6.85,b.from?6.85:-.85);
  if(!b.from&&this.mode==='ai'){const e=this.aiProfile.error;this.readX=clamp(b.tx+(this.rng()*2-1)*e,-4.22*this.width,4.22*this.width);this.readZ=b.tz+(this.rng()*2-1)*e*.6;this.aiDelay=Math.max(this.aiDelay,this.aiProfile.reaction*.45)}
  this.event('tempo',b.from,{x,z})
 }
 if(w.started)step*=ULT_BALANCE.zephyrSpeed
}
b.t+=step/b.duration;let t=clamp(b.t,0,1);if(this.fooled&&t>=S.volt.aiRevealAt){this.readX=b.tx;this.readZ=b.tz;this.fooled=false}
if(b.decoy?.active&&t>=S.volt.decoyUntil)b.decoy={...b.decoy,active:false}
const pos=flightPosition(b,t);b.x=pos.x;b.z=pos.z;b.y=pos.y;
if(b.frost&&!b.frost.applied&&b.z*(b.from?1:-1)>=0){b.frost.applied=true;const victim=this.p[1-b.from];victim.frost=ULT_BALANCE.frostTime;this.event('frost',victim.i)}
for(const p of this.p){if(p.pending){p.pending.left-=dt;if(p.pending.left<=0){p.pending=null;this.event("early",p.i)}else this.hit(p.i,p.pending.key?this.shotType(p,p.pending.key,p.pending.charge):p.pending.type,p.pending.charge,false,p.pending.jStroke)}}
if(b!==this.ball)return;for(const p of this.p){this.tickInput(p.i,dt);if(b!==this.ball||this.presentationHold)return}if(t>=1)this.point(b.from)}
ai(dt){
 const p=this.p[1],b=this.ball,c=this.aiProfile,training=this.mode==='training';
 if(this.phase==='serve'){if(this.server===1&&this.aiDelay<=0){if(this.usesServeRules())this.botServe();else this.hit(1)}return}
 if(!b)return;
 if(b.from===0&&this.aiDelay<=0){
  const tx=this.readX??b.tx,tz=this.readZ??b.tz;
  if(this.late&&b.t<(this.difficulty==='easy'?.73:this.difficulty==='normal'?.52:.40)){p.moving=false;return}
  // Track an intercept ahead along the projected trajectory; prediction stays imperfect.
  const advanced=!training&&this.difficulty!=='easy';
  const look=advanced?clamp(b.t+.14/b.duration,.30,1):1;
  const u=b.type==='smash'||b.ultimate?look+.18*look*(1-look):look;
  const forecast=flightPosition(b,look,tx,tz);const aimX=advanced?forecast.x:tx;
  const aimZ=advanced?Math.min(-.65,forecast.z):tz;
  const dx=aimX-p.x,dz=aimZ-p.z,dist=Math.hypot(dx,dz);
  if(!training&&b.t>.20&&dist>2.2&&p.charges&&p.dash<=0&&this.rng()<c.dash*dt*8)this.dash(1,[dx,dz]);
  if(dist>.13)this.move(p,dx,dz,dt);else p.moving=false;
  const q=this.quality(p);
  if(q!=='miss'&&b.t>(training?.53:c.hit+(this.late?.08:0))&&p.recovery<=0){
   const o=this.p[0],canSmash=b.y>=1.25&&p.stamina>=STAMINA.minStaminaToSmash;
   const cross=!training&&this.rng()<c.cross;
   p.aiStraight=!cross;
   p.aim=training?[0,0]:[cross?(Math.abs(o.x)<.4?(this.rng()<.5?-1:1):o.x>=0?-1:1):0,0];
   let kind='clear';
   if(!training){
    if(p.id===1&&p.rage>=100&&canSmash&&this.rng()<c.ultimate)kind='smash';
    else if(p.id!==1&&p.rage>=100&&this.rng()<c.ultimate)kind='ultimate';
    else if(Math.abs(o.z)>3&&this.rng()<c.drop)kind='drop';
    else if(canSmash&&this.rng()<c.smash)kind='smash';
    else if(this.rng()<c.drop*.35)kind='drop';
   }
   const power=training?0:c.charge*Math.min(1,(b.t*b.duration)/chargeMaxFor(kind==='smash'||kind==='drive'?5:4,this.chargeConfig));
   this.hit(1,kind,power,false);
  }
 }else if(Math.hypot(p.x,p.z+4)>.13)this.move(p,-p.x,-4-p.z,dt);
 else p.moving=false;
}
}
