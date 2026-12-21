// Single Web Audio output bus per shared AudioContext. Keep other callers
// (e.g. the Lab) working with their own per-source volume if not configured.
const mixers=new WeakMap()
export const audioLevel=(value,fallback=0)=>Number.isFinite(Number(value))?Math.max(0,Math.min(1,Number(value))):fallback
export function configureAudioMixer(ctx,prefs,hidden=false){
 if(!ctx)return
 let mix=mixers.get(ctx)
 if(!mix){
  mix={effects:ctx.createGain(),stands:ctx.createGain()}
  for(const node of Object.values(mix))node.connect(ctx.destination)
  mixers.set(ctx,mix)
 }
 const volume=hidden?0:audioLevel(prefs.volume,.45)
 mix.effects.gain.value=volume
 mix.stands.gain.value=prefs.crowd?volume*audioLevel(prefs.stands,.9):0
 return mix
}
export function audioOutput(ctx,channel='effects'){
 return mixers.get(ctx)?.[channel]??ctx.destination
}
