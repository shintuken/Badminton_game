// Keep only a short rolling window of pose and shuttle data.
export class Replay {
 constructor(){this.frames=[];this.clip=[];this.playing=false}
 record(m){
  if(!m.ball||this.playing)return
  const time=m.time
  const frame={time,ball:{...m.ball,frost:m.ball.frost?{...m.ball.frost}:null,turn:m.ball.turn?{...m.ball.turn}:null,decoy:m.ball.decoy?{...m.ball.decoy}:null},holes:(m.holes||[]).map(h=>({...h})),p:m.p.map(p=>({...p,aim:[...p.aim]}))}
  if(this.frames.at(-1)?.time===time)this.frames.pop()
  this.frames.push(frame)
  while(this.frames.length>2&&time-this.frames[1].time>2.5)this.frames.shift()
 }
 finish(m){this.record(m);this.clip=this.frames;this.frames=[]}
 start(){if(this.clip.length<2)return false;this.playing=true;this.cursor=this.clip[0].time;this.index=0;return true}
 sample(dt){
  const a=this.clip
  this.cursor+=dt*(a.at(-1).time-this.cursor<.48?.55:1)
  while(this.index<a.length-1&&a[this.index+1].time<=this.cursor)this.index++
  return a[this.index]
 }
 get done(){return this.cursor>this.clip.at(-1).time+.14}
}
