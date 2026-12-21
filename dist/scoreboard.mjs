// Scoreboard takes authoritative match state; no animation or transient text is the source of score.
export function scoreboardState(match,mode,guest=false){
 const order=guest&&mode==='online'?[1,0]:[0,1]
 const tag=i=>i===1&&(mode==='ai'||mode==='training')?'BOT':'P'+(i+1)
 const challenge=!!match.challenge, guided=!!match.lesson
 const players=order.map(i=>({id:i,tag:guided&&i===1?'HLV':tag(i),name:match.p[i].h.name,score:mode==='training'&&!challenge?(guided?0:match.p[i].stats?.points||0):match.p[i].score}))
 const history=mode==='training'?[]:(match.history||[]).slice(0,3).map((scores,n)=>{
  const winner=scores[0]>scores[1]?0:1
  return {set:n+1,tag:tag(winner),slot:order.indexOf(winner),name:match.p[winner].h.name,score:scores[winner]+'–'+scores[1-winner]}
 })
 return {players,history,set:Math.min(3,Math.max(1,match.set||1)),training:mode==='training',challenge,guided}
}
export class Scoreboard{
 constructor(root){this.root=root;this.previous=null}
 reset(){this.previous=null;for(const el of this.root.querySelectorAll('.score-point'))el.getAnimations?.().forEach(a=>a.cancel())}
 render(state,motion=true){
  const {players,history,set,training,challenge,guided}=state
  const key=JSON.stringify(state)
  if(key===this.key&&this.previous)return
  this.key=key
  const prev=this.previous
  this.root.querySelector('#setLabel').textContent=challenge?'THẮNG 3 ĐIỂM':guided?'HƯỚNG DẪN':training?'LUYỆN TẬP':'VÁN '+set+' / 3'
  this.root.classList.toggle('practice',training)
  for(let slot=0;slot<2;slot++){
   const player=players[slot],num=this.root.querySelector('#score'+slot),label=this.root.querySelector('#scoreName'+slot)
   label.textContent=player.tag+' · '+player.name
   const value=player.score
   if(num.textContent!==String(value)){
    num.getAnimations?.().forEach(a=>a.cancel())
    num.textContent=value
    if(motion&&prev&&!guided&&prev.training===training&&prev.challenge===challenge&&prev.guided===guided&&prev.set===set&&prev.players[slot].id===player.id&&player.score>prev.players[slot].score)
     num.animate?.([{transform:'scale(1)'},{transform:'scale(1.14)',color:'#ffe48a'},{transform:'scale(1)'}],{duration:300,easing:'cubic-bezier(.2,.8,.3,1)'})
   }
  }
  const h=this.root.querySelector('#setHistory')
  const historyKey=JSON.stringify([history,players.map(p=>p.tag)])
  if(h.dataset.key!==historyKey){
   h.dataset.key=historyKey
   h.replaceChildren(...[0,1].map(slot=>{
    const group=h.ownerDocument.createElement('div')
    group.className='set-pips side-'+slot
    group.setAttribute('aria-label',players[slot].tag+' thắng '+history.filter(item=>item.slot===slot).length+' ván')
    const dots=Array.from({length:3},(_,j)=>{
     const item=history.find(v=>v.set===j+1),won=item?.slot===slot
     const dot=h.ownerDocument.createElement('span')
     dot.className='set-pip'+(won?' won':'')
     dot.title='Ván '+(j+1)+': '+(won?'Thắng':item?'Thua':'Chưa đấu')
     dot.setAttribute('aria-label',dot.title)
     if(motion&&won&&!prev?.history.some(v=>v.set===item.set&&v.slot===slot))dot.animate?.([{transform:'scale(.7)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:260})
     return dot
    })
    group.replaceChildren(...dots)
    return group
   }))
  }
  h.hidden=training
  this.previous=state
 }
}
