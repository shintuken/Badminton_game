import {FLOW_BALANCE} from './skill-balance.mjs'

export const ROUND_TIME=FLOW_BALANCE.roundBannerTime
export const START_TIME=FLOW_BALANCE.startBannerTime
export const INTRO=ROUND_TIME+START_TIME
export const FINISH=FLOW_BALANCE.celebrationDuration
export function reactionClip(names,won,variant=0){
 const patterns=won
  ?[/victory/i,/cheer/i,/sing[_ -]?03/i,/dance[_ -]?05/i,/dance/i,/clap/i]
  :[/defeat/i,/cry/i,/complain/i,/depressed/i]
 const pool=[]
 for(const pattern of patterns){
  for(const name of names)if(pattern.test(name)&&!pool.includes(name))pool.push(name)
 }
 if(!pool.length)return undefined
 return variant>0?pool[variant%pool.length]:pool[0]
}

// Only presentation time advances during intros and set and match celebrations.
export class MatchFlow {
 constructor(){this.stage='live';this.time=0;this.reactionSeed=0}
 intro(match){
  this.stage='round';this.time=0;match.presentationHold=true
 }
 scored(type,i,replays){
  if(type!=='set'&&type!=='over')return
  this.winner=i
  this.final=type==='over'
  this.stage=replays?'replay':'pending'
  this.time=0
 }
 endReplay(){
  if(this.stage==='replay')this.stage='pending'
 }
 celebrate(){
  this.stage='celebration';this.time=0;this.reactionSeed++
 }
 tick(match,dt){
  if(match.paused)return
  this.time+=dt
  if(this.stage==='round'&&this.time>=FLOW_BALANCE.roundBannerTime)this.stage='start'
  if(this.stage==='start'&&this.time>=FLOW_BALANCE.roundBannerTime+FLOW_BALANCE.startBannerTime){
   this.stage='live';match.presentationHold=false
  }
  if(this.time>=FLOW_BALANCE.celebrationDuration)this.skipCelebration(match)
 }
 skipCelebration(match){
  if(match.paused||this.stage!=='celebration')return false
  if(this.final){this.time=FLOW_BALANCE.celebrationDuration;this.stage='result'}
  else {
   // Let the engine own score, court, cooldown and serve resets.
   match.update(match.wait)
   this.intro(match)
  }
  return true
 }
}
