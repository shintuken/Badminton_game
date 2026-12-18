// Cheer audio bank (played on match-winning final point or Settings preview).
const CHEER_URLS=[
 'audio/cheer/sfx_cheer_07_quick_win.wav',
 'audio/cheer/sfx_cheer_13_rally_applause.wav',
 'audio/cheer/sfx_cheer_14_rally_final_whoop.wav',
]
const clips=CHEER_URLS.map(url=>{
 const a=new Audio();a.preload='none';a.src=url;return a
})
let last=-1,current=null,stamp=-Infinity
export function silence(){for(const a of clips)a.pause();current=null;stamp=-Infinity}
export function react(level,settings,preview=false){
 if(!settings.crowd||!settings.volume||!settings.stands)return
 const now=performance.now()
 if(!preview&&now-stamp<550)return
 stamp=now
 const i=last<0?Math.floor(Math.random()*clips.length):(last+1+Math.floor(Math.random()*(clips.length-1)))%clips.length
 last=i
 const clip=clips[i],old=current
 current=clip
 if(old&&!old.paused&&old!==clip){
  const initial=old.volume
  function fade(){if(current===old||old.paused)return
   const v=1-(performance.now()-now)/135
   if(v<=0)old.pause();else{old.volume=initial*v;requestAnimationFrame(fade)}}
  fade()
 }
 clip.currentTime=0
 clip.volume=Math.min(1,settings.volume*settings.stands*1.05)
 clip.playbackRate=.98+Math.random()*.04
 clip.play().catch(()=>{})
}
