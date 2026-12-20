import {attackCharge,chargeGlow} from './charge-feel.mjs'
import * as T from './three.module.min.js'
import {animatePose,viewSide,SHEET_POSES} from './presentation.mjs'
const frames=Array.from({length:5},()=>({}))
const jobs=[],heroJobs=Array.from({length:5},()=>[])
const root='art/anime/'
const EXTRA_POSES=new Set(['dash','serve','ultimate'])
export const CHIBI_2D_HEROES=new Set([4])
for(let id=0;id<5;id++)for(const side of ['front','back'])for(const pose of SHEET_POSES){
 if(EXTRA_POSES.has(pose)&&!CHIBI_2D_HEROES.has(id))continue
 const key=side+'-'+pose, image=new Image()
 const entry=frames[id][key]={image,ready:false,texture:null}
 const job=new Promise(resolve=>{
  image.onload=()=>{
   const texture=new T.Texture(image)
   texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true
   texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
   entry.texture=texture;entry.ready=true;resolve(true)
  }
  image.onerror=()=>resolve(false)
  image.src=root+id+'-'+key+'.webp'
 })
 jobs.push(job);heroJobs[id].push(job)
}
export const animeReady=Promise.all(jobs)
export const selectedAnimeReady=ids=>Promise.all(ids.flatMap(id=>heroJobs[id]))
export function makeAnimeLayer(){
 const sprite=new T.Sprite(new T.SpriteMaterial({color:0xffffff,transparent:true,depthWrite:false,alphaTest:.035,toneMapped:false,fog:false}))
 sprite.center.set(.5,.082);sprite.position.y=.105;sprite.scale.set(3.22,3.22,1)
 sprite.visible=false
 const halo=new T.Sprite(new T.SpriteMaterial({color:0xffffff,transparent:true,depthWrite:false,alphaTest:.008,toneMapped:false,fog:false}))
 halo.center.copy(sprite.center);halo.visible=false
 const shadow=new T.Mesh(new T.CircleGeometry(.58,32),new T.MeshBasicMaterial({color:0x0b1220,transparent:true,opacity:.30,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.109;shadow.scale.set(1.2,.79,1);shadow.visible=false
 const previous=new T.Sprite(sprite.material.clone())
 previous.center.copy(sprite.center);previous.visible=false
 return {sprite,shadow,halo,previous,track:{},blend:1}
}
export function applyAnime(layer,p,ball,phase,time,enabled,forceFront=false,dt=0,effects=true,soft=false){
 const side=viewSide(p.i,forceFront),state=animatePose(layer.track,p,ball,phase,time,dt)
 const asset=frames[p.id][side+'-'+state.key],ready=frames[p.id][side+'-ready']
 const fallback=frames[p.id][side+'-'+({run2:'run',low:'contact',recover:'ready',dash:'run',serve:'low',ultimate:'contact'}[state.key]||'ready')]
 const entry=asset?.ready?asset:fallback?.ready?fallback:ready
 const show=!!(enabled&&entry?.ready)
 const {sprite,shadow,halo}=layer;sprite.visible=shadow.visible=show;halo.visible=show&&(p.rage>=100||effects&&attackCharge(p,phase)!==null)
 const prev=layer.previous
 if(!show){prev.visible=false;return false}
 if(sprite.material.map!==entry.texture){
   const blend=dt>0&&sprite.material.map&&state.key!=='contact'&&!forceFront
   layer.blend=blend?0:1
   layer.duration=['low','recover'].includes(state.key)?.056:.078
   prev.material.map=sprite.material.map;prev.material.needsUpdate=true
   prev.position.copy(sprite.position);prev.scale.copy(sprite.scale);prev.material.rotation=sprite.material.rotation
 }
 layer.blend=dt?Math.min(1,layer.blend+dt/layer.duration):1
 const k=layer.blend**2*(3-2*layer.blend)
 prev.visible=layer.blend<1;prev.material.opacity=.24*(1-k);sprite.material.opacity=1
 shadow.material.opacity=.32-state.bounce*.75
 if(sprite.material.map!==entry.texture){sprite.material.map=entry.texture;sprite.material.needsUpdate=true}
 const size=(p.id===3?3.52:CHIBI_2D_HEROES.has(p.id)?2.95:3.22)*state.scale
 const squash=state.key==='dash'?1.06:state.key==='contact'||state.key==='ultimate'?0.94:1
 sprite.scale.set(size*squash,size/squash,1)
 sprite.position.y=.105+state.bounce
 sprite.material.rotation=state.lean
 if(halo.visible){
  if(!entry.halo){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=512
   const c=canvas.getContext('2d')
   c.filter='blur(8px)';c.drawImage(entry.image,0,0,512,512);c.filter='none'
   c.globalCompositeOperation='source-in';c.fillStyle='#'+p.h.color.toString(16).padStart(6,'0');c.fillRect(0,0,512,512)
   entry.halo=new T.CanvasTexture(canvas);entry.halo.colorSpace=T.SRGBColorSpace
  }
  if(halo.material.map!==entry.halo){halo.material.map=entry.halo;halo.material.needsUpdate=true}
  halo.position.copy(sprite.position);halo.position.z=p.i?-.015:.015
  halo.scale.set(size*1.04,size*1.04,1);halo.material.rotation=state.lean
  halo.material.color.setHex(attackCharge(p,phase)===1&&effects?0xffe9a7:0xffffff)
  halo.material.opacity=Math.max(p.rage>=100?.86+.12*Math.sin(time*6):0,effects?chargeGlow(p,phase,time,soft):0)
 }
 return true
}
