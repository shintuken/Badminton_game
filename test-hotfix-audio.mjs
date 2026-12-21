import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve(process.argv[2]||'.')
const imp=f=>import(pathToFileURL(root+'/dist/'+f))
const oldRoot=process.argv[3]&&resolve(process.argv[3])
const listeners=new Map(),docListeners=new Map(),intervals=[]
const add=(map,type,fn)=>{const list=map.get(type)||[];list.push(fn);map.set(type,list)}
const fire=(map,type,event={})=>{for(const fn of map.get(type)||[])fn(event)}
globalThis.addEventListener=(type,fn)=>add(listeners,type,fn)
globalThis.document={hidden:false,addEventListener:(type,fn)=>add(docListeners,type,fn)}
globalThis.setInterval=fn=>{intervals.push(fn);return intervals.length}
const tick=()=>{for(const fn of intervals)fn()}
const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve()}
globalThis.localStorage={getItem:()=>null,setItem:()=>{}}
const fakeMatch=(score=0)=>({mode:'ai',phase:'rally',set:1,p:[{score},{score:0}],paused:false})
// Reproduce original code on a media element with the iOS volume behavior.
if(oldRoot){
 const oldCode=readFileSync(oldRoot+'/dist/music.mjs','utf8').replace(/^import .*\n/gm,'').replace(/export function/g,'function')
 const elements=[]
 class IOSAudio{constructor(){this.paused=true;elements.push(this)}get volume(){return 1}set volume(v){}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
 let match=null,prefs={music:.32}
 const old=new Function('TARGET','voiceBgmMultiplier','Audio','addEventListener','setInterval',oldCode+';return soundtrack')(
  8,()=>1,IOSAudio,()=>{},fn=>{old.tick=fn})
 const unlock=old(()=>match,prefs);unlock();assert.equal(elements.filter(a=>!a.paused).length,1)
 match=fakeMatch();for(let i=0;i<30;i++)old.tick()
 assert.equal(elements.filter(a=>!a.paused).length,2,'old iOS overlap must reproduce')
 prefs.music=0;for(let i=0;i<30;i++)old.tick()
 assert.equal(elements.filter(a=>!a.paused).length,2,'old mute does not stop')
 console.log('BEFORE: iOS-like volume readback=1 reproduces overlap and broken mute in original soundtrack')
}
const started=[],requests=[],gates=new Map()
globalThis.Audio=class{constructor(){throw Error('Must not construct HTMLAudio for BGM/crowd')}}
globalThis.fetch=url=>{
 requests.push(url)
 if(gates.has(url))return gates.get(url).promise
 return Promise.resolve({ok:true,arrayBuffer:async()=>url})
}
function gate(url){let done;const promise=new Promise(resolve=>{done=()=>resolve({ok:true,arrayBuffer:async()=>url})});gates.set(url,{promise,done});return ()=>{gates.get(url).done();gates.delete(url)}}
function node(){return {out:null,connect(to){this.out=to},disconnect(){this.out=null}}}
function param(){return {value:1,setValueAtTime(v){this.value=v},cancelScheduledValues(){},exponentialRampToValueAtTime(v){this.value=v}}}
class Context{
 constructor(){this.destination={};this.state='suspended';this.currentTime=0;this.resumeCalls=0;this.block=false}
 resume(){this.resumeCalls++;if(this.block)return Promise.reject(Error('user gesture required'));this.state='running';return Promise.resolve()}
 createGain(){return Object.assign(node(),{gain:param()})}
 decodeAudioData(url){return Promise.resolve({url,duration:30})}
 createBufferSource(){return Object.assign(node(),{loop:false,playbackRate:{value:1},start(){this.active=true;started.push(this)},stop(){if(!this.active)throw Error('stopped');this.active=false;this.onended?.()}})}
}
const {soundtrack}=await imp('music.mjs'),{configureAudioMixer,audioOutput}=await imp('audio-mixer.mjs')
const {primeSfx,playSfx}=await imp('sfx.mjs'),{primeVoices,playVoice,stopVoice}=await imp('voice.mjs')
const {react,silence}=await imp('stands.mjs')
const ctx=new Context(),prefs={music:.32,volume:.45,stands:.9,crowd:true}
let match=null,cases=0
const mix=configureAudioMixer(ctx,prefs)
const unlock=soundtrack(()=>match,prefs,()=>ctx)
const bgm=()=>started.filter(s=>s.active&&s.loop)
const expectBgm=(name,vol)=>{const a=bgm();assert.equal(a.length,name?1:0);if(name){assert(a[0].buffer.url.endsWith(name+'.ogg'));if(vol!==undefined)assert(Math.abs(a[0].out.gain.value-vol)<1e-9)}cases++}
tick();expectBgm(null)
ctx.block=true;fire(listeners,'pointerdown');await flush();expectBgm(null)
ctx.block=false;fire(listeners,'touchend');await flush();expectBgm('menu',.32)
for(let i=0;i<40;i++){fire(listeners,'pointerdown');tick()}expectBgm('menu',.32);assert.equal(started.filter(s=>s.loop).length,1)
prefs.music=.1;unlock();expectBgm('menu',.1)
prefs.music=0;unlock();expectBgm(null)
prefs.music=.8;unlock();expectBgm('menu',.8)
const finishFight=gate('./audio/bgm/fight.ogg')
match=fakeMatch();tick();expectBgm(null)
prefs.music=0;unlock();finishFight();await flush();expectBgm(null)
prefs.music=.3;unlock();expectBgm('fight',.3)
match.paused=true;tick();expectBgm('fight',.075)
match.paused=false
const finishClutch=gate('./audio/bgm/clutch.ogg');match=fakeMatch(6);tick();expectBgm(null)
match=null;tick();expectBgm('menu',.3)
finishClutch();await flush();expectBgm('menu',.3)
match=fakeMatch(6);tick();expectBgm('clutch',.3)
document.hidden=true;fire(docListeners,'visibilitychange');expectBgm(null);tick();expectBgm(null)
fire(listeners,'click');expectBgm(null)
document.hidden=false;fire(docListeners,'visibilitychange');await flush();expectBgm('clutch',.3)
fire(listeners,'pagehide');expectBgm(null)
tick();expectBgm(null)
fire(listeners,'pageshow');expectBgm('clutch',.3)
prefs.music=0;unlock();expectBgm(null)
fire(listeners,'pagehide');fire(listeners,'pageshow');expectBgm(null)
assert.equal(requests.filter(x=>x.includes('/bgm/')).length,3)
assert.equal(audioOutput(ctx),mix.effects)
primeSfx(ctx);primeVoices(ctx,[0]);await flush()
assert(playSfx(ctx,'hit_drive',1,{noJitter:true}));cases++
const sfx=started.at(-1);assert.equal(sfx.out.out,mix.effects)
prefs.volume=.15;configureAudioMixer(ctx,prefs);assert.equal(mix.effects.gain.value,.15);assert(sfx.active);cases++
prefs.volume=0;configureAudioMixer(ctx,prefs);assert.equal(sfx.out.out.gain.value,0);cases++
prefs.volume=.5;configureAudioMixer(ctx,prefs)
assert(playVoice(ctx,0,'start',1,{preview:true}));const voice=started.at(-1);assert.equal(voice.out.out,mix.effects);cases++
prefs.music=.4;unlock();expectBgm('clutch',.4*.58)
stopVoice(false);expectBgm('clutch');tick();expectBgm('clutch',.4)
assert(react(2,prefs,true,ctx));const cheer=started.at(-1);assert.equal(cheer.out.out,mix.stands);cases++
prefs.stands=.2;configureAudioMixer(ctx,prefs);assert.equal(cheer.out.out.gain.value,.1);cases++
prefs.crowd=false;configureAudioMixer(ctx,prefs);assert.equal(cheer.out.out.gain.value,0);silence();assert(!cheer.active);cases++
configureAudioMixer(ctx,prefs,true);assert.equal(mix.effects.gain.value,0);cases++
configureAudioMixer(ctx,prefs,false);assert.equal(mix.effects.gain.value,.5);cases++
console.log('PASS '+cases+' BGM/mixer/SFX/voice/crowd cases (mock AudioContext with actual modules)')
