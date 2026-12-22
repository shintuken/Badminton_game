import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2]||'.')
const files=['dist/game.mjs',...(existsSync(root+'/dist/pc/game.mjs')?['dist/pc/game.mjs']:[])]
let count=0
for(const file of files){
 const s=readFileSync(root+'/'+file,'utf8')
 const els=new Map(),events=new Map()
 const $=id=>{if(!els.has(id))els.set(id,{setAttribute(k,v){this[k]=v},value:'',getAnimations:()=>[],classList:{}});return els.get(id)}
 const prefs={music:.32,volume:.45,stands:.9,quality:'high',effects:true,bindings:[[1],[2]],crowd:true}
 let plays=0,saves=0,syncs=0,stopped=0
 const volume=v=>Math.max(0,Math.min(1,Number(v)))
 const inputs=s.slice(s.indexOf('let musicStarted=false'),s.indexOf('function keyLabel('))
 const handlers=s.slice(s.indexOf("$('stands').oninput="),s.indexOf('const aiFields=')).split(";document.querySelectorAll('.rebind')")[0]+';'
 const run=new Function('$','settings','audioLevel','playMusic','savePrefs','addEventListener','syncAudioLevels','silence','stopVoice','window','applyQuality',
 inputs+handlers+';return {button:$(\'music\'),bgm:$(\'bgm\'),volume:$(\'volume\'),stands:$(\'stands\')}')
 const controls=run($,prefs,volume,()=>plays++,()=>saves++,(name,fn)=>events.set(name,fn),()=>syncs++,()=>stopped++,()=>stopped++,{speechSynthesis:{cancel(){stopped++}}},()=>{})
 const {button,bgm}=controls
 const input=(el,value)=>el.oninput({target:{value:String(value)}})
 button.onclick();assert.equal(prefs.music,.32);assert.equal(button['aria-pressed'],'true');count++
 input(bgm,.17);assert.equal(prefs.music,.17);assert.equal(prefs.lastMusic,.17);assert.equal(bgm.value,'0.17');count++
 button.onclick();assert.equal(prefs.music,0);assert.equal(button['aria-pressed'],'false');assert.equal(bgm.value,'0');count++
 button.onclick();assert.equal(prefs.music,.17);count++
 input(bgm,0);assert.equal(prefs.lastMusic,.17);button.onclick();assert.equal(prefs.music,.17);count++
 input(controls.volume,.27);assert.equal(prefs.volume,.27);assert(syncs>0);count++
 input(controls.volume,0);assert.equal(prefs.volume,0);assert(stopped>=3);count++
 input(controls.stands,.22);assert.equal(prefs.stands,.22);assert(saves>=8&&plays>=6);count++
 const banner=s.slice(s.indexOf('function banner('),s.indexOf('function roundIntro('))
 const el=$('roundBanner');let frames,options,paused=false
 el.animate=(f,o)=>{frames=f;options=o;return {pause(){paused=true}}}
 const callBanner=new Function('$','playSfx','audio','effectsLevel','sound',banner+';return banner')
 const fn=callBanner($,()=>true,null,()=>1,()=>{})
 for(const [text,time] of [['ROUND 1',1500],['START!',800]]){
  fn(text,time);assert.equal(options.duration,time);assert(paused)
  assert(frames.every(f=>!('scale' in f)&&!('transform' in f)))
  assert.equal(el.textContent,text);count++
 }
 const resizeCode=s.slice(s.indexOf('let canvasWidth=0'),s.indexOf("addEventListener('resize',resize)"))
 let sizes=[],projections=0;const world={clientWidth:1106,clientHeight:440}
 const getResize=new Function('$','innerWidth','innerHeight','renderer','camera',resizeCode+';return resize')
 const resize=getResize(()=>world,1106,440,{setSize:(...args)=>sizes.push(args)},{updateProjectionMatrix(){projections++}})
 resize();for(let i=0;i<20;i++)resize({type:'resize'});assert.deepEqual(sizes,[[1106,440,false]]);assert.equal(projections,1);count++
 world.clientWidth=1000;resize();assert.deepEqual(sizes.at(-1),[1000,440,false]);count++
 resize(true);assert.equal(sizes.length,3);count++
 console.log('PASS settings, banner and resize on '+file)
}
if(existsSync(root+'/dist/mobile-controls.mjs')){
 const {mountMatchZoomGuard}=await import(pathToFileURL(root+'/dist/mobile-controls.mjs'))
 let writes=0;const events=new Map(),classes=new Set()
 const doc={querySelector:()=>({getAttribute:()=>'',setAttribute(){writes++}}),documentElement:{classList:{toggle(c,on){on?classes.add(c):classes.delete(c)}}},addEventListener:(name,fn)=>events.set(name,fn)}
 const lock=mountMatchZoomGuard(doc,true)
 lock(true);lock(true);assert(classes.has('sl-mobile-match'));assert.equal(writes,0);count++
 let prevented=0
 const event=(surface)=>({target:{closest:()=>surface?{}:null},cancelable:true,touches:[{},{}],preventDefault(){prevented++}})
 events.get('touchmove')(event(true));assert.equal(prevented,1);count++
 events.get('touchmove')(event(false));events.get('gesturestart')(event(false));assert.equal(prevented,1);count++
 events.get('gesturestart')(event(true));assert.equal(prevented,2);count++
 const css=readFileSync(root+'/dist/mobile.css','utf8')
 assert(!css.includes('.sl-mobile #app:has(#hud:not([hidden])){touch-action:none}'));assert(css.includes('#modal input[type=range]{touch-action:pan-y'));count++
 lock(false);assert(!classes.has('sl-mobile-match'));assert.equal(writes,0);count++
}
console.log('PASS '+count+' settings/layout/gesture regression cases')
