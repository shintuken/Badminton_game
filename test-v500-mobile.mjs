import assert from 'node:assert/strict'
import {joystickVector,stableJoystick} from './dist/mobile-controls.mjs'
import {Match} from './dist/engine.mjs'
import {readFileSync} from 'node:fs'
assert.deepEqual(joystickVector(0,0,40),[0,0])
assert.deepEqual(joystickVector(3,2,40),[0,0])
assert.deepEqual(joystickVector(40,0,40),[1,0])
assert.deepEqual(joystickVector(-30,-40,40),[-.6,-.8])
assert.deepEqual(joystickVector(0,40,40),[0,1])
assert.deepEqual(joystickVector(40,0,0),[0,0])
assert.deepEqual(stableJoystick(6,0,40,false),[0,0])
assert.deepEqual(stableJoystick(6,0,40,true),[1,0])
assert.deepEqual(stableJoystick(3,0,40,true),[0,0])
const m=new Match([0,1],'duo')
m.press(0,4)
assert.equal(m.phase,'rally')
const p=m.p[1];m.press(1,4);assert.equal(p.chargeInput.key,4)
m.cancelInput(1);assert.equal(p.chargeInput,null)
m.press(1,5);assert.equal(p.chargeInput,null);assert.equal(p.pending.charge,1)
const game=readFileSync(new URL('./dist/game.mjs',import.meta.url),'utf8')
assert.match(game,/const \[x,z\]=dirs\(\)\[0\]/)
assert.match(game,/Number\.isFinite\(value\)\?clamp\(value,-1,1\):0/)
console.log('PASS mobile direction, existing serve/charge/cancel, guest analog input integration')
// Exercise actual pointer handlers using a tiny DOM double (no browser required).
const {mountMobileControls}=await import('./dist/mobile-controls.mjs')
class Element{
 constructor(){this.hidden=false;this.disabled=false;this.dataset={};this.style={setProperty:(k,v)=>this.style[k]=v};this.handlers={};this.classes=new Set();this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)}}
 addEventListener(k,fn){(this.handlers[k]??=[]).push(fn)}
 fire(k,id,x=0,y=0){for(const fn of this.handlers[k]||[])fn({pointerId:id,clientX:x,clientY:y,preventDefault(){}})}
 setPointerCapture(){}
 append(){}
 setAttribute(){}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}
}
const app=new Element(),root=new Element(),rotate=new Element(),stick=new Element(),next=new Element(),actions=new Element(),html=new Element()
stick.firstElementChild=new Element()
const buttons=['dash','ult','clear','smash'].map(t=>{const el=new Element();el.dataset.touch=t;return el})
root.querySelector=s=>({'.mobile-stick':stick,'.mobile-next':next,'.mobile-actions':actions,'.mobile-ult':buttons[1],'.mobile-dash':buttons[0]})[s]
root.querySelectorAll=s=>s==='.held'?buttons.filter(b=>b.classes.has('held')):buttons
globalThis.location={search:'?mobile=1'};globalThis.matchMedia=()=>({matches:true});globalThis.innerWidth=800;globalThis.innerHeight=400
globalThis.window=new Element();globalThis.document=new Element()
let created=0;document.createElement=()=>created++===0?root:rotate;document.getElementById=()=>app;document.documentElement=html
const moves=[],calls=[];let advances=0
const ui=mountMobileControls({move:d=>moves.push(d),press:a=>calls.push('press:'+a),release:a=>calls.push('release:'+a),cancel:()=>calls.push('cancel'),advance:()=>{advances++}})
ui.sync({matchVisible:true,canPlay:true,rage:100,charges:1})
stick.fire('pointerdown',1,20,90)
buttons[2].fire('pointerdown',2)
assert.equal(ui.held('clear'),true);assert.deepEqual(moves.at(-1),[-.6,.8])
buttons[3].fire('pointerdown',3);assert.deepEqual(calls,['press:clear'])
buttons[2].fire('pointerup',2);assert.deepEqual(calls,['press:clear','release:clear'])
buttons[3].fire('pointerdown',3);buttons[3].fire('pointercancel',3)
assert.deepEqual(calls,['press:clear','release:clear','press:smash','cancel']);assert.deepEqual(moves.at(-1),[-.6,.8])
stick.fire('pointercancel',1);assert.deepEqual(moves.at(-1),[0,0])
buttons[2].fire('pointerdown',4);ui.sync({matchVisible:true,canPlay:false})
assert.equal(ui.held('clear'),false);assert.equal(calls.at(-1),'cancel')
buttons[2].fire('pointerup',4);assert.equal(calls.at(-1),'cancel')
console.log('PASS multi-pointer movement + charge, dual-shot exclusion, cancel, state transition')

