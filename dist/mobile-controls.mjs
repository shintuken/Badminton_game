// Mobile-only touch adapter. No mutations to combat rules or keyboard bindings.
export function joystickVector(dx,dz,radius,dead=.14){
 const length=Math.hypot(dx,dz)
 return length<=radius*dead||!Number.isFinite(length)?[0,0]:[+(dx/length).toFixed(3),+(dz/length).toFixed(3)]
}
export function mountMobileControls({move,press,release,cancel,advance}){
 const enabled=new URLSearchParams(location.search).get('mobile')==='1'||matchMedia('(pointer:coarse)').matches
 const root=document.createElement('section')
 root.id='mobileControls';root.hidden=true;root.setAttribute('aria-label','Điều khiển cảm ứng')
 root.innerHTML='<div class="mobile-stick" aria-label="Joystick di chuyển"><span class="mobile-stick-knob"></span></div><div class="mobile-actions"><button type="button" data-touch="dash" class="mobile-dash">LƯỚT</button><button type="button" data-touch="ult" class="mobile-ult">ULTI</button><button type="button" data-touch="clear" class="mobile-clear">ĐÁNH<small>Giữ để phông</small></button><button type="button" data-touch="smash" class="mobile-smash">ĐẬP<small>Giữ tích lực</small></button></div><button type="button" class="mobile-next" hidden>TIẾP TỤC</button>'
 document.getElementById('app').append(root)
 document.documentElement.classList.toggle('sl-mobile',enabled)
 const rotate=document.createElement('div')
 rotate.id='mobileRotate';rotate.hidden=true;rotate.innerHTML='<strong>↻</strong><p>Xoay ngang điện thoại để chơi</p>'
 document.getElementById('app').append(rotate)
 const stick=root.querySelector('.mobile-stick'),knob=stick.firstElementChild,next=root.querySelector('.mobile-next')
 const active=new Map()
 let stickId=null,shown=false,live=false
 const applyStick=e=>{
  const r=stick.getBoundingClientRect(),radius=r.width*.36
  const dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2,n=Math.hypot(dx,dz),scale=n>radius?radius/n:1
  knob.style.transform='translate('+dx*scale+'px,'+dz*scale+'px)'
  move(joystickVector(dx,dz,radius))
 }
 function reset(){
  const had=stickId!==null||active.size>0
  stickId=null;active.clear();knob.style.transform='';move([0,0])
  root.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))
  return had
 }
 function abort(){if(reset())cancel()}
 const canUse=()=>shown&&live
 stick.addEventListener('pointerdown',e=>{if(!canUse()||stickId!==null)return;e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(e.pointerId);applyStick(e)})
 stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId&&canUse())applyStick(e)})
 function endStick(e){if(e.pointerId!==stickId)return;stickId=null;knob.style.transform='';move([0,0])}
 stick.addEventListener('pointerup',endStick)
 stick.addEventListener('pointercancel',e=>{if(e.pointerId===stickId)abort()})
 stick.addEventListener('lostpointercapture',e=>{if(e.pointerId===stickId)abort()})
 for(const b of root.querySelectorAll('[data-touch]')){
  const action=b.dataset.touch
  b.addEventListener('pointerdown',e=>{
   if(!canUse()||b.disabled||[...active.values()].includes(action))return
   e.preventDefault()
   // Prevent overlapping charge buttons, but allow joystick + charge + dash.
   if(['clear','smash'].includes(action)&&[...active.values()].some(a=>a==='clear'||a==='smash'))return
   active.set(e.pointerId,action);b.setPointerCapture(e.pointerId);b.classList.add('held');press(action)
  })
  b.addEventListener('pointerup',e=>{if(active.get(e.pointerId)!==action)return;e.preventDefault();active.delete(e.pointerId);b.classList.remove('held');if(canUse())release(action)})
  for(const type of ['pointercancel','lostpointercapture'])b.addEventListener(type,e=>{if(active.has(e.pointerId))abort()})
 }
 next.addEventListener('click',advance)
 root.addEventListener('contextmenu',e=>e.preventDefault())
 window.addEventListener('blur',abort)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()})
 return {enabled,reset,held:action=>[...active.values()].includes(action),sync({matchVisible,canPlay,canAdvance,rage=0,charges=0,auto=false}){
  const portrait=enabled&&innerHeight>innerWidth
  const show=enabled&&matchVisible&&!portrait
  if((shown&&!show)||(live&&!canPlay))abort()
  shown=show;live=show&&canPlay
  root.hidden=!show||(!live&&!canAdvance)
  rotate.hidden=!portrait
  next.hidden=!canAdvance
  stick.hidden=!live
  root.querySelector('.mobile-actions').hidden=!live
  const ult=root.querySelector('.mobile-ult'),dash=root.querySelector('.mobile-dash')
  ult.disabled=auto||rage<100;ult.classList.toggle('ready',rage>=100&&!auto);ult.textContent=auto?'AUTO':'ULTI'
  dash.disabled=charges<=0;dash.textContent=charges?'LƯỚT':'HỒI'
 }}
}
