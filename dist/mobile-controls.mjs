// Mobile HUD icon set, approved A1/A2/A3/C4. Keep native buttons and live progress.
const racket='<ellipse cx="32" cy="22" rx="11" ry="15" stroke-width="2.4"/><path d="M32 37 V55" stroke-width="3"/><path d="M32 49 V56" stroke-width="5"/><path d="M27 9 V35 M32 7 V37 M37 9 V35 M22 16 H42 M21 22 H43 M22 28 H42" stroke-width="1"/>';
const line=(body)=>'<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+body+'</g>';
const icon=(body)=>'<svg class="mobile-action-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">'+body+'</svg>';
export const MOBILE_ACTION_ICONS=Object.freeze({
 clear:icon(line('<g transform="rotate(35 32 32)">'+racket+'</g>')),
 // Head points diagonally down-right (45 degrees); shuttle and impact follow the stroke.
 smash:icon(line('<g transform="translate(-5 -6) rotate(135 32 32)">'+racket+'</g><path d="M49 28 L53 22 M56 36 L62 33 M53 48 L59 52" stroke-width="2.4"/>')+'<g transform="translate(50 48) rotate(-45)" fill="currentColor" stroke="currentColor" stroke-linejoin="round"><path d="M-6 -10 L-3 0 H3 L6 -10 Z"/><path d="M-3 1 Q0 8 3 1 Z"/></g>'),
 dash:icon(line('<path d="M10 18 L24 32 L10 46 M26 18 L40 32 L26 46 M42 18 L56 32 L42 46" stroke-width="2.4"/>')),
 ult:icon('<g fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M32 9 L39 25 L55 32 L39 39 L32 55 L25 39 L9 32 L25 25 Z" stroke-width="2.4"/><path d="M11 11 L17 17 M47 47 L53 53 M11 53 L17 47 M47 17 L53 11" stroke-width="3" fill="none"/></g>')
});
const coachIcon=(action,label)=>'<span class="coach-touch-icon" data-coach-action="'+action+'"><span class="coach-touch-glyph">'+(action==='stick'?icon(line('<circle cx="32" cy="32" r="25" stroke-width="2"/><circle cx="32" cy="32" r="10" fill="currentColor"/>')):MOBILE_ACTION_ICONS[action])+'</span><span>'+label+'</span></span>';
export function mobileTutorialMarkup(message){
 const tokens={move:['stick','Joystick'],j:['clear','Đánh'],k:['smash','Đập'],shift:['dash','Lướt'],l:['ult','Ultimate']};
 return message.replace(/\{(move|j|k|shift|l)\}/g,(_,key)=>coachIcon(...tokens[key]));
}
export function mobileTutorialAction(lesson,state,dashed=false){
 return state==='ready'?({1:'stick',2:'clear',3:'clear',4:'clear',5:'smash',6:dashed?'clear':'dash',7:'ult'}[lesson]??null):null;
}
export function mobileHelpMarkup(){return '<h2>Điều khiển cảm ứng</h2><button id="beginTutorial" class="primary">Hướng Dẫn Vào Đời</button><p>'+mobileTutorialMarkup('Dùng {move} để di chuyển và hướng cầu. Chạm {j} để bỏ nhỏ; giữ để phông sâu. Giữ {k} để tích lực đập cầu. Bấm {shift} để cứu cầu, hủy tích lực. Khi đủ nộ, bấm {l} để tung tuyệt kỹ. Riêng Kael tự kích hoạt khi đập hợp lệ.')+'</p><p>BO3 · 8 điểm/set</p>'}
const actionButton=(action,label)=>'<button type="button" data-touch="'+action+'" class="mobile-'+action+'" aria-label="'+label+'">'+MOBILE_ACTION_ICONS[action]+'</button>';
export function skillProgress({rage=0,charges=0,dashMax=1,recharge=0,dashCooldown=2.5}={}){
 const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
 const dash=charges>=dashMax?1:clamp(1-recharge/Math.max(.001,dashCooldown));
 return {ult:clamp(rage/100),dash};
}
// Mobile-only touch adapter. No mutations to combat rules or keyboard bindings.
export function joystickVector(dx,dz,radius,dead=.14){
 const length=Math.hypot(dx,dz)
 return !Number.isFinite(radius)||radius<=0||length<=radius*dead||!Number.isFinite(length)?[0,0]:[+(dx/length).toFixed(3),+(dz/length).toFixed(3)]
}
// 18% engage, 10% release: avoid flicker near the center while keeping full movement speed.
export function stableJoystick(dx,dz,radius,engaged=false){
 return joystickVector(dx,dz,radius,engaged ? .10 : .18)
}
// Scope browser zoom prevention to a live mobile match; leave lobby accessibility intact.
// Pointer events still drive gameplay. Never cancel ordinary touchstart or single-finger moves.
export function mountMatchZoomGuard(doc,enabled){
 if(!enabled)return ()=>{}
 const viewport=doc.querySelector?.('meta[name="viewport"]')
 const initial=viewport?.getAttribute('content')
 let locked=false,lastTap=null
 const prevent=e=>{if(e.cancelable)e.preventDefault()}
 const gesture=e=>{if(locked)prevent(e)}
 const pinch=e=>{if(locked&&e.touches?.length>1){lastTap=null;prevent(e)}}
 const tap=e=>{
  if(!locked)return
  const surface=e.target?.closest?.('#world, #mobileControls .mobile-stick, #mobileControls [data-touch]')
  if(!surface||e.touches?.length||e.changedTouches?.length!==1){lastTap=null;return}
  const t=e.changedTouches[0],time=e.timeStamp
  if(lastTap&&lastTap.surface===surface&&time-lastTap.time>=0&&time-lastTap.time<=320&&Math.hypot(t.clientX-lastTap.x,t.clientY-lastTap.y)<=48){
   prevent(e);lastTap=null
  }else lastTap={surface,time,x:t.clientX,y:t.clientY}
 }
 const opts={capture:true,passive:false}
 for(const type of ['gesturestart','gesturechange','gestureend'])doc.addEventListener(type,gesture,opts)
 doc.addEventListener('touchmove',pinch,opts)
 doc.addEventListener('touchend',tap,opts)
 doc.addEventListener('touchcancel',()=>{lastTap=null},opts)
 doc.addEventListener('dblclick',e=>{if(locked&&e.target?.closest?.('#world, #mobileControls'))prevent(e)},opts)
 return active=>{
  if(locked===active)return
  locked=active;lastTap=null
  doc.documentElement.classList.toggle('sl-mobile-match',locked)
  if(viewport&&initial!==null&&initial!==undefined)viewport.setAttribute('content',locked?initial.replace(/,?\s*(?:maximum-scale|minimum-scale|user-scalable)\s*=\s*[^,]+/gi,'')+', minimum-scale=1, maximum-scale=1, user-scalable=no':initial)
 }
}
export function mountMobileControls({move,press,release,cancel,advance}){
 const enabled=document.documentElement.dataset.platform==='mobile'||new URLSearchParams(location.search).get('mobile')==='1'||matchMedia('(pointer:coarse)').matches
 const setZoomLock=mountMatchZoomGuard(document,enabled)
 const root=document.createElement('section')
 root.id='mobileControls';root.hidden=true;root.setAttribute('aria-label','Điều khiển cảm ứng')
 root.innerHTML='<div class="mobile-stick" aria-label="Joystick di chuyển"><span class="mobile-stick-knob"></span></div><div class="mobile-actions">'+actionButton('dash','Lướt')+actionButton('ult','Tuyệt kỹ')+actionButton('clear','Đánh / giữ để phông')+actionButton('smash','Đập / giữ tích lực')+'</div><button type="button" class="mobile-next" hidden>TIẾP TỤC</button>'
 document.getElementById('app').append(root)
 document.documentElement.classList.toggle('sl-mobile',enabled)
 const rotate=document.createElement('div')
 rotate.id='mobileRotate';rotate.hidden=true;rotate.innerHTML='<strong>↻</strong><p>Xoay ngang điện thoại để chơi</p>'
 document.getElementById('app').append(rotate)
 const stick=root.querySelector('.mobile-stick'),knob=stick.firstElementChild,next=root.querySelector('.mobile-next')
 const active=new Map()
 let stickId=null,shown=false,live=false,engaged=false,stickRect=null,lastDir=null,lastHighlight=null
 const capture=(el,id)=>{try{el.setPointerCapture(id)}catch{ /* window fallback below */ }}
 const releaseCapture=(el,id)=>{try{if(el.hasPointerCapture?.(id))el.releasePointerCapture(id)}catch{}}
 const applyStick=e=>{
  const r=stickRect??(stickRect=stick.getBoundingClientRect()),radius=r.width*.36
  if(!radius||!Number.isFinite(radius))return
  const dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2,n=Math.hypot(dx,dz),scale=n>radius?radius/n:1
  knob.style.transform='translate('+dx*scale+'px,'+dz*scale+'px)'
  const dir=stableJoystick(dx,dz,radius,engaged);engaged=dir.some(Boolean);if(!lastDir||dir[0]!==lastDir[0]||dir[1]!==lastDir[1]){lastDir=dir;move(dir)}
  stick.classList.toggle('engaged',engaged)
 }
 function reset(){
  const had=stickId!==null||active.size>0
  const oldStick=stickId,oldActions=[...active];stickId=null;stickRect=null;lastDir=null;active.clear();engaged=false;knob.style.transform='';move([0,0]);stick.classList.remove('engaged')
  if(oldStick!==null)releaseCapture(stick,oldStick)
  for(const [id,action] of oldActions){const b=buttonByAction.get(action);if(b)releaseCapture(b,id)}
  root.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))
  return had
 }
 function abort(){if(reset())cancel()}
 const canUse=()=>shown&&live
 const lastPower=new Map()
 const buttonByAction=new Map([...root.querySelectorAll('[data-touch]')].map(b=>[b.dataset.touch,b]))
 const actions=root.querySelector('.mobile-actions'),ult=root.querySelector('.mobile-ult'),dash=root.querySelector('.mobile-dash')
 const set=(el,key,value)=>{if(el[key]!==value)el[key]=value}
 stick.addEventListener('pointerdown',e=>{if(!canUse()||stickId!==null)return;e.preventDefault();stickId=e.pointerId;stickRect=null;capture(stick,e.pointerId);applyStick(e)})
 stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId&&canUse())applyStick(e)})
 function endStick(e){if(e.pointerId!==stickId)return;stickId=null;stickRect=null;lastDir=null;engaged=false;knob.style.transform='';stick.classList.remove('engaged');move([0,0]);releaseCapture(stick,e.pointerId)}
 stick.addEventListener('pointerup',endStick)
 stick.addEventListener('pointercancel',endStick)
 stick.addEventListener('lostpointercapture',endStick)
 for(const b of root.querySelectorAll('[data-touch]')){
  const action=b.dataset.touch
  b.addEventListener('pointerdown',e=>{
   if(!canUse()||b.disabled||[...active.values()].includes(action))return
   e.preventDefault()
   // Prevent overlapping charge buttons, but allow joystick + charge + dash.
   if(['clear','smash'].includes(action)&&[...active.values()].some(a=>a==='clear'||a==='smash'))return
   active.set(e.pointerId,action);capture(b,e.pointerId);b.classList.add('held');press(action)
  })
  b.addEventListener('pointerup',e=>endAction(e,false))
  for(const type of ['pointercancel','lostpointercapture'])b.addEventListener(type,e=>endAction(e,true))
 }
 function endAction(e,cancelled){
  const action=active.get(e.pointerId);if(!action)return
  const b=buttonByAction.get(action);active.delete(e.pointerId);b.classList.remove('held')
  releaseCapture(b,e.pointerId)
  if(cancelled){if(['clear','smash'].includes(action))cancel();return}
  if(canUse())release(action)
 }
 // Capture failures and releases outside controls must not leave stuck input.
 window.addEventListener('pointerup',e=>{endStick(e);endAction(e,false)})
 window.addEventListener('pointercancel',e=>{endStick(e);endAction(e,true)})
 next.addEventListener('click',()=>{if(!shown||next.hidden)return;const tutorial=next.dataset.tutorialNext==='true';if(tutorial)next.hidden=true;advance()})
 root.addEventListener('contextmenu',e=>e.preventDefault())
 window.addEventListener('resize',()=>{stickRect=null})
 window.visualViewport?.addEventListener('resize',()=>{stickRect=null})
 window.addEventListener('blur',abort)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()})
 return {enabled,reset,held:action=>[...active.values()].includes(action),sync({matchVisible,matchActive=matchVisible,canPlay,canAdvance,rage=0,charges=0,dashMax=1,recharge=0,dashCooldown=2.5,auto=false,chargeKey=null,chargePower=null,highlight=null,tutorialAdvanceLabel=null}){
  setZoomLock(!!matchActive)
  const portrait=enabled&&innerHeight>innerWidth
  const show=enabled&&matchVisible&&!portrait
  if((shown&&!show)||(live&&(!canPlay||tutorialAdvanceLabel)))abort()
  shown=show;live=show&&canPlay&&!tutorialAdvanceLabel
  set(root,'hidden',!show||(!live&&!canAdvance));set(rotate,'hidden',!portrait);set(next,'hidden',!show||!canAdvance);set(stick,'hidden',!live);set(actions,'hidden',!live)
  set(next.dataset,'tutorialNext',String(!!tutorialAdvanceLabel));set(next,'textContent',tutorialAdvanceLabel||'TIẾP TỤC')
  const focus=live?highlight:null;
  if(focus!==lastHighlight){for(const [name,b] of [['stick',stick],...buttonByAction])b.classList.toggle('tutorial-focus',name===focus);lastHighlight=focus}
  set(ult,'disabled',auto||rage<100);ult.classList.toggle('ready',rage>=100&&!auto)
  const progress=skillProgress({rage,charges,dashMax,recharge,dashCooldown});
  set(ult.dataset,'hudStatus',(auto?'AUTO · ':'')+Math.floor(progress.ult*100)+'%');
  set(dash.dataset,'hudStatus',charges>=dashMax?(dashMax>1?charges+'/'+dashMax:''):(Math.ceil(Math.max(0,recharge)*10)/10).toFixed(1)+'s');
  set(dash,'disabled',charges<=0);dash.classList.toggle('ready',charges>0);
  for(const [b,value] of [[ult,progress.ult],[dash,progress.dash]]){
   const degrees=Math.round(value*360);
   if(b.dataset.skillProgress!==String(degrees)){b.dataset.skillProgress=String(degrees);b.style.setProperty?.('--skill-progress',degrees+'deg');}
  }
  // Authoritative charge only, no second clock or change to gameplay charge timing.
  for(const [action,key] of [['clear',4],['smash',5]]){
   const b=buttonByAction.get(action),power=live&&chargeKey===key&&Number.isFinite(chargePower)?Math.max(0,Math.min(1,chargePower)):null
   if(lastPower.has(action)&&lastPower.get(action)===power)continue
   lastPower.set(action,power)
   b.classList.toggle('charging',power!==null)
   b.classList.toggle('full-charge',power===1)
   b.style.setProperty?.('--charge-progress',((power??0)*360)+'deg')
  }
 }}
}