ui.sync({matchVisible:true,canPlay:true,rage:100,charges:1,chargeKey:4,chargePower:.5})
assert.equal(buttons[2].style['--charge-progress'],'180deg')
assert(buttons[2].classes.has('charging'))
ui.sync({matchVisible:true,canPlay:true,rage:100,charges:1,chargeKey:4,chargePower:1})
assert(buttons[2].classes.has('full-charge'))
ui.sync({matchVisible:true,canPlay:true,rage:100,charges:1})
assert(!buttons[2].classes.has('charging'))
stick.fire('pointerdown',5,80,50);buttons[3].fire('pointerdown',6)
stick.fire('lostpointercapture',5);assert(ui.held('smash'));assert.deepEqual(moves.at(-1),[0,0])
window.fire('pointerup',6);assert(!ui.held('smash'));assert.equal(calls.at(-1),'release:smash')
buttons[2].fire('pointerdown',7);buttons[0].fire('pointerdown',8)
buttons[0].fire('pointercancel',8);assert(ui.held('clear'))
innerHeight=900;ui.sync({matchVisible:true,canPlay:true})
assert(root.hidden);assert(!ui.held('clear'));assert.equal(calls.at(-1),'cancel')
console.log('PASS V5.0.2 hysteresis, independent pointer cancellation, global release, charge ring and rotation')

// iOS match-only viewport and gesture guard. Normal taps and two-finger button presses are not cancelled.
const {mountMatchZoomGuard}=await import('./dist/mobile-controls.mjs')
const doc=new Element(),view=new Element(),surf=new Element(),menu=new Element()
let content='width=device-width, initial-scale=1, viewport-fit=cover'
const initial=content;view.getAttribute=()=>content;view.setAttribute=(k,v)=>content=v;doc.querySelector=()=>view;doc.documentElement=new Element()
surf.closest=()=>surf;menu.closest=()=>null
function event(type, target=surf, touches=[], changedTouches=[{clientX:20,clientY:30}], timeStamp=100){let blocked=false;for(const fn of doc.handlers[type]||[])fn({target,touches,changedTouches,timeStamp,cancelable:true,preventDefault(){blocked=true}});return blocked}
const lock=mountMatchZoomGuard(doc,true)
assert(!event('gesturestart'));lock(true);assert(content.includes('maximum-scale=1'));assert(doc.documentElement.classes.has('sl-mobile-match'))
assert(event('gesturestart'));assert(event('gesturechange'));assert(!event('touchstart',surf,[{},{}]));assert(!event('touchmove',surf,[{}]));assert(event('touchmove',surf,[{},{}]))
assert(!event('touchend',surf,[],undefined,100));assert(event('touchend',surf,[],undefined,250));assert(!event('touchend',menu,[],undefined,300));assert(!event('touchend',menu,[],undefined,430));
lock(false);assert.equal(content,initial);assert(!doc.documentElement.classes.has('sl-mobile-match'));assert(!event('gesturestart'));assert(!event('touchmove',surf,[{},{}]))
console.log('PASS mobile match viewport lock, gesture/pinch prevention, double tap, menu clicks and restoration')

// V5.1.2: bottom-right tutorial confirmation replaces action controls until the next drill.
innerHeight=400
ui.sync({matchVisible:true,canPlay:true,rage:100,charges:1})
buttons[2].fire('pointerdown',91);assert(ui.held('clear'))
ui.sync({matchVisible:true,canPlay:false,canAdvance:true,tutorialAdvanceLabel:'TIẾP TỤC'})
assert(!root.hidden);assert(!next.hidden);assert(stick.hidden&&actions.hidden)
assert.equal(next.dataset.tutorialNext,'true');assert.equal(next.textContent,'TIẾP TỤC')
assert(!ui.held('clear'));assert.equal(calls.at(-1),'cancel')
next.fire('click',99);next.fire('click',99);assert.equal(advances,1)
ui.sync({matchVisible:true,canPlay:true,canAdvance:false,rage:100,charges:1})
assert(next.hidden);assert(!stick.hidden&&!actions.hidden);next.fire('click',99);assert.equal(advances,1)
ui.sync({matchVisible:true,canPlay:false,canAdvance:true,tutorialAdvanceLabel:'THỬ LẠI'})
assert.equal(next.textContent,'THỬ LẠI')
ui.sync({matchVisible:false,canPlay:false,canAdvance:false});next.fire('click',99);assert.equal(advances,1)
ui.sync({matchVisible:true,canPlay:false,canAdvance:true})
assert.equal(next.dataset.tutorialNext,'false');assert.equal(next.textContent,'TIẾP TỤC')
next.fire('click',99);assert.equal(advances,2)
console.log('PASS tutorial thumb continue, cancellation, double tap protection, retry, gameplay restore and normal round continue')
