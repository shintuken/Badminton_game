// Presentation-only settings. Never change simulation, input or network cadence.
export const MOBILE_PROFILES=Object.freeze({
 high:Object.freeze({pixelRatio:1.35,shadows:true,shadowSize:1024,crowd:28,ambientHz:30}),
 balanced:Object.freeze({pixelRatio:1,shadows:false,shadowSize:1024,crowd:12,ambientHz:15}),
 low:Object.freeze({pixelRatio:.72,shadows:false,shadowSize:512,crowd:8,ambientHz:10})
})
export function mobileProfile(mode='auto',degraded=false,software=false){
 const key=mode==='high'?'high':mode==='low'||(mode==='auto'&&degraded)?'low':'balanced'
 const p=MOBILE_PROFILES[key]
 return software?{...p,key,pixelRatio:Math.min(.8,p.pixelRatio),shadows:false,crowd:0}:{...p,key}
}
// 4 blocks of seven seats. Equal selection on both sides and both blocks.
export const mobileSeatVisible=(index,budget)=>index>=0&&index<28&&index%7<Math.floor(budget/4)
export class MobileFrameMonitor{
 constructor(){this.reset()}
 reset(){this.frames=0;this.ms=0;this.lowWindows=0;this.fps=0}
 sample(ms){
  if(!Number.isFinite(ms)||ms<=0||ms>500)return false
  this.ms+=ms;this.frames++
  if(this.ms<2200)return false
  this.fps=1000*this.frames/this.ms;this.frames=0;this.ms=0
  this.lowWindows=this.fps<42?this.lowWindows+1:0
  return this.lowWindows>=2
 }
}
