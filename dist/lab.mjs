import {chargeFraction} from './charge-config.mjs';
import {chargeSheet,getChargeConfig} from './charge-sheet.mjs';
import {ATTACK_KEYS} from './charge-feel.mjs';
import {LabMatch} from './lab-engine.mjs';
import {heroes,AI_LIMITS,AI_PROFILES,CHARGE_MAX,flightPosition,clamp} from './engine.mjs';
import {DASH_BALANCE} from './skill-balance.mjs';
import {LAB_BALANCE,LAB_FIELDS,labProfile} from './lab-balance.mjs';
import {labSound,toggleSound,unlockSound} from './lab-audio.mjs';
const $=id=>document.getElementById(id),canvas=$('court'),ctx=canvas.getContext('2d');
const keys=new Set(),colors=['#77dafa','#ff956f','#75efbe','#efc976','#c6a2ff'];
const labels={clear:'PHÔNG',net:'BỎ NHỎ',drop:'BỎ NHỎ',smash:'SMASH',drive:'TẠT',ultimate:'ULTIMATE',serve:'GIAO CẦU'};
let match,freeze=0,notice='',noticeTime=0,slashes=[],trail=[],ghosts=[],last=performance.now(),acc=0,clock=0,scenario=null;
const control=[['KeyW','KeyA','KeyS','KeyD',...ATTACK_KEYS],['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyU','KeyI','KeyO']];
const fields={reaction:'Phản ứng (s)',late:'Chậm nhịp',error:'Sai số',speed:'Tốc độ',hit:'Nhịp đánh',smash:'Đập',drop:'Bỏ nhỏ',cross:'Đánh chéo',charge:'Tích lực',dash:'Lướt',ultimate:'Tuyệt kỹ'};
for(let i=0;i<2;i++){
 $('hero'+i).innerHTML=heroes.map((h,j)=>'<option value="'+j+'">'+h.name+'</option>').join('');$('hero'+i).value=i;
 $('diff'+i).innerHTML=['easy','normal','hard'].map((d,j)=>'<option value="'+d+'">'+['Dễ','Thường','Khó'][j]+'</option>').join('');$('diff'+i).value=i?'hard':'normal';$('diff'+i).onchange=()=>tuning(i);
}
$('tune').innerHTML='<b>Chỉ số</b><b>AI 1</b><b>AI 2</b>'+Object.entries(fields).map(([k,l])=>'<span>'+l+'</span>'+[0,1].map(i=>'<input aria-label="'+l+' AI '+(i+1)+'" id="t'+i+k+'" type="number" step=".01" min="'+AI_LIMITS[k][0]+'" max="'+AI_LIMITS[k][1]+'">').join('')).join('');
function tuning(i){for(const k in fields)$('t'+i+k).value=AI_PROFILES[$('diff'+i).value][k]}
tuning(0);tuning(1);
$('balance').innerHTML=Object.entries(LAB_FIELDS).map(([k,[label,min,max,step]])=>'<span>'+label+'</span><input type="number" aria-label="'+label+'" id="b-'+k+'" min="'+min+'" max="'+max+'" step="'+step+'">').join('');
function balanceDefaults(){for(const k in LAB_BALANCE)$('b-'+k).value=LAB_BALANCE[k]}
function balanceConfig(){return labProfile(Object.fromEntries(Object.keys(LAB_BALANCE).map(k=>[k,$('b-'+k).valueAsNumber])))}
balanceDefaults();
chargeSheet($('chargeSheet'),{onApply:data=>{keys.clear();match?.setChargeConfig(data);document.activeElement?.blur()}});
$('resetBalance').onclick=balanceDefaults;
$('copyBalance').onclick=async()=>{const json=JSON.stringify(balanceConfig(),null,2);try{await navigator.clipboard.writeText(json);$('copyBalance').textContent='Đã copy';setTimeout(()=>$('copyBalance').textContent='Copy JSON',1000)}catch{prompt('Copy cấu hình Gameplay Lab',json)}};
$('sound').onchange=e=>toggleSound(e.target.checked);
addEventListener('pointerdown',unlockSound);addEventListener('keydown',unlockSound);
function msg(s,t=.9){notice=s;noticeTime=t;}
function event(type,i,d){
 const p=match.p[i];
 if(type==='hit'){
  labSound(d.ultimate?'ultimate':d.type,d.charge);
  if(d.type!=='serve'){const l=match.lab;freeze=d.ultimate?l.ultimateHitStop:d.type==='smash'?l.smashHitStop:['net','drop'].includes(d.type)?l.dropHitStop:l.clearHitStop;
   slashes.push({i,age:0,type:d.type,power:d.charge,dir:[...p.aim],x:match.ball.sx,z:match.ball.sz,y:match.ball.sy});
  }
  trail=[];msg((d.ultimate?'ULTIMATE · ':d.q==='perfect'?'PERFECT · ':'')+labels[d.type]+(d.charge>=.95?' MAX':''),.65);
 }else if(type==='dive'||type==='lunge'){labSound(type);msg(type==='dive'?'DIVING SAVE!':'LUNGE SAVE!',1);slashes[slashes.length-1]&&(slashes[slashes.length-1].type='clear');}
 else if(type==='dash'){labSound(type);}
 else if(type==='point'){labSound(type);const el=$('s'+i);el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');msg(p.h.name+' +1',1.15);}
 else if(type==='set'){labSound(type);msg(p.h.name+' THẮNG VÁN',3);}
 else if(type==='over'){labSound(type);msg(p.h.name+' CHIẾN THẮNG',100);}
 else if(type==='chargeMax'){labSound(type);msg('MAX CHARGE',.35);}
 else if(type==='frost')msg('BĂNG GIÁ',.8);
 else if(type==='tempo')msg('ĐỔI HƯỚNG',.65);
}
function start(){
 keys.clear();freeze=0;slashes=[];trail=[];ghosts=[];acc=0;scenario=null;
 match=new LabMatch([+$('hero0').value,+$('hero1').value],$('mode').value,[$('diff0').value,$('diff1').value],event,{width:+$('width').value,lab:balanceConfig(),charge:getChargeConfig(),ai:[0,1].map(i=>Object.fromEntries(Object.keys(fields).map(k=>[k,$('t'+i+k).valueAsNumber])))});
 msg('GIAO CẦU',.7);$('pause').textContent='Tạm dừng';
}
function pause(){if(!match)return;match.paused=!match.paused;$('pause').textContent=match.paused?'Tiếp tục':'Tạm dừng';keys.clear();match.p.forEach(p=>match.cancelInput(p.i));}
$('start').onclick=()=>{start();document.activeElement?.blur()};$('pause').onclick=()=>{pause();$('pause').blur()};
const dirs=()=>control.map(k=>[+keys.has(k[3])- +keys.has(k[1]),+keys.has(k[2])- +keys.has(k[0])]);
function local(i){return match.labMode==='duo'||match.labMode==='ai'&&i===0}
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)pause();return;}if(match.paused)return;
 if(e.code.startsWith('Shift')){e.preventDefault();const i=match.labMode==='duo'&&e.code==='ShiftRight'?1:0;if(local(i)&&!e.repeat)match.dash(i,dirs()[i]);return;}
 for(let i=0;i<2;i++){if(!local(i))continue;const k=control[i].indexOf(e.code);if(k<0)continue;e.preventDefault();keys.add(e.code);if(k>=4&&!e.repeat){const d=dirs()[i];if(d.some(Boolean))match.p[i].aim=d;match.press(i,k);}}
});
addEventListener('keyup',e=>{keys.delete(e.code);for(let i=0;i<2;i++)if(local(i)){const k=control[i].indexOf(e.code);if(k===4||k===5)match.release(i,k);}});
addEventListener('blur',()=>{keys.clear();match?.p.forEach(p=>match.cancelInput(p.i));});
function project(x,z,y=0){const scale=1+z*.038;return [480+x*48*scale,365+z*31-y*36*scale,scale]}
function line(points,c,w=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
function poly(points,c){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=c;ctx.fill();}
function circle(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fillStyle=c;ctx.fill();}
function court(){
 ctx.fillStyle='#172632';ctx.fillRect(0,0,960,715);
 const w=4.22*match.width,plane=(x,z)=>project(x,z);
 poly([plane(-w-1,-7.5),plane(w+1,-7.5),plane(w+1,7.5),plane(-w-1,7.5)],'#344a55');
 poly([plane(-w,-6.85),plane(w,-6.85),plane(w,6.85),plane(-w,6.85)],'#246d6b');
 for(const x of [-w,-w*.84,0,w*.84,w]){if(x===0){line([plane(x,-6.85),plane(x,-2)],'#c6efeb',2);line([plane(x,2),plane(x,6.85)],'#c6efeb',2);}else line([plane(x,-6.85),plane(x,6.85)],'#c6efeb',2);}
 for(const z of [-6.85,-6,-2,0,2,6,6.85])line([plane(-w,z),plane(w,z)],'#c6efeb',2);
 for(const h of match.holes){const [x,y,s]=project(h.x,h.z);ellipse(x,y,h.radius*48*s,h.radius*24,'#422d31');ellipse(x,y,h.radius*36*s,h.radius*18,'#e47b45');}
 if($('marks').checked&&match.ball&&match.phase==='rally'){
  const b=match.ball;for(const target of [b,...(b.decoy?.active?[b.decoy]:[])]){
   const [x,y,s]=project(target.tx,target.tz);ctx.beginPath();ctx.ellipse(x,y,18*s,10*s,0,0,Math.PI*2);ctx.strokeStyle='#f4e99c';ctx.lineWidth=2;ctx.stroke();
  }
 }
}
function net(){const w=4.42*match.width;for(let j=0;j<=32;j++){const x=-w+2*w*j/32;line([project(x,0,.67),project(x,0,1.55)],'#a6c9ce66',1);}for(let j=0;j<=6;j++){const y=.67+.88*j/6;line([project(-w,0,y),project(w,0,y)],'#a6c9ce88',j===6?3:1);}for(const x of [-w,w])line([project(x,0),project(x,0,1.65)],'#ebf4f0',5);}
function player(p,ghost=false){
 const col=colors[p.id],c=p.chargeInput,power=chargeFraction(c);
 const [sx,sy,s]=project(p.x,p.z);if(!ghost)ellipse(sx,sy,24*s,9*s,'#101d29a8');
 let [x,y]=project(p.x,p.z,.86),rot=0,stretch=1;
 if(p.diving>0){const progress=1-p.diving/match.lab.diveAnimation;const dir=p.diveDir||[1,0];const sign=dir[0]<-.1?-1:1;const pose=Math.sin(Math.PI*clamp(progress/.85,0,1));rot=sign*pose*1.28;x+=sign*pose*15*s;y+=pose*22*s;stretch=1+pose*.12;}
 else if(p.lunging>0){const pose=Math.sin(Math.PI*(1-p.lunging/match.lab.lungeRecovery));const dir=p.diveDir||[1,0];rot=Math.sign(dir[0]||1)*pose*.38;x+=Math.sign(dir[0]||1)*pose*9*s;y+=pose*9*s;}
 else if(p.dash>0){rot=(p.burst?.[0]||0)*.28;}
 else if(p.moving){rot=(p.dx||0)*.10;y+=Math.sin(clock*17)*2*s;}
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(s,s*stretch);
 if(c&&power>0){ctx.shadowBlur=10+power*22;ctx.shadowColor=power>=.99?'#f9ffae':col;ctx.globalAlpha=power>=.99?.83+.17*Math.sin(clock*19):1;}
 const leg=p.moving?Math.sin(clock*13)*5:0;
 line([[-7,11],[-8+leg,27],[-13+leg,30]],'#263242',7);line([[7,11],[8-leg,27],[13-leg,30]],'#263242',7);
 poly([[-13,-5],[13,-5],[10,15],[-10,15]],col);circle(0,-20,15,col);circle(0,-19,11,'#f1d0ac');circle(-4,-20,1.9,'#253246');circle(4,-20,1.9,'#253246');
 const swing=p.swing>0&&!p.chargeInput,ang=swing?(-1.8+3.1*(1-p.swing/.34)):.42;
 line([[-11,-2],[-17,10]],col,7);ctx.save();ctx.translate(12,-3);ctx.rotate(ang);line([[0,0],[12,10],[21,1]],col,6);line([[21,1],[32,-18]],'#d4eaf0',3);ctx.beginPath();ctx.ellipse(35,-26,8,12,.2,0,2*Math.PI);ctx.strokeStyle='#d8f7f7';ctx.lineWidth=2.7;ctx.stroke();ctx.restore();ctx.restore();
 if(ghost)return;
 if(p.rage>=100){ctx.beginPath();ctx.ellipse(sx,sy,25*s,11*s,0,0,Math.PI*2);ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();}
 if(c&&match.phase==='rally'){const r=31*s,cy=y-16*s;const a=Math.PI*1.08,end=Math.PI*1.92;ctx.beginPath();ctx.arc(x,cy,r,a,end);ctx.strokeStyle='#101923';ctx.lineWidth=8*s;ctx.lineCap='round';ctx.stroke();ctx.beginPath();ctx.arc(x,cy,r,a,end);ctx.strokeStyle='#536c75';ctx.lineWidth=4.5*s;ctx.stroke();ctx.beginPath();ctx.arc(x,cy,r,a,a+(end-a)*power);ctx.strokeStyle=power>=.99?'#fff5a1':col;ctx.lineWidth=4.5*s;if(power>=.99){ctx.shadowColor='#fff5a1';ctx.shadowBlur=5+4*Math.sin(clock*19);}ctx.stroke();ctx.shadowBlur=0;ctx.lineCap='butt';}
}
function shuttle(){
 const b=match.ball;if(!b){const p=match.p[match.server];const [x,y,s]=project(p.x+.43,p.z,1.0);circle(x,y,3.7*s,'#fff');return;}
 const [sx,sy,s]=project(b.x,b.z);ellipse(sx,sy,5*s,3*s,'#192a34aa');
 if(b.decoy?.active){const f=flightPosition({...b,arc:b.decoy.arc,curve:b.decoy.curve},clamp(b.t,0,1),b.decoy.tx,b.decoy.tz);const [x,y]=project(f.x,f.z,f.y);circle(x,y,5,'#b083ff55');line([[x-5,y+6],[x+1,y-2],[x-2,y-2],[x+7,y-10]],'#d4a4ff90',1.5);}
 if(!b.decoy?.active){const trailColor=b.type==='smash'?'#ffab5970':['net','drop'].includes(b.type)?'#a8ffd633':'#cceeff55';trail.forEach((p,i)=>{const [x,y,s]=project(p.x,p.z,p.y);circle(x,y,(b.type==='smash'?4:['net','drop'].includes(b.type)?1.3:2.5)*s*(i+1)/trail.length,trailColor);});}
 const [x,y]=project(b.x,b.z,b.y);circle(x,y,7*s,'#ffffd233');poly([[x-3*s,y],[x-5*s,y-8*s],[x+5*s,y-8*s],[x+3*s,y]],'#eaf7f7');circle(x,y,3*s,'#fff');
}
function fx(){for(const f of slashes){const [x,y,s]=project(f.x,f.z,f.y);const power=f.type==='smash'?1:.43;ctx.save();ctx.translate(x,y);ctx.rotate((f.dir[0]||0)*.3);ctx.globalAlpha=Math.max(0,1-f.age/.18);ctx.shadowBlur=15*power;ctx.shadowColor=f.type==='smash'?'#ffad52':'#b9eeff';ctx.beginPath();ctx.ellipse(0,0,(18+f.age*105)*power*s,(10+f.age*40)*s,-.5,-2.5,.9);ctx.strokeStyle=f.type==='smash'?'#ffbd75':'#d8f8ff';ctx.lineWidth=(2+4*power)*s;ctx.stroke();ctx.restore();}}
function draw(){
 court();for(const i of [1,0]){if(i===0)net();for(const g of ghosts.filter(g=>g.i===i)){ctx.save();ctx.globalAlpha=.22*(1-g.age/.22);player(g.pose,true);ctx.restore();}player(match.p[i]);}shuttle();fx();$('notice').textContent=noticeTime>0?notice:'';
 for(let i=0;i<2;i++){const p=match.p[i];$('name'+i).textContent=(local(i)?'P'+(i+1):'AI '+(i+1))+' · '+p.h.name;$('s'+i).textContent=p.score;
 $('pips'+i).innerHTML=Array.from({length:3},(_,j)=>'<span class="'+(match.history[j]&&match.history[j][i]>match.history[j][1-i]?'won':'')+'">●</span>').join('');
 $('dash'+i).innerHTML='Dash '+(p.charges?'✓':p.recharge.toFixed(1)+'s')+'<i style="width:'+100*(p.charges?1:clamp(1-p.recharge/DASH_BALANCE.cooldown,0,1))+'%"></i><span class="rage">Nộ '+Math.floor(p.rage)+'% · STA '+Math.floor(p.stamina)+'%</span>';}
 $('set').textContent='VÁN '+match.set+' / 3';$('stats').textContent=['hits','smash','drops','clears','lunges','dives','ult','misses'].map((k,j)=>['Đánh','Smash','Bỏ nhỏ','Phông','Lunge','Diving','Ultimate','Mất điểm'][j]+'   '+match.p.map(p=>p.stats[k]).join('  /  ')).join('\n')+'\nRally dài nhất: '+match.maxRally;
}
function testCase(kind){
 $('mode').value='duo';start();const p=match.p[0],o=match.p[1];match.phase='rally';p.x=0;p.z=kind==='near'||kind==='drop'?1.5:4;o.z=-2;
 const h=kind==='dive'||kind==='lunge'?.65:kind==='drop'?.95:2;const bx=kind==='dive'?match.reach(p)+1.30:kind==='lunge'?match.reach(p)+.55:0;
 match.ball={from:1,type:'clear',x:bx,z:p.z,y:h,sx:bx,sz:-4,sy:1.6,tx:bx,tz:p.z+.2,arc:2.35,duration:2.1,t:.85,elapsed:1.78};
 // Scenario uses controlled fixture, same actual input/launch path as live match.
 scenario={kind,age:0};msg(kind==='dive'?'SHIFT + J':kind==='lunge'?'DI CHUYỂN + J':kind==='clear'?'GIỮ J':kind==='charge'?'GIỮ K':kind==='drop'?'CHẠM J':kind==='ultimate'?'NHẤN L':'SMASH TỪ LƯỚI',.7);
 if(kind==='ultimate')p.rage=100;
 if(kind==='near')Object.assign(match.ball,{sz:-2,sy:2,tz:2.8,t:.70,arc:2.2,duration:2});
 if(kind==='charge'||kind==='clear'){match.ball.t=.36;match.ball.duration=3.0;match.ball.sx=0;match.ball.sz=-5;match.ball.tz=4.7;match.ball.arc=2.6;match.ball.elapsed=1.08;}
 if(kind==='lunge'){match.ball.sx=bx;match.ball.sz=-1;match.ball.sy=1.4;match.ball.arc=.8;match.ball.t=.80;match.ball.duration=2.8;match.ball.tz=4.8;}
 if(kind==='dive'){match.ball.sx=bx;match.ball.sz=-1;match.ball.sy=1.4;match.ball.arc=.8;match.ball.t=.80;match.ball.duration=2.8;match.ball.tz=4.8;}
}
function scripted(dt){
 if(!scenario)return;const sc=scenario,p=match.p[0];sc.age+=dt;
 if(sc.kind==='dive'&&!sc.did&&sc.age>.08){sc.did=true;match.dash(0,[1,0]);match.press(0,4);}
 if(sc.kind==='dive'&&sc.did&&!sc.released&&sc.age>.13){sc.released=true;match.release(0,4);}
 if(sc.kind==='lunge'&&!sc.did&&sc.age>.065){sc.did=true;match.action(0,4,0);}
 if(['charge','clear'].includes(sc.kind)&&!sc.did&&sc.age>.06){sc.did=true;match.press(0,sc.kind==='clear'?4:5);}
 if(['near','drop','ultimate'].includes(sc.kind)&&!sc.did&&sc.age>.06){sc.did=true;match.action(0,sc.kind==='drop'?4:sc.kind==='ultimate'?(p.id===1?5:6):5,sc.kind==='near'?1:0);}
 if(sc.age>3)scenario=null;
}
document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{testCase(b.dataset.case);b.blur();});
function step(dt){clock+=dt;if(match.paused)return;noticeTime-=dt;slashes.forEach(s=>s.age+=dt);slashes=slashes.filter(s=>s.age<.18);
 ghosts.forEach(g=>g.age+=dt);ghosts=ghosts.filter(g=>g.age<.22);
 if(freeze>0){freeze-=dt;return;}scripted(dt);const prev=match.ball,positions=match.p.map(p=>({x:p.x,z:p.z,dash:p.dash}));const input=dirs();if(scenario?.kind==='lunge'&&!scenario.did)input[0]=[1,0];match.update(dt,input);
 match.p.forEach((p,i)=>{const before=positions[i];if(before.dash>0&&Math.hypot(p.x-before.x,p.z-before.z)>.015&&(!ghosts.some(g=>g.i===i&&g.age<.035)))ghosts.push({i,age:0,pose:{...p,x:before.x,z:before.z,chargeInput:null}});});if(match.ball&&match.phase==='rally'){if(prev!==match.ball)trail=[];trail.push({x:match.ball.x,y:match.ball.y,z:match.ball.z});if(trail.length>12)trail.shift();}
}
function frame(now){acc+=Math.min(.05,(now-last)/1000)*+$('speed').value;last=now;while(acc>=1/120){step(1/120);acc-=1/120;}draw();requestAnimationFrame(frame);}
window.labQA={get match(){return match},start,testCase,step,draw};
start();requestAnimationFrame(frame);
