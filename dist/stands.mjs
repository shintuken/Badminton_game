// Cheer shares the predecoded SFX bank and a separate Web Audio bus.
import {playSfx} from './sfx.mjs'
let current=null,stamp=-Infinity
export function silence(){
 const source=current;current=null;stamp=-Infinity
 if(source)try{source.stop()}catch{}
}
export function react(level,settings,preview=false,ctx){
 if(!ctx||!settings.crowd||!settings.volume||!settings.stands)return false
 const now=performance.now()
 if(!preview&&now-stamp<550)return false
 const previous=current
 const played=playSfx(ctx,'cheer',1,{channel:'stands',gainScale:1.05,onSource:source=>{current=source}})
 if(played){stamp=now;if(previous&&previous!==current)try{previous.stop()}catch{}}
 return played
}
