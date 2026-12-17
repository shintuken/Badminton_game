// Three non-repeating variations per intensity. A new reaction fades the old one.
const banks=Array.from({length:3},(_,level)=>Array.from({length:3},(_,i)=>{
 const a=new Audio('crowd/'+level+'-'+i+'.mp3');a.preload='auto';return a
}))
let last=[-1,-1,-1],current,stamp=-Infinity
export function silence(){for(const bank of banks)for(const a of bank)a.pause();current=null;stamp=-Infinity}
export function react(level,settings,preview=false){
 if(!settings.crowd||!settings.volume||!settings.stands)return
 const now=performance.now()
 if(!preview&&level===0&&now-stamp<550)return
 stamp=now
 const i=last[level]<0?Math.floor(Math.random()*3):(last[level]+1+Math.floor(Math.random()*2))%3
 last[level]=i
 const clip=banks[level][i],old=current
 current=clip
 if(old&&!old.paused&&old!==clip){
  const initial=old.volume
  function fade(){if(current===old||old.paused)return
   const v=1-(performance.now()-now)/135
   if(v<=0)old.pause();else{old.volume=initial*v;requestAnimationFrame(fade)}}
  fade()
 }
 clip.currentTime=0;clip.volume=Math.min(1,settings.volume*settings.stands*[1.24,1.68,2.05][level])
 clip.playbackRate=.97+Math.random()*.06;clip.play().catch(()=>{})
}
