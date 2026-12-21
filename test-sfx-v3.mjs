import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SFX_SHEET, primeSfx, playHitSfx, setSfxOverride} from './dist/sfx.mjs'
const variants={hit_drive:'drive',hit_heavy:'smash',hit_perfect_smash:'perfect_smash'}
for(const [key,kind] of Object.entries(variants)){
 assert.equal(SFX_SHEET[key].mode,'random')
 assert.equal(SFX_SHEET[key].files.length,3)
 for(let i=0;i<3;i++){
  const f=SFX_SHEET[key].files[i]
  assert.equal(f,'audio/hit-v3/sfx_'+kind+'_0'+(i+1)+'.wav')
  const wav=readFileSync(new URL('./dist/'+f,import.meta.url))
  assert.equal(wav.toString('ascii',0,4),'RIFF')
  assert.equal(wav.toString('ascii',8,12),'WAVE')
 }
}
globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>url})
let heard
const ctx={decodeAudioData:async x=>x,createBufferSource:()=>({playbackRate:{},connect(){},start(){heard=this.buffer}}),createGain:()=>({gain:{},connect(){}}),destination:{}}
primeSfx(ctx)
await new Promise(resolve=>setTimeout(resolve,0))
for(const [data,key] of [[{type:'drive'},'hit_drive'],[{type:'smash',q:'good'},'hit_heavy'],[{type:'smash',q:'perfect'},'hit_perfect_smash'],[{type:'ultimate',q:'perfect'},'hit_perfect_smash'],[{type:'clear'},'hit_light'],[{type:'serve'},'hit_light'],[{type:'drop'},'drop'],[{type:'net'},'net']]){
 for(let i=0;i<SFX_SHEET[key].files.length;i++){
  setSfxOverride(key,{mode:'fixed',active:i})
  assert.equal(playHitSfx(ctx,data,1),true)
  assert.equal(heard,SFX_SHEET[key].files[i])
 }
}
console.log('PASS V3 SFX variants, routing and unchanged clear/serve/drop/net')
