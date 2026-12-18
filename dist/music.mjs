import {TARGET} from './engine.mjs'
import {voiceBgmMultiplier} from './voice.mjs'
export function scoreScene(match){
 if(!match||match.phase==='over')return 'menu'
 if(match.mode==='training')return 'fight'
 return match.set===3||match.p.some(p=>p.score>=TARGET-2)?'clutch':'fight'
}
export function soundtrack(getMatch,prefs){
 const tracks=['menu','fight','clutch'].map(name=>{
  const a=new Audio();a.preload='none';a.src='./audio/bgm/'+name+'.ogg';a.loop=true;a.volume=0;return {a,name}
 })
 let unlocked=false,scene=''
 function refresh(force=false){
  if(!unlocked)return
  const match=getMatch(),next=scoreScene(match)
  for(const {a,name} of tracks){
   const active=name===next&&prefs.music>0
   if(active&&a.paused&&(force||next!==scene))a.play().catch(()=>{})
   const target=active?prefs.music*(match?.paused?.25:1)*voiceBgmMultiplier():0
   a.volume=Math.max(0,Math.min(1,a.volume+Math.max(-.032,Math.min(.032,target-a.volume))))
   if(!active&&!a.volume&&!a.paused)a.pause()
  }
  scene=next
 }
 const unlock=()=>{unlocked=true;refresh(true)}
 addEventListener('pointerdown',unlock);addEventListener('keydown',unlock)
 setInterval(refresh,60)
 return unlock
}
