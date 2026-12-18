// Scoreboard takes authoritative match state; no animation or transient text is the source of score.
export function scoreboardState(match,mode,guest=false){
 const order=guest&&mode==='online'?[1,0]:[0,1]
 const tag=i=>i===1&&(mode==='ai'||mode==='training')?'BOT':'P'+(i+1)
 const players=order.map(i=>({id:i,tag:tag(i),name:match.p[i].h.name,score:match.p[i].score}))
 const history=mode==='training'?[]:(match.history||[]).slice(0,3).map((scores,n)=>{
  const winner=scores[0]>scores[1]?0:1
  return {set:n+1,tag:tag(winner),slot:order.indexOf(winner),name:match.p[winner].h.name,score:scores[winner]+'–'+scores[1-winner]}
 })
 return {players,history,set:Math.min(3,Math.max(1,match.set||1)),training:mode==='training',rally:match.rally||0}
}
export class Scoreboard{
 constructor(root){this.root=root;this.previous=null}
 reset(){this.previous=null;for(const el of this.root.querySelectorAll('.score-point'))el.getAnimations?.().forEach(a=>a.cancel())}
 render(state,motion=true){
  const {players,history,set,training,rally}=state
  const key=JSON.stringify(state)
  if(key===this.key&&this.previous)return
  this.key=key
  const prev=this.previous
  this.root.querySelector('#setLabel').textContent=training?'LUYỆN TẬP':'VÁN '+set+' / 3'
  this.root.classList.toggle('practice',training)
  for(let slot=0;slot<2;slot++){
   const player=players[slot],num=this.root.querySelector('#score'+slot),label=this.root.querySelector('#scoreName'+slot)
   label.textContent=player.tag+' · '+player.name
   const value=training?(slot===0?rally:'—'):player.score
   if(num.textContent!==String(value)){
    num.getAnimations?.().forEach(a=>a.cancel())
    num.textContent=value
    if(motion&&prev&&!training&&!prev.training&&prev.set===set&&prev.players[slot].id===player.id&&player.score>prev.players[slot].score)
     num.animate?.([{transform:'scale(1)'},{transform:'scale(1.14)',color:'#ffe48a'},{transform:'scale(1)'}],{duration:300,easing:'cubic-bezier(.2,.8,.3,1)'})
   }
  }
  const h=this.root.querySelector('#setHistory')
  const historyKey=JSON.stringify(history)
  if(h.dataset.key!==historyKey){
   h.dataset.key=historyKey
   h.replaceChildren(...history.map(item=>{
    const span=h.ownerDocument.createElement('span')
    span.className='set-winner side-'+item.slot
    span.textContent='V'+item.set+' · '+item.tag
    span.title='Ván '+item.set+': '+item.tag+' · '+item.name+' thắng '+item.score
    span.setAttribute('aria-label',span.title)
    return span
   }))
  }
  h.hidden=history.length===0
  this.previous=state
 }
}
