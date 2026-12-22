import {TARGET} from './engine.mjs'
import {voiceBgmMultiplier} from './voice.mjs'
import {audioLevel} from './audio-mixer.mjs'
export function scoreScene(match){
 if(!match||match.phase==='over')return 'menu'
 if(match.mode==='training')return 'fight'
 return match.set===3||match.p.some(p=>p.score>=TARGET-2)?'clutch':'fight'
}

// One looping Web Audio source, with an independent gain. HTMLMediaElement.volume
// can be ignored on iOS; never use its readback to decide whether to stop a track.
export function soundtrack(getMatch,prefs,getContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)()){
 const buffers=new Map(),pending=new Map(),retryAt=new Map()
 let ctx,gain,source=null,playing='',unlocked=false,suspended=false
 const hidden=()=>document.hidden||suspended
 const desired=()=>!unlocked||hidden()||audioLevel(prefs.music)===0?'':scoreScene(getMatch())
 const stop=()=>{
  if(!source)return
  const old=source;source=null;playing=''
  try{old.stop()}catch{}
  old.disconnect()
 }
 const setup=()=>{
  if(!ctx){ctx=getContext();if(!ctx)return false;gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination)}
  return true
 }
 function load(name){
  if(buffers.has(name)||pending.has(name)||Date.now()<(retryAt.get(name)||0))return
  const p=fetch('./audio/bgm/'+name+'.ogg')
   .then(r=>{if(!r.ok)throw Error('BGM '+r.status);return r.arrayBuffer()})
   .then(data=>ctx.decodeAudioData(data))
   .then(buffer=>{buffers.set(name,buffer);retryAt.delete(name)})
   .catch(()=>{retryAt.set(name,Date.now()+3000)})
   .finally(()=>{pending.delete(name);refresh()})
  pending.set(name,p)
 }
 function refresh(){
  const next=desired()
  if(source&&next!==playing)stop()
  if(!next||!ctx)return
  const target=audioLevel(prefs.music)*(getMatch()?.paused?.25:1)*voiceBgmMultiplier()
  gain.gain.value=audioLevel(target)
  if(!buffers.has(next)){load(next);return}
  if(source||ctx.state!=='running')return
  const node=ctx.createBufferSource()
  node.buffer=buffers.get(next);node.loop=true
  node.connect(gain);source=node;playing=next
  node.onended=()=>{if(source===node){source=null;playing=''}node.disconnect()}
  try{node.start()}catch{stop()}
 }
 function resume(){
  if(!ctx||ctx.state==='running')return
  // Call resume inside the actual gesture, including iOS touch/click.
  try{Promise.resolve(ctx.resume()).then(refresh).catch(()=>{})}catch{}
 }
 function unlock(){
  unlocked=true
  if(hidden())return
  try{if(setup()){resume();refresh()}}catch{}
 }
 function visibility(){
  if(hidden()){stop();return}
  if(unlocked){resume();refresh()}
 }
 function pageHide(){suspended=true;stop()}
 function pageShow(){suspended=false;visibility()}
 for(const event of ['pointerdown','click','touchend','keydown'])addEventListener(event,unlock)
 document.addEventListener('visibilitychange',visibility)
 addEventListener('pagehide',pageHide);addEventListener('pageshow',pageShow)
 setInterval(refresh,60)
 return unlock
}
