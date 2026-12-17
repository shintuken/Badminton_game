export const TARGET=8
export const COURT_WIDTHS=[1.35,1.45,1.5]
export const CHARGE_MAX=.8
export const INPUT_WINDOW=.085
export const NET_CHARGE_LIMIT=.25
export const NET_RANGE=2.2
const AI_PROFILES={easy:{reaction:[.45,.72],late:.29,error:1.6,speed:.49,hit:.8},normal:{reaction:[.22,.40],late:.20,error:1.03,speed:.79,hit:.60},hard:{reaction:[.12,.25],late:.085,error:.55,speed:.94,hit:.55}}
export const heroes=[
{name:'Lyra',title:'Nữ hoàng băng giá',role:'Kiểm soát',color:0x74d9ff,armor:0x215988,s:[6,5,9,8,8],passives:['Hàn khí – bỏ nhỏ làm chậm trong 1,4s','Băng tâm – đánh trả lần thứ 3 nhận +8 nộ'],active:'Vùng băng',activeDesc:'Tự động khi bỏ nhỏ Perfect: làm chậm 2s',ult:'Hào Quang Toả Sáng',ultDesc:'Làm chói mắt đối thủ trong thoáng chốc, khó đoán hướng cầu',cd:9},
{name:'Kael',title:'Chiến thần hỏa diệm',role:'Tấn công',color:0xff7844,armor:0x8f2527,s:[5,10,7,6,8],passives:['Hỏa lực – smash nhanh hơn 12%','Bạo kích – smash Perfect thêm 10 nộ'],active:'Hỏa ấn',activeDesc:'Sau Smash Perfect tích lực cao: cường hóa đòn kế trong 5s',ult:'Hỏa Long Giáng Thế',ultDesc:'Cú smash cực nhanh có vệt lửa',cd:8},
{name:'Zephyr',title:'Lãng khách phong vũ',role:'Tốc độ',color:0x6df6c3,armor:0x176352,s:[8,5,8,7,6],passives:['Phong bộ – tốc độ di chuyển cao','Tĩnh phong – mở rộng vùng Perfect'],active:'Phong bộ',activeDesc:'Đánh Perfect: hồi nhanh lượt lướt tiếp theo',ult:'Phong Thần Liên Kích',ultDesc:'Tăng tốc và phạm vi đánh trong 5s',cd:7},
{name:'Titan',title:'Hộ thần đại địa',role:'Phòng thủ',color:0xffc36b,armor:0x816337,s:[4,8,7,10,7],passives:['Thạch giáp – giảm hiệu ứng chậm','Kiên thủ – đỡ smash nhận thêm 12 nộ'],active:'Thạch vệ',activeDesc:'Đỡ Smash: tự động tăng tầm đỡ trong 4s',ult:'Đại Địa Phản Kích',ultDesc:'Cú phản công mạnh, mở rộng tầm đỡ',cd:12},
{name:'Volt',title:'Lôi đình ma nữ',role:'Biến hóa',color:0xc49bff,armor:0x50308c,s:[8,6,10,5,7],passives:['Lôi tuyến – cầu chéo sát biên hơn','Biến chiêu – đổi kiểu đánh cộng 6 nộ'],active:'Lôi quỹ',activeDesc:'Đổi kiểu đánh Perfect: cú kế có quỹ đạo cong',ult:'Phân Thân Chi Thuật',ultDesc:'Tách cầu thành 2 hướng: 1 cầu thật rõ 100%, 1 cầu giả mờ nhẹ',cd:8}
];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const SHOTS={clear:[1.7,3.9],drop:[1.23,1.65],smash:[.91,.72],drive:[1.12,1.0],net:[1.05,1.15],serve:[1.75,2.9],ultimate:[.94,1.15]};
export class Match{
constructor(ids=[0,1],mode='duo',difficulty='normal',event=()=>{},options={}){this.width=COURT_WIDTHS.includes(options.width)?options.width:1.45;this.rng=options.rng||Math.random;this.mode=mode;this.difficulty=difficulty;this.event=event;this.ids=ids;this.p=ids.map((id,i)=>({id,i,h:heroes[id],x:0,z:i?-4:4,score:0,sets:0,rage:mode==='training'?100:0,stamina:100,cd:0,blind:0,slow:0,buff:0,ult:0,charges:3,recharge:0,dash:0,swing:0,recovery:0,aim:[0,0],last:'',streak:0,stats:{hits:0,perfect:0,smash:0,ult:0,points:0}}));this.history=[];this.set=1;this.server=0;this.phase='serve';this.rally=0;this.maxRally=0;this.ball=null;this.wait=0;this.time=0;this.aiDelay=.7;this.paused=false;this.presentationHold=false}
resetPoint(){this.fooled=false;this.late=false;this.readX=this.readZ=null;this.phase='serve';this.ball=null;this.rally=0;this.aiDelay=.65;for(const p of this.p){p.x=0;p.z=p.i?-4:4;p.blind=0;p.slow=0;p.dash=0;p.swing=0;p.recovery=0;p.buff=0;p.ult=0;p.streak=0;p.pending=null;p.chargeInput=null;p.armed=false;p.burst=null;p.aim=[0,0]}this.event('serve',this.server)}
gain(p,n){p.rage=clamp(p.rage+n,0,100)}
move(p,x,z,dt){if(this.presentationHold||this.phase!=='serve'&&this.phase!=='rally')return;if(p.dash>0&&p.burst)[x,z]=p.burst;let n=Math.hypot(x,z);if(n){x/=n;z/=n;p.aim=[x,z];p.moving=true}else p.moving=false;p.dx=x;p.dz=z;let speed=(4.05+p.h.s[0]*.24)*(p.slow>0?(p.id===3?.9:.72):1)*(p.stamina<8?.72:1)*(p.ult>0&&p.id===2?1.42:1)*(p.dash>0?2.8:1)*(p.chargeInput?.held?1-.35*clamp(p.chargeInput.age/CHARGE_MAX,0,1):1);if(p.i&&this.mode==="ai")speed*=AI_PROFILES[this.difficulty].speed;p.x=clamp(p.x+x*speed*dt,-4.42*this.width,4.42*this.width);p.z=clamp(p.z+z*speed*dt,p.i?-7.1:.65,p.i?-.65:7.1)
if(this.phase==='serve'&&p.i===this.server){
 const center=p.i?-4:4
 p.x=clamp(p.x,-1.6,1.6);p.z=clamp(p.z,center-.75,center+.75)
}}
shotType(p,k,charge=0){
 if(k===6)return 'ultimate'
 if(k===4)return Math.abs(p.z)<NET_RANGE&&charge<=NET_CHARGE_LIMIT?'net':'clear'
 return this.ball.y>=1.25&&p.stamina>=15?'smash':Math.abs(p.z)<2.2?'net':'drive'
}
action(i,k,charge=0){
 const p=this.p[i]
 if(this.paused||this.presentationHold||!['serve','rally'].includes(this.phase))return false
 if(this.phase==='serve'){if(k===6){this.event('lowrage',i);return false}return this.server===i&&(k===4||k===5)&&this.hit(i)}
 if(!this.ball||this.ball.from===i)return false
 if(k===6){if(p.rage<100){this.event('lowrage',i);return false}this.cancelInput(i);return this.hit(i,'ultimate')}
 if(![4,5].includes(k))return false
 const ok=this.hit(i,this.shotType(p,k,charge),charge);if(!ok&&p.pending)p.pending.key=k;return ok
}
// First held stroke wins; no combinations. Holding never causes repeated strokes.
press(i,k){
 const p=this.p[i]
 if(k===6||this.phase==='serve')return this.action(i,k)
 if(this.paused||this.presentationHold||this.phase!=='rally'||!this.ball||this.ball.from===i||![4,5].includes(k))return false
 const c=p.chargeInput
 if(c?.held)return false
 p.pending=null;p.chargeInput={key:k,held:true,age:0,release:false};return true
}
release(i,k){
 const c=this.p[i].chargeInput;if(!c||c.key!==k)return false
 c.held=false;c.release=true;return true
}
cancelInput(i){const p=this.p[i];p.chargeInput=null;p.pending=null}
tickInput(i,dt){
 const p=this.p[i],c=p.chargeInput;if(!c)return
 if(this.phase!=='rally'||this.ball?.from===i){p.chargeInput=null;return}
 if(c.held){const prev=c.age;c.age=Math.min(CHARGE_MAX,c.age+dt);if(prev<CHARGE_MAX&&c.age===CHARGE_MAX)this.event('chargeMax',i)}
 if(c.release){p.chargeInput=null;this.action(i,c.key,clamp(c.age/CHARGE_MAX,0,1));return}
 if(c.age>=INPUT_WINDOW&&this.quality(p)!=='miss'&&p.recovery<=0){p.chargeInput=null;this.action(i,c.key,clamp(c.age/CHARGE_MAX,0,1))}
}
preview(i,k=4){const b=this.ball,p=this.p[i],o=this.p[1-i];if(!b||this.phase!=='rally'||b.from===i)return null;const charge=p.chargeInput?clamp(p.chargeInput.age/CHARGE_MAX,0,1):0;const type=this.shotType(p,p.chargeInput?.key??k,charge);const dist=p.aim[0],toward=p.aim[1]*(i?1:-1);const tx=Math.abs(dist)>.15?Math.sign(dist)*(p.id===4?4.02:3.65)*this.width:clamp(-o.x*.35,-1.2*this.width,1.2*this.width);let base=type==='drop'||type==='net'?1.3:type==='clear'?5.35+1.4*charge:type==='drive'?4.15:4.8;if(toward>.4&&type!=='net')base=Math.max(1.2,base-1.1);else if(toward<-.4&&type!=='net')base=Math.min(6.85,base+.6);if(type==='net')base=.98+.42*charge;return{x:tx,z:base*(i?1:-1),type}}
 dash(i,dir=[0,0]){
 const p=this.p[i]
 if(this.paused||this.presentationHold||this.phase!=='rally'||!p.charges||p.dash>0)return false
 this.cancelInput(i);p.burst=dir.some(Boolean)?dir:p.aim.some(Boolean)?p.aim:[0,i?1:-1]
 if(p.charges===3)p.recharge=2.5
 p.charges--;p.dash=.19;this.event('dash',i);return true
}
active(i){const p=this.p[i],o=this.p[1-i];if(this.presentationHold||!['rally','serve'].includes(this.phase)||p.cd>0)return false;p.cd=p.h.cd;if(p.id===0)o.slow=Math.max(o.slow,2);if(p.id===1||p.id===4)p.buff=5;if(p.id===2){p.burst=null;p.dash=.36}if(p.id===3)p.buff=4;this.event('active',i);return true}
reach(p){return (this.mode==='ai'&&this.difficulty==='easy'?(p.i?.65:1.32):1.3)+[-.006,.01,-.02,-.05,.045][p.id]+(p.id===3&&p.buff>0?.32:0)+(p.ult>0?.45:0)}
quality(p){const b=this.ball;if(!b||b.from===p.i||b.z*(p.i?-1:1)<.12||b.y<.08||b.y>3.25)return 'miss';const dist=Math.hypot(b.x-p.x,b.z-p.z);return dist<this.reach(p)*(p.id===2?.78:.62)&&b.y>0.5&&b.y<2.65?'perfect':dist<this.reach(p)?'good':'miss'}
hit(i,type='clear',charge=0,buffer=true){if(this.paused||this.presentationHold)return false;const p=this.p[i],b=this.ball;if(p.recovery>0)return false;if(this.phase==='serve'&&this.server===i){this.launch(i,'serve','good',0);return true}if(this.phase!=='rally'||!b||b.from===i)return false;if(type==='ultimate'&&p.rage<100){this.event('lowrage',i);return false}let q=this.quality(p);if(q==='miss'){if(buffer){p.pending={type,charge,left:.30};p.swing=.22;this.event('miss',i)}return false}if(type==='drop'&&Math.abs(p.z)<2.2)type='net';if(type==='smash'&&p.stamina<15)type='drive';if(type==='smash'&&b.y<1.25)type='drive';this.launch(i,type,q,charge);return true}
launch(i,type,q,charge){let p=this.p[i],o=this.p[1-i],prev=this.ball,serve=type==='serve';const ultimate=type==='ultimate';
if(ultimate){p.armed=false;p.rage=0;p.stats.ult++;p.ult=p.id===2?5:p.id===3?3:0;if(p.id===0)o.blind=.82;this.event('ultimate',i)}
charge=clamp(charge,0,1);let dist=p.aim[0],toward=p.aim[1]*(i?1:-1),tx=Math.abs(dist)>.15?Math.sign(dist)*(p.id===4?4.02:3.65)*this.width:clamp(-o.x*.35,-1.2*this.width,1.2*this.width);if(q!=='perfect'&&!serve)tx=clamp(tx+(this.rng()-.5)*(11-p.h.s[2])*.09*(1-.55*charge),-4.22*this.width,4.22*this.width);
let base=type==='drop'||type==='net'?1.3:type==='clear'?5.35+1.4*charge:serve?6.25:type==='drive'?4.15:4.8;
if(toward>.4&&!serve&&type!=='net')base=Math.max(1.2,base-1.1);else if(toward<-.4&&type!=='net')base=Math.min(6.85,base+.6);
const easy=this.mode==='ai'&&this.difficulty==='easy'
if(i&&(easy||this.lesson)){tx=this.lesson?0:(Math.random()-.5)*(serve?2.3:4.6);base=this.lesson?5:4.6+Math.random()*.9}
if(type==='net'&&(!i||(!easy&&!this.lesson)))base=.98+.42*charge;else if(type==='drop')base=Math.max(.78,base-.42*charge);let tz=base*(i?1:-1),sx=serve?p.x:prev.x,sz=serve?p.z:prev.z,sy=serve?1.3:prev.y;
let [duration,arc]=SHOTS[type];duration+=Math.hypot(tx-sx,tz-sz)*.033;
if(q==='perfect')duration*=.93;if(type==='smash'){p.stamina-=15;p.stats.smash++;duration*=1-(p.h.s[1]-5)*.023;if(p.id===1)duration*=.88;}
if(type==='ultimate'&&p.id===1)duration*=.78;if(type==='ultimate'&&p.id===2)duration*=1.22;
if(p.id===1&&p.buff>0&&!serve){duration*=.85;p.buff=0}
if(type==='smash'||type==='drive')duration/=1+.35*charge;else if(type==='clear')duration/=1+.10*charge;
let curve=(p.id===4&&(p.buff>0||ultimate))?(tx>0?-1:1)*(ultimate?1.7:1):0;if(curve)p.buff=0;
if(type==='smash')duration*=q==='perfect'?.79:.89
if(ultimate&&p.id===0)duration=clamp(duration,.95,1.05)
if(i&&easy)duration*=1.23
if(i&&this.lesson)duration=2.3
duration=Math.max(duration,type==='smash'?.57:.72)
let cross=Math.abs(sz)/(Math.abs(sz)+Math.abs(tz));arc=Math.max(arc,(1.72-sy*(1-cross))/(4*cross*(1-cross)));
const decoy=ultimate&&p.id===4?{
 tx:clamp((tx>0?-1:1)*(2.6+this.rng())*this.width,-4.1*this.width,4.1*this.width),
 tz,arc:arc+.13,curve:-curve*.35,active:true
}:null
const blinded=!i&&this.mode==='ai'&&o.blind>0
const profile=AI_PROFILES[this.difficulty]
if(!i&&this.mode==='ai'){
 const distance=Math.hypot(tx-o.x,tz-o.z),pressure=clamp(distance/7+(type==='smash'||type==='drop'?.2:0)+charge*.18,0,1)
 const error=(blinded?1.35:0)+profile.error*(.5+pressure)
 this.readX=clamp(tx+(this.rng()*2-1)*error,-4.22*this.width,4.22*this.width)
 this.readZ=tz+(this.rng()*2-1)*error*.6
 this.late=!serve&&this.rng()<profile.late*(.45+.8*pressure)
 this.aiReadUntil=this.late?.40:.28
 this.aiPressure=pressure
}
this.fooled=!!(decoy&&!i&&this.mode==='ai'&&this.rng()<({easy:.55,normal:.35,hard:.18}[this.difficulty]))
if(this.fooled){this.readX=decoy.tx;this.readZ=decoy.tz;this.late=false}
this.ball={decoy,x:sx,z:sz,y:sy,sx,sz,sy,tx,tz,arc,duration,t:0,from:i,type,curve,ultimate,charge};p.pending=null;p.chargeInput=null;p.swing=.34;p.recovery=.19;p.stats.hits++;p.streak++;if(q==='perfect')p.stats.perfect++;
if(!ultimate){let n=5+(q==='perfect'?10:0)+(type==='smash'?8:0)+(prev?.type==='smash'?12:0);
if(p.id===0&&p.streak%3===0)n+=8;if(p.id===1&&type==='smash'&&q==='perfect')n+=10;if(p.id===3&&prev?.type==='smash')n+=8;if(p.id===4&&p.last&&p.last!==type)n+=6;this.gain(p,n*(.85+p.h.s[4]*.02))}
if(p.id===0&&['drop','net'].includes(type))o.slow=Math.max(o.slow,1.4);if(!ultimate&&!serve&&p.cd<=0){
 if(p.id===0&&q==='perfect'&&['drop','net'].includes(type))this.active(i)
 if(p.id===1&&type==='smash'&&q==='perfect'&&charge>=.7)this.active(i)
 if(p.id===2&&q==='perfect'&&p.charges<3){p.cd=p.h.cd;p.recharge=Math.max(.05,p.recharge-.7)}
 if(p.id===3&&prev?.type==='smash')this.active(i)
 if(p.id===4&&p.last&&p.last!==type&&q==='perfect')this.active(i)
}
p.last=type;this.phase='rally';this.rally++;this.maxRally=Math.max(this.maxRally,this.rally);this.aiDelay=profile.reaction[0]+this.rng()*(profile.reaction[1]-profile.reaction[0]);if(this.late&&!i)this.aiDelay+=.12+.18*(this.aiPressure||0);if(blinded)this.aiDelay+=.32;
if(this.fooled)this.aiDelay=Math.min(this.aiDelay,duration*.24);
this.event('hit',i,{type,q,charge});}
point(i){if(this.phase!=='rally')return;const p=this.p[i];p.stats.points++;this.server=i;this.gain(this.p[1-i],10);if(this.ball.decoy)this.ball.decoy={...this.ball.decoy,active:false};for(const a of this.p)this.cancelInput(a.i);this.phase='point';this.wait=1.25;this.event('point',i);
if(this.mode==='training'){this.server=1;return}p.score++;if(p.score===TARGET){p.sets++;this.history.push(this.p.map(x=>x.score));if(p.sets===2){this.phase='over';this.event('over',i)}else{this.phase='setbreak';this.wait=5;this.event('set',i)}}}
update(dt,dirs=[[0,0],[0,0]]){if(this.paused||this.presentationHold||this.phase==='over')return;this.time+=dt;for(const p of this.p)p.blind=Math.max(0,p.blind-dt);if(this.phase==='setbreak'||this.phase==='point'){this.wait-=dt;if(this.wait<=0){if(this.phase==='setbreak'){this.set++;for(const p of this.p){p.score=0;p.rage=0;p.cd=0;p.charges=3;p.recharge=0;p.stamina=100}}this.resetPoint()}return}
for(const p of this.p){for(const k of ['cd','slow','buff','ult','dash','swing','recovery'])p[k]=Math.max(0,p[k]-dt);p.stamina=clamp(p.stamina+dt*(p.moving?6:13),0,100)}
this.aiDelay-=dt;
for(const p of this.p){
 if(p.charges<3&&(p.recharge-=dt)<=1e-8){
  p.recharge=++p.charges===3?0:p.recharge+2.5
 }
}
this.move(this.p[0],...dirs[0],dt);
if(this.mode==='duo')this.move(this.p[1],...dirs[1],dt);else this.ai(dt);
if(this.presentationHold||this.phase!=='rally')return;let b=this.ball;b.t+=dt/b.duration;let t=clamp(b.t,0,1);if(this.fooled&&t>=.42){this.readX=b.tx;this.readZ=b.tz;this.fooled=false}
if(b.decoy?.active&&t>=.76)b.decoy={...b.decoy,active:false}
let u=b.type==='smash'||b.ultimate?t+.18*t*(1-t):t;b.x=b.sx+(b.tx-b.sx)*u+b.curve*Math.sin(Math.PI*u);b.z=b.sz+(b.tz-b.sz)*u;b.y=b.sy*(1-u)+4*b.arc*u*(1-u);
for(const p of this.p){if(p.pending){p.pending.left-=dt;if(p.pending.left<=0){p.pending=null;this.event("early",p.i)}else this.hit(p.i,p.pending.key?this.shotType(p,p.pending.key,p.pending.charge):p.pending.type,p.pending.charge,false)}}
if(b!==this.ball)return;for(const p of this.p){this.tickInput(p.i,dt);if(b!==this.ball||this.presentationHold)return}if(t>=1)this.point(b.from)}
ai(dt){let p=this.p[1],b=this.ball;if(this.phase==='serve'){if(this.server===1&&this.aiDelay<=0)this.hit(1);return}if(!b)return;
const easy=this.mode==='ai'&&this.difficulty==='easy'
if(b.from===0&&this.aiDelay<=0){
 const tx=this.readX??b.tx,tz=this.readZ??b.tz
 if(this.late&&b.t<(this.difficulty==='easy'?.73:this.difficulty==='normal'?.57:.43)){p.moving=false;return}
 if(Math.hypot(tx-p.x,tz-p.z)>.1)this.move(p,tx-p.x,tz-p.z,dt)
 else p.moving=false
 if(this.quality(p)!=='miss'&&b.t>(this.mode==='training'?.53:AI_PROFILES[this.difficulty].hit+(this.late?.08:0))){
 p.aim=this.mode==='training'||easy?[0,0]:[Math.random()>.5?1:-1,Math.random()>.65?1:-1]
 const kind=this.mode==='training'||easy?'clear':p.rage>=100?'ultimate':Math.random()<.32?'drop':Math.random()<.5?'smash':'clear'
 this.hit(1,kind,0,false)
 }
}else if(Math.hypot(p.x,p.z+4)>.13)this.move(p,-p.x,-4-p.z,dt)
else p.moving=false
}
}
