import assert from 'node:assert/strict'
import {joystickVector} from './dist/mobile-controls.mjs'
import {Match} from './dist/engine.mjs'
import {readFileSync} from 'node:fs'
assert.deepEqual(joystickVector(0,0,40),[0,0])
assert.deepEqual(joystickVector(3,2,40),[0,0])
assert.deepEqual(joystickVector(40,0,40),[1,0])
assert.deepEqual(joystickVector(-30,-40,40),[-.6,-.8])
assert.deepEqual(joystickVector(0,40,40),[0,1])
const m=new Match([0,1],'duo')
m.press(0,4)
assert.equal(m.phase,'rally')
const p=m.p[1];m.press(1,5);assert.equal(p.chargeInput.key,5)
m.cancelInput(1);assert.equal(p.chargeInput,null)
const game=readFileSync(new URL('./dist/game.mjs',import.meta.url),'utf8')
assert.match(game,/const \[x,z\]=dirs\(\)\[0\]/)
assert.match(game,/Number\.isFinite\(value\)\?clamp\(value,-1,1\):0/)
console.log('PASS mobile direction, existing serve/charge/cancel, guest analog input integration')
// Exercise actual pointer handlers using a tiny DOM double (no browser required).
const {mountMobileControls}=await import('./dist/mobile-controls.mjs')
class Element{
 constructor(){this.hidden=false;this.disabled=false;this.dataset={};this.style={};this.handlers={};this.classes=new Set();this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)}}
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
const moves=[],calls=[]
const ui=mountMobileControls({move:d=>moves.push(d),press:a=>calls.push('press:'+a),release:a=>calls.push('release:'+a),cancel:()=>calls.push('cancel'),advance:()=>{}})
ui.sync({matchVisible:true,canPlay:true,rage:100,charges:1})
stick.fire('pointerdown',1,20,90)
buttons[2].fire('pointerdown',2)
assert.equal(ui.held('clear'),true);assert.deepEqual(moves.at(-1),[-.6,.8])
buttons[3].fire('pointerdown',3);assert.deepEqual(calls,['press:clear'])
buttons[2].fire('pointerup',2);assert.deepEqual(calls,['press:clear','release:clear'])
buttons[3].fire('pointerdown',3);buttons[3].fire('pointercancel',3)
assert.deepEqual(calls,['press:clear','release:clear','press:smash','cancel']);assert.deepEqual(moves.at(-1),[0,0])
buttons[2].fire('pointerdown',4);ui.sync({matchVisible:true,canPlay:false})
assert.equal(ui.held('clear'),false);assert.equal(calls.at(-1),'cancel')
buttons[2].fire('pointerup',4);assert.equal(calls.at(-1),'cancel')
console.log('PASS multi-pointer movement + charge, dual-shot exclusion, cancel, state transition')
