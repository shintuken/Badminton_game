import {HUD_CONFIG,mountHudLayout,mobileChargeBounds,createMenuPause} from './mobile-hud-config.mjs?v=5.0.8'
import {mountMobileControls,mobileTutorialAction,mobileHelpMarkup} from './mobile-controls.mjs?v=5.1.3'
import {renderMobileCoach,mobileTutorialAdvance,mobileGraduationMarkup} from './mobile-tutorial.mjs?v=5.1.3'
import {shouldSendDirection} from './mobile-optimize.mjs'
import {analytics} from './analytics-client.mjs'
import {mountGdHub} from './gd-hub.mjs'
import {SMASH_STAMINA_BALANCE,useOnlineGdDefaults} from './gd-config.mjs'
import {modelResources,prefetchPlan} from './resource-loading.mjs'
import {TutorialMatch,GraduationMatch,LESSONS,TARGETS,tutorialKey,tutorialKeys} from './tutorial.mjs?v=4.11.2'
import {groundDive} from './dive-ground.mjs'
import {RescueMatch} from './rescue-engine.mjs'
import {DIVE_CASES,makeDiveReview,diveReviewInput,selectDiveClip,diveClipProgress,DIVE_DIRECTIONS,directionalDive} from './dive-review.mjs'
import {chargeFraction} from './charge-config.mjs'
import {chargeSheet,getChargeConfig} from './charge-sheet.mjs'
import {ATTACK_KEYS,ATTACK_ARC_DEGREES,attackCharge,idleChargeStance,chargeGlow} from './charge-feel.mjs'
import {emotionState,emotionClip,emotionPose} from './emotion-feel.mjs'
import {EmotionVFX} from './emotion-vfx.mjs'
import {mjpegAVI} from './review-video.mjs'
import {defenseProfile,aimDefenseRacket} from './defense-feel.mjs'
import {motionState,updateMotion,gaitProgress,centerLocomotionClip,applyPlant} from './movement-feel.mjs'
import {makeShuttle,orientShuttle,contactStyle,trueShuttlePlain,shuttleVisualScale,keepShuttleAboveCourt} from './shuttle-feel.mjs'
import {Scoreboard,scoreboardState} from './scoreboard.mjs?v=4.11.2'
import {DashFeel} from './dash-feel.mjs'
import {SmashFeel,racketPoints} from './smash-feel.mjs'
import {OnlineClient} from './net.mjs'
import {MatchFlow} from './flow.mjs'
import {SKILL_BALANCE as S,FLOW_BALANCE,DASH_BALANCE,VFX_BALANCE,CONTACT_FEEL,MOVEMENT_FEEL as MF} from './skill-balance.mjs'
import {shotFeel,strokeImpact,smashProfile,smashMotion} from './shot-feel.mjs'
import {basicAthlete,drawBasic} from './basic-athlete.mjs'
import {loadGLB,loadGLBClips,attachRacket,trimClip,cloneCompanionClip,loadRigCompanion,retargetDiveClip} from './glb.mjs?v=4.11.3'
import {react,silence} from './stands.mjs'
import {SFX_SHEET,primeSfx,playSfx,playHitSfx,playScoreSfx,getSfxConfig,setSfxOverride,resetSfxOverrides,swapSfxFile,clearCustomSfx,exportSfxOverrides} from './sfx.mjs'
import {VOICE_HEROES,VOICE_LABELS,primeVoices,playVoice,stopVoice,resetVoiceCooldowns,getVoiceRules,setVoiceRule,getVoiceEntry,setVoiceEntry,resetVoiceOverrides,swapVoiceFile,clearCustomVoice,exportVoiceOverrides} from './voice.mjs'
import {TARGET,CHARGE_MAX,COURT_WIDTHS,AI_PROFILES,AI_LIMITS,aiProfile,flightPosition,ULT_BALANCE} from './engine.mjs'
import {CUT_DURATION,cutPresentation,poseState,viewSide,cinemaStateValid} from './presentation.mjs';
import {Replay} from './replay.mjs';
import {soundtrack} from './music.mjs';
import {audioLevel,configureAudioMixer,audioOutput} from './audio-mixer.mjs';
import {buildArena3D, courtHalfExtent, PORO_SEATS} from './arena3d.mjs?v=5.1.0';
import * as T from './three.module.min.js';
import {SoftwareRenderer} from './software.mjs';
import {Match,heroes,clamp} from './engine.mjs';
const product=document.documentElement.dataset.release==='product';
const $=id=>document.getElementById(id),hex=n=>'#'+n.toString(16).padStart(6,'0'),V=(x,y,z)=>new T.Vector3(x,y,z);
const mobileDevice=document.documentElement.dataset.platform==='mobile'||new URLSearchParams(location.search).get('mobile')==='1'||matchMedia('(pointer:coarse)').matches;
let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});}catch(e){renderer=new SoftwareRenderer();$('world').setAttribute('title','Chế độ tương thích đồ họa 3D • WebGL không khả dụng')}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;$('world').append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x18263d);scene.fog=new T.FogExp2(0x1f2b43,.022);
const camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.1,140);const defaultCam=V(.7,13.5,19.3),camBase=defaultCam.clone(),camTarget=V();camera.position.copy(defaultCam);camera.lookAt(0,.1,-.6);
const light=new T.HemisphereLight(0xb8d4ff,0x48506e,2.2);scene.add(light);const sun=new T.DirectionalLight(0xffdfb4,3.4);sun.position.set(-8,15,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-14,right:14,top:16,bottom:-16,near:.1,far:42});sun.shadow.normalBias=.035;scene.add(sun);const rim=new T.DirectionalLight(0x6a9dff,1.8);rim.position.set(6,7,-10);scene.add(rim);
const materials=new Map();function mat(color,metalness=.1,roughness=.6,emissive=0){let k=[color,metalness,roughness,emissive].join();if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?.6:0}));return materials.get(k)}
const boxgeo=new T.BoxGeometry(1,1,1),spheregeo=new T.SphereGeometry(1,16,12),ico=new T.IcosahedronGeometry(1,1),cone=new T.ConeGeometry(1,1,8),cyl=new T.CylinderGeometry(1,1,1,10);
function mesh(parent,geo,material,x,y,z,sx=1,sy=1,sz=1){let m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(p,x,y,z,sx,sy,sz,m){return mesh(p,boxgeo,m,x,y,z,sx,sy,sz)}
function beam(p,a,b,r,m){const o=mesh(p,cyl,m,...a.clone().add(b).multiplyScalar(.5).toArray(),r,a.distanceTo(b),r);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o}
function ring(p,x,y,z,r,col,opacity=1){let o=new T.Mesh(new T.TorusGeometry(r,.023,6,48),new T.MeshBasicMaterial({color:col,transparent:true,opacity}));o.position.set(x,y,z);o.rotation.x=-Math.PI/2;p.add(o);return o}
const stone=mat(0x33394c,.25),gold=mat(0xd5a45d,.7,.4),navy=mat(0x202d42,.18),court=mat(0x236d70,.05,.86),chalk=mat(0xf5efda,.04,.8);
const foundation=box(scene,0,-.62,0,36,.6,39,stone)
box(scene,0,-.24,0,9.1,.46,16.7,navy);box(scene,0,-.025,0,7.45,.11,14.65,gold);box(scene,0,.044,0,7.22,.06,14.4,court);
for(let j=-6;j<6;j++)box(scene,0,.079,j+.5,6,.006,.98,mat(j%2?0x287477:0x256c70));
const line=(x,z,w,l)=>box(scene,x,.093,z,w,.012,l,chalk);
for(const x of [-3,3,-2.72,2.72])line(x,0,.045,13.4);
for(const z of [-6.7,6.7,-5.85,5.85,-1.98,1.98,0])line(0,z,6.04,.045);
for(const z of [-4.36,4.36])line(0,z,.042,4.75);
for(const z of [-4.2,4.2]){ring(scene,0,.102,z,.9,0xb9ddd8,.18);ring(scene,0,.102,z,.62,0xb9ddd8,.12)}
const audience=[]
// Net
const netMat=new T.MeshBasicMaterial({color:0xc4d6dc,transparent:true,opacity:.44});let net=new T.Group();scene.add(net);
for(let i=0;i<=32;i++){let x=-3.25+i*6.5/32;beam(net,V(x,.19,0),V(x,1.55,0),.009,netMat)}
for(let i=0;i<=9;i++){let y=.19+i*1.36/9;beam(net,V(-3.25,y,0),V(3.25,y,0),.009,netMat)}
beam(net,V(-3.3,1.55,0),V(3.3,1.55,0),.036,chalk);
for(let x of [-3.32,3.32]){box(net,x,.055,0,.38,.13,.38,gold);beam(net,V(x,.1,0),V(x,1.73,0),.075,navy);mesh(net,ico,gold,x,1.78,0,.13,.17,.13)}
const playLayer=new T.Group();scene.add(playLayer)
const sigil=new T.Group();playLayer.add(sigil);sigil.visible=false
for(let j=0;j<18;j++){
 const shard=mesh(sigil,j%2?cone:ico,new T.MeshBasicMaterial({color:0xffffff}),0,0,0,.046,.19,.046)
 shard.castShadow=false
}
const arena=new T.Group()
for(const obj of [...scene.children])if((obj.isMesh&&obj!==foundation)||obj===net)arena.add(obj)
arena.scale.set(1.45,1,1.1);playLayer.add(arena)
const poroPairs=[[7,7],[13,13],[2,5],[1,2]]
const audienceGroup=new T.Group()
audienceGroup.name='Poro audience'
scene.add(audienceGroup)
function layoutAudience(courtHalfX){
 const width=courtHalfX/courtHalfExtent(1)
 for(const {root,side,block,row,col} of audience){
  const {x,y,z}=stadium.getSeatPosition(side,block,row,col,width)
  root.position.set(x,y,z)
 }
}
async function populateStand([skin,partner],variant){
 const url='models/poro/poro'+skin+'_idle.glb'
 const [jumpClip]=await loadGLBClips('models/poro/poro'+partner+'_jump.glb')
 for(let index=variant;index<PORO_SEATS.length;index+=poroPairs.length){
  const seat=PORO_SEATS[index]
  const {root,clips}=await loadGLB(url,{height:skin===1?.64:.54,shareMaterials:true})
  // Two file pairs have reversed labels. Embedded clip names identify the motion.
  const motions=[clips[0],jumpClip]
  const mixer=new T.AnimationMixer(root)
  const idle=mixer.clipAction(motions.find(c=>/idle/i.test(c.name)))
  const jump=mixer.clipAction(motions.find(c=>/jump/i.test(c.name)))
  idle.time=Math.random()*idle.getClip().duration
  idle.play()
  const baseYaw=-seat.side*Math.PI/2+Math.sin(index*2.4)*.12
  root.rotation.y=baseYaw
  root.scale.setScalar(1)
  audienceGroup.add(root)
  audience.push({root,mixer,idle,jump,left:0,baseYaw,...seat})
  layoutAudience(courtHalfExtent(settings.courtWidth))
 }
}
let audienceReady
function ensureAudience(){return audienceReady??=(async()=>{for(let i=0;i<poroPairs.length;i++)await populateStand(poroPairs[i],i).catch(err=>console.warn('Poro',poroPairs[i],err));layoutAudience(courtHalfExtent(settings.courtWidth))})()}
function celebrate(crowdShare){
 for(const fan of audience){
  if(Math.random()>=crowdShare)continue
  fan.left=1.8+Math.random()
  fan.jump.reset().play().crossFadeFrom(fan.idle,.14,false)
 }
}
function animateAudience(dt){
 const trackBall=shuttle.visible&&match&&(match.phase==='rally'||match.phase==='serve'||tape.playing)
 const focusWinner=!trackBall&&match&&flow.winner!=null&&(flow.stage==='celebration'||flow.stage==='result')?match.p[flow.winner]:null
 const hasTarget=trackBall||!!focusWinner
 const tx=trackBall?shuttle.position.x:focusWinner?focusWinner.x:0
 const tz=trackBall?shuttle.position.z:focusWinner?focusWinner.z:0
 const turnRate=dt?1-Math.exp(-dt*7):1
 for(const fan of audience){
  if(fan.left>0&&(fan.left-=dt)<=0)fan.idle.play().crossFadeFrom(fan.jump,.24,false)
  let targetYaw=fan.baseYaw
  if(hasTarget){
   const desired=Math.atan2(tx-fan.root.position.x,tz-fan.root.position.z)
   const offset=((desired-fan.baseYaw+Math.PI*3)%(Math.PI*2))-Math.PI
   targetYaw=fan.baseYaw+Math.max(-.55,Math.min(.55,offset))
  }
  const diff=((targetYaw-fan.root.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI
  fan.root.rotation.y+=diff*turnRate
  fan.mixer.update(dt)
 }
}
const SHARED_COMPANIONS=[
 {url:'models/shared_anims.glb',names:['walk','wait','standing_relax','turn','jump','run','idle','pitch_baseball','cheer','sing_03','clap','dance_05','defeat_03','defeat_02','cry','complain_02']},
 {url:'models/dive_save_anims.glb',names:DIVE_DIRECTIONS,retarget:true},
]
const SMASH_RANGE=[1.38,2.10]
const GLB_HEROES={
 ...heroes.map(h=>({url:'models/'+h.name.toLowerCase()+'.glb',height:1.68,rimColor:h.color,yaw:0,optional:true,companion:SHARED_COMPANIONS,smashRange:SMASH_RANGE})),
 0:{url:'models/lyra.glb',height:1.66,rimColor:0x74d9ff,yaw:0,racketColor:0x74d9ff,reverseGrip:true,companion:SHARED_COMPANIONS,smashRange:SMASH_RANGE},
 1:{url:'models/kael.glb',height:1.68,rimColor:0xff7043,yaw:0,racketColor:0xff7846,companion:SHARED_COMPANIONS,smashRange:SMASH_RANGE},
 2:{url:'models/zephyr.glb',height:1.68,rimColor:0x66ffd8,yaw:0,racketColor:0x6df6c3,companion:SHARED_COMPANIONS,smashRange:SMASH_RANGE},
 3:{url:'models/titan.glb',height:1.76,rimColor:0xffc36b,yaw:0,racketColor:0xffc36b,companion:SHARED_COMPANIONS,smashRange:SMASH_RANGE},
 4:{url:'models/volt.glb?v=rig2',height:1.68,rimColor:0xd088ff,yaw:0,racketColor:0xd088ff,companion:SHARED_COMPANIONS,smashRange:SMASH_RANGE}}
const modelPool=[new Map(),new Map(),new Map()]
function heroModel(id,slot=0,load=true){
 const cached=modelPool[slot].get(id)
 if(load&&cached){
  cached.userData.rig.track={speed:0,step:0,wind:0};cached.userData.emotion.root.visible=false
  return cached
 }
 const g=new T.Group(),rig=basicAthlete(),art={shadow:new T.Mesh(new T.CircleGeometry(.42,32),new T.MeshBasicMaterial({color:0x071523,opacity:.26,transparent:true,depthWrite:false}))}
 art.shadow.rotation.x=-Math.PI/2;art.shadow.position.y=.12
 const glow=ring(g,0,.155,0,.61,heroes[id].color)
 g.add(rig.root,art.shadow)
 g.userData={rig,art,glow,id,glb:null,glbReady:null,emotion:new EmotionVFX(g,id)}
 if(load&&GLB_HEROES[id]&&typeof fetch==='function'&&typeof URL!=='undefined'&&URL.createObjectURL){
  const cfg=GLB_HEROES[id]
  g.userData.glbReady=loadGLB(cfg.url,cfg).then(async glb=>{
   if(cfg.racketColor)glb.racket=attachRacket(glb,{color:cfg.racketColor,rimColor:cfg.rimColor,reverseGrip:cfg.reverseGrip})
   if(cfg.companion){
    const list=Array.isArray(cfg.companion)?cfg.companion:[{url:cfg.companion,names:['run','wait']}]
    const restHip=glb.rest['mixamorig:Hips']?.p.y||.366
    for(const src of list){
     if(src.url===cfg.url)continue
     if(src.retarget){
      const bundle=await loadRigCompanion(src.url).catch(()=>null)
      if(bundle)for(const c of bundle.clips)if(src.names.includes(c.name)&&!glb.clips.some(x=>x.name===c.name))glb.clips.push(retargetDiveClip(c,bundle.rest,glb))
      continue
     }
     const comp=await loadGLBClips(src.url).catch(()=>[])
     const baseHip=src.url.includes('zephyr.glb')?.366:.33
     const hipScale=src.hipScale??(restHip/baseHip)
     for(const c of comp)if((!src.names||src.names.includes(c.name))&&!glb.clips.some(x=>x.name===c.name))glb.clips.push(cloneCompanionClip(c,hipScale))
    }
   }
   if(cfg.smashRange&&!glb.clips.some(c=>c.name==='smash')){
    const base=glb.clips.find(c=>c.name==='pitch_baseball')
    if(base)glb.clips.push(trimClip(base,'smash',cfg.smashRange[0],cfg.smashRange[1]))
   }
   if(glb.clips?.length){
    const neutral=glb.rest['mixamorig:Hips']?.p
    glb.clips=glb.clips.map(c=>centerLocomotionClip(c,neutral))
    glb.mixer=new T.AnimationMixer(glb.root)
    glb.actions=Object.fromEntries(glb.clips.map(c=>{
     const act=glb.mixer.clipAction(c).setEffectiveWeight(0)
     if(c.name==='smash'||DIVE_DIRECTIONS.includes(c.name)){act.setLoop(T.LoopOnce,1);act.clampWhenFinished=true}
     return [c.name,act]
    }))
    glb.samples=Object.values(glb.bones).map(b=>[b,b.quaternion.clone()])
   }
   glb.root.visible=false;g.add(glb.root);g.userData.glb=glb;return glb}).catch(err=>{if(!cfg.optional)console.warn('GLB load failed:',err);return null})
 }
 if(load)modelPool[slot].set(id,g);return g
}
const scoreboard=new Scoreboard($('scoreboard'))
const dashFeel=new DashFeel(playLayer)
const smashFeel=new SmashFeel(playLayer)
const models=[heroModel(0,0,false),heroModel(1,1,false)];models.forEach((m,i)=>{playLayer.add(m);m.position.set(0,0,i?-4:4);m.rotation.y=i?0:Math.PI});
const serviceZone=new T.Group()
playLayer.add(serviceZone)
for(const d of [-1,1]){
 const ink=new T.MeshBasicMaterial({color:0xffd064})
 box(serviceZone,0,.117,d*.75,3.2,.012,.035,ink)
 box(serviceZone,d*1.6,.117,0,.035,.012,1.5,ink)
}

const markers=[ring(playLayer,0,.12,4,.50,0x72caff),ring(playLayer,0,.12,-4,.50,0xffb27e)],aims=[ring(playLayer,0,.16,0,.2,0xffffff,.9),ring(playLayer,0,.16,0,.2,0xffffff,.9)],landing=ring(playLayer,0,.13,0,.38,0xffdc64),landing2=ring(playLayer,0,.13,0,.55,0xffdc64,.65);
const shadow=mesh(playLayer,spheregeo,new T.MeshBasicMaterial({color:0x101a28,transparent:true,opacity:.45}),0,.105,0,.15,.013,.15);
const shuttle=makeShuttle();playLayer.add(shuttle)
const axisX=V(1,0,0),axisY=V(0,1,0),direction=V(),effectPos=V()
const boneEuler=new T.Euler(),boneDelta=new T.Quaternion(),thighDelta=new T.Quaternion()
let trailCount=0
const trailMeshes=[],fx=[],particlePool=[]
const fxGeo=new T.IcosahedronGeometry(1,0);for(let i=0;i<24;i++){const m=new T.Mesh(spheregeo,new T.MeshBasicMaterial({color:0xffe4a5,transparent:true,opacity:.6}));m.visible=false;playLayer.add(m);trailMeshes.push(m)}
const ghost=shuttle.clone();playLayer.add(ghost);ghost.visible=false;
const decoyLanding=ring(playLayer,0,.13,0,.38,0xc08cff,S.volt.decoyLandingOpacity)
decoyLanding.visible=false
ghost.traverse(o=>{
 if(!o.isMesh)return
 o.material=o.material.clone()
 Object.assign(o.material,{transparent:true,opacity:S.volt.decoyOpacity,depthWrite:false});o.material.color?.setHex(0xb38ce9);if(o.material.emissive)o.material.emissive.setHex(0x000000);o.castShadow=false;o.receiveShadow=false
})
const frostRings=[0,1].map(()=>ring(playLayer,0,.16,0,.84,0x8beaff,.9))
const titanRings=[0,1].map(()=>ring(playLayer,0,.16,0,1.4,0xd9b56f,.85))
const beamAxis=V(0,1,0),beamEnd=V(),beamDelta=V()
const beamTrails=Array.from({length:2},()=>Array.from({length:24},()=>[.12,.046].map(radius=>{
 const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const segment=new T.Mesh(cyl,material);segment.visible=false;playLayer.add(segment)
 return {segment,radius}
})))
function hideTrails(){
 for(const m of trailMeshes)m.visible=false
 for(const trail of beamTrails)for(const pair of trail)for(const {segment} of pair)segment.visible=false
}
function renderBeam(trail,b,head,color,position,profile=null){
 let prev=position(head)
 for(const [i,pair] of trail.entries()){
  const t=Math.max(0,head-(i+1)*(profile?.span??VFX_BALANCE.smashTrailSpan)/(b.duration*trail.length))
  const next=position(t),fade=(1-i/trail.length)**.85
  beamEnd.set(prev.x,prev.y,prev.z)
  beamDelta.set(next.x-prev.x,next.y-prev.y,next.z-prev.z)
  const length=beamDelta.length()
  if(length<=.0001)break
  beamEnd.addScaledVector(beamDelta,.5)
  beamDelta.multiplyScalar(1/length)
  for(const [layer,{segment,radius}] of pair.entries()){
   segment.visible=true
   segment.position.copy(beamEnd)
   segment.quaternion.setFromUnitVectors(beamAxis,beamDelta)
   // The glow and brighter core overlap the neighboring segments at each joint.
   const r=radius*fade*(profile?.beam??1)
   segment.scale.set(r,length+.045,r)
   segment.material.color.setHex(layer?0xffedcf:color)
   segment.material.opacity=(layer?(profile?.core??.86):(profile?.glow??.36))*fade*(settings.softFlash?.65:1)
  }
  prev=next
 }
}
const decoyBolts=Array.from({length:6},()=>mesh(playLayer,cyl,new T.MeshBasicMaterial({color:0xc68aff,transparent:true,opacity:S.volt.decoyLightningOpacity,depthWrite:false}),0,0,0,.026,1,.026))
decoyBolts.forEach(m=>m.visible=false);frostRings.concat(titanRings).forEach(m=>m.visible=false)
function renderFlash(){for(let i=0;i<2;i++){const p=match?.p[i];for(const [r,show] of [[frostRings[i],p?.frost>0],[titanRings[i],p?.id===3&&p?.ult>0]]){r.visible=!!show&&settings.effects;if(r.visible){r.position.set(p.x,.17,p.z);r.material.opacity=.7+.2*Math.sin(match.time*12);}}}}
const craterMeshes=[]
function drawCraters(){
 const holes=match?.holes||[];
 for(let i=0;i<craterMeshes.length;i++)craterMeshes[i].visible=false;
 for(let i=0;i<holes.length;i++){
  let group=craterMeshes[i];const h=holes[i];
  if(!group){group=new T.Group();playLayer.add(group);craterMeshes.push(group);
   const dark=new T.MeshBasicMaterial({color:0x201724});mesh(group,spheregeo,dark,0,.13,0,1,.035,1);
   ring(group,0,.172,0,1,0xff743a,.95);ring(group,0,.175,0,.77,0xa1432c,.8);
   for(let j=0;j<7;j++){const a=j*Math.PI*2/7;beam(group,V(Math.cos(a)*.6,.176,Math.sin(a)*.6),V(Math.cos(a+.09)*1.22,.176,Math.sin(a+.09)*1.22),.025,mat(0xf28346,.2,.6,0x801400))}
  }
  group.visible=true;group.position.set(h.x,0,h.z);group.scale.set(h.radius,1,h.radius);
 }
}
function renderDecoy(b){
 const d=b?.decoy
 const visible=!!d?.active&&b.t<S.volt.decoyUntil&&!cut
 if(ghost.visible&&!visible)particles(ghost.position,0xc18aff,22)
 ghost.visible=decoyLanding.visible=visible
 decoyBolts.forEach(m=>m.visible=visible&&settings.effects)
 if(!visible)return
 const u=b.t+.18*b.t*(1-b.t)
 const x=d.tx-b.sx,z=d.tz-b.sz
 ghost.position.set(b.sx+x*u+d.curve*Math.sin(Math.PI*u),b.sy*(1-u)+4*d.arc*u*(1-u),b.sz+z*u)
 ghost.quaternion.setFromUnitVectors(axisY,direction.set(-x-d.curve*Math.PI*Math.cos(Math.PI*u),b.sy-4*d.arc*(1-2*u),-z).normalize())
 ghost.scale.setScalar(CONTACT_FEEL.shuttleScale*(S.volt.decoyScale+.025*Math.sin(b.t*56)));keepShuttleAboveCourt(ghost)
 decoyLanding.position.set(d.tx,.13,d.tz)
 let prev=ghost.position.clone()
 decoyBolts.forEach((m,j)=>{const v=Math.max(0,u-(j+1)*.024),q=V(b.sx+x*v+d.curve*Math.sin(Math.PI*v)+Math.sin(b.t*58+j*3)*.16,b.sy*(1-v)+4*d.arc*v*(1-v)+Math.cos(b.t*39+j*3)*.14,b.sz+z*v)
 m.position.lerpVectors(prev,q,.5);m.scale.y=q.distanceTo(prev);m.quaternion.setFromUnitVectors(axisY,q.clone().sub(prev).normalize());prev=q})
}
function particles(pos,color,n=18,force=2.4){
 if(!settings.effects)return
 for(let i=0;i<n;i++){
  const f=particlePool.pop()??{m:new T.Mesh(fxGeo,new T.MeshBasicMaterial({transparent:true})),v:V(),max:.8}
  const m=f.m
  m.material.color.set(color)
  m.material.opacity=1
  m.position.copy(pos)
  m.scale.setScalar(.035+Math.random()*.065)
  f.v.set((Math.random()-.5)*force,Math.random()*force,(Math.random()-.5)*force)
  f.life=.35+Math.random()*.5
  playLayer.add(m)
  fx.push(f)
 }
}
function floorContact(b){
 if(!settings.effects||!b)return
 const pos=V(b.tx,.13,b.tz),color=shotFeel(b.type).color
 const m=ring(playLayer,pos.x,pos.y,pos.z,b.type==='smash'?.25:.16,color,settings.softFlash?.45:.85)
 fx.push({m,life:CONTACT_FEEL.floorTime,max:CONTACT_FEEL.floorTime,ring:true,grow:1.5,opacity:settings.softFlash?.45:.85})
 particles(pos,color,b.type==='smash'?7:3,b.type==='smash'?1.2:.65)
}
function shock(pos,col,r=.4){if(!settings.effects)return;let m=ring(playLayer,pos.x,.15,pos.z,r,col,.9);fx.push({m,life:.65,max:.65,ring:true})}
const inviteCode=new URLSearchParams(location.search).get('room')
let shake=0,zoom=0,noticeUntil=0,notices='',mode=inviteCode?'online':'duo',ids=[0,1],selected=0,match=null,screen='lobby',keys=new Set(),holds={},portraits=[],audio,pausedFromModal=false;
const online=new OnlineClient(onOnline)
const isGuest=()=>mode==='online'&&online.role==='guest'
const localSlot=()=>isGuest()?1:0
const localControls=i=>i===localSlot()||mode==='duo'
const cameraLookZ=()=>isGuest()?.6:-.6
const STEP=1/60
let accumulator=0, snapshotTick=0, remoteDir=[0,0], remoteInputs=[], lastSentDir='', lastDirectionAt=0, peerConnected=false
let hostReady=false, guestReady=false, reconnectUntil=0, roomRequest=false
let latestState=null, snapshotAt=0, onlineStart=null, previousLocalCourt=null
let roomRevision=0, pendingBonus=0, finishLoading=null
const relayedEvents=new Set(['hit','ultimate','dash','dive','lunge','point','set','over','crater','frost','tempo','chargeMax','rageRefund','counter','serve','active','early','lowrage','autoReady'])
const defaultBindings=[['KeyW','KeyA','KeyS','KeyD',...ATTACK_KEYS],['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Digit8','Digit9','Digit0']]
let settings={softFlash:false,volume:.45,effects:true,quality:'high',bindings:defaultBindings.map(keys=>[...keys])};try{let stored=JSON.parse(localStorage.getItem('shuttlePrefs'));if(stored)settings={...settings,...stored}}catch{}
if(!settings.rig29){settings.characterArt='mesh';settings.rig29=true;savePrefs()};if(!settings.rig30){settings.characterArt='mesh';settings.rig30=true;savePrefs()};if(!settings.rig31){settings.characterArt='chibi';settings.rig31=true;savePrefs()};if(!settings.rig32){settings.characterArt='mesh';settings.rig32=true;savePrefs()};let reviewFront=false;settings.music=audioLevel(settings.music??.32,.32);settings.volume=audioLevel(settings.volume,.45)
settings.courtWidth=COURT_WIDTHS.includes(settings.courtWidth)?settings.courtWidth:1.45;
settings.aiTuning=settings.aiTuning&&typeof settings.aiTuning==='object'?settings.aiTuning:{};
let serverAiProfiles={};try{fetch('/api/ai-config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(d?.ok&&d.profiles)serverAiProfiles=d.profiles}).catch(()=>{})}catch{}

settings.bindings=settings.bindings.map(k=>k.length===11?[...k.slice(0,6),k[9]]:k)
if(!settings.layout22){
 const defaults=[['KeyF','KeyG','KeyE'],['KeyJ','KeyK','KeyI']]
 const used=settings.bindings.flat()
 if(defaults.every((arr,i)=>arr.every((v,j)=>settings.bindings[i][4+j]===v))&&!['KeyH','Digit8','Digit9','Digit0'].some(key=>used.includes(key))){
 settings.bindings[0].splice(4,3,'KeyH','KeyJ','KeyK')
 settings.bindings[1].splice(4,3,'Digit8','Digit9','Digit0')
 }
 settings.layout22=true;savePrefs()
}
if(!settings.layout33){const old=settings.bindings;const defaults=[['KeyF','KeyG','KeyE'],['KeyJ','KeyK','KeyI']];if(defaults.every((a,i)=>a.every((v,j)=>old[i][j+4]===v))){old[0].splice(4,3,'KeyH','KeyJ','KeyK');old[1].splice(4,3,'Digit8','Digit9','Digit0')}settings.layout33=true;savePrefs()}
if(!settings.layout35||settings.bindings[0].slice(4).join()==='KeyH,KeyJ,KeyK'){
 const [p1,p2]=settings.bindings
 const previous=p1.slice(4)
 const legacy=previous.join()==='KeyF,KeyG,KeyE'
 if(legacy&&p2.slice(4).join()==='KeyJ,KeyK,KeyI')p2.splice(4,3,...defaultBindings[1].slice(4))
 if(legacy||previous.join()==='KeyH,KeyJ,KeyK'){
  const next=defaultBindings[0].slice(4)
  const freed=previous.filter(key=>!next.includes(key))
  // Move custom bindings that already occupy an incoming default onto unused keys.
  const reserved=new Set([...p1.slice(0,4),...p2,...next])
  for(const [row,count] of [[p1,4],[p2,p2.length]])for(let i=0;i<count;i++){
   if(!next.includes(row[i]))continue
   const fallback=[...freed,'KeyH','KeyF','KeyG','KeyE',...defaultBindings[1]].find(key=>!reserved.has(key))
   row[i]=fallback;reserved.add(fallback)
  }
  p1.splice(4,3,...next)
 }
 settings.layout35=true;savePrefs()
}
function introKeys(){$('keyIntro').textContent=settings.bindings.map((k,i)=>'P'+(i+1)+'  '+k.slice(4).map(keyLabel).join(' / ')).join('　 ·　 ')+'　 Phông / Bỏ nhỏ · Đập · Ultimate · Giữ tích lực · Shift lướt'}
introKeys()
const labels=['Lên','Trái','Xuống','Phải','Phông / Bỏ nhỏ / Giao cầu','Tấn công','Tuyệt kỹ (100 nộ)']
const playMusic=soundtrack(()=>match,settings,getAudioContext)
let musicStarted=false
function musicLabel(){const on=!!(musicStarted&&settings.music>0);$('music').textContent=on?'♫ Tắt nhạc':'♫ Bật nhạc';$('music').setAttribute('aria-pressed',String(on));$('music').title=on?'Tắt nhạc':'Bật nhạc'}
function setMusicLevel(value){
 const next=audioLevel(value),previous=audioLevel(settings.music)
 if(next>0)settings.lastMusic=next;else if(previous>0)settings.lastMusic=previous
 settings.music=next;musicStarted=true;playMusic();musicLabel()
 const slider=$('bgm');if(slider)slider.value=String(next)
 savePrefs()
}
function firstMusic(e){if(e.target?.closest?.('#music'))return;musicStarted=true;musicLabel()}
for(const event of ['pointerdown','click','touchend','keydown'])addEventListener(event,firstMusic)
$('music').onclick=()=>setMusicLevel(musicStarted&&settings.music>0?0:settings.music||settings.lastMusic||.32)
function keyLabel(k){return (k||'').replace('Key','').replace('ArrowUp','↑').replace('ArrowDown','↓').replace('ArrowLeft','←').replace('ArrowRight','→').replace('Digit','')}
function sound(freq=500,d=.12,type='triangle',end=200,gainScale=1){if(!audio||!settings.volume)return;let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(end,audio.currentTime+d);g.gain.setValueAtTime(.17*gainScale,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g);g.connect(audioOutput(audio));o.start();o.stop(audio.currentTime+d)}
let noiseSample
function contactNoise(duration,frequency,amount){
 if(!audio||!settings.volume)return
 if(!noiseSample){noiseSample=audio.createBuffer(1,Math.ceil(audio.sampleRate*.25),audio.sampleRate);const d=noiseSample.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain(),now=audio.currentTime
 source.buffer=noiseSample;filter.type='bandpass';filter.frequency.value=frequency*(.95+Math.random()*.1);filter.Q.value=.7
 gain.gain.setValueAtTime(amount,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);source.connect(filter);filter.connect(gain);gain.connect(audioOutput(audio));source.start(now);source.stop(now+duration)
}
function exertion(id,charge,gainScale=1){
 // Stylized breath/effort cue, layered into the smash impact (not a recorded voice).
 if(!audio||!settings.volume)return
 const now=audio.currentTime,osc=audio.createOscillator(),f=audio.createBiquadFilter(),g=audio.createGain()
 osc.type='triangle';osc.frequency.setValueAtTime([285,158,220,120,310][id],now);osc.frequency.exponentialRampToValueAtTime([210,105,155,83,216][id],now+.13);f.type='bandpass';f.frequency.value=900;f.Q.value=.7;g.gain.setValueAtTime(.001,now);g.gain.linearRampToValueAtTime((.10+.06*charge)*gainScale,now+.017);g.gain.exponentialRampToValueAtTime(.001,now+.15);osc.connect(f);f.connect(g);g.connect(audioOutput(audio));osc.start();osc.stop(now+.16);contactNoise(.09,950,.11*gainScale)
}
function syncAudioLevels(hidden=document.hidden){configureAudioMixer(audio,settings,hidden)}
function getAudioContext(){
 const AudioCtor=window.AudioContext||window.webkitAudioContext
 if(!audio&&AudioCtor)audio=new AudioCtor()
 syncAudioLevels();return audio
}
function initAudio(){try{const ctx=getAudioContext();if(!ctx)return;if(ctx.state!=='running')ctx.resume().catch(()=>{});primeSfx(ctx)}catch{}}
function effectsLevel(){return settings.volume>0?1:0}
document.addEventListener('visibilitychange',()=>{syncAudioLevels();if(document.hidden){silence();stopVoice(false)}})
addEventListener('pagehide',()=>{syncAudioLevels(true);silence();stopVoice(false)})
addEventListener('pageshow',()=>syncAudioLevels())
function notice(t,d=1){notices=t;noticeUntil=performance.now()+d*1000}
const shotNames={clear:'PHÔNG CẦU',drop:'BỎ NHỎ',net:'GÀI LƯỚI',smash:'SMASH',drive:'TẠT CẦU',serve:'GIAO CẦU',ultimate:'ULTIMATE'};
let freeze=0,lesson=-1,lessonHits=0
const slashGeo=[
 new T.RingGeometry(.68,1.05,28,1,0,Math.PI*.72),
 new T.RingGeometry(.82,1.55,28,1,0,Math.PI*1.15),
 new T.RingGeometry(1,1.4,28,1,0,Math.PI*1.15)
]
function slashRibbon(p,col,strong,perfect){
 if(!settings.effects)return

 const dir=p.i?1:-1,y=strong?1.55:1.15
 for(let layer=0;layer<1;layer++){
  const g=slashGeo[strong?1+layer:0]
  const mat=new T.MeshBasicMaterial({color:layer?(perfect?0xfff6b8:0xffffff):col,transparent:true,opacity:strong?.46:.65,side:T.DoubleSide,depthWrite:false,depthTest:!strong,blending:T.AdditiveBlending})
  const m=new T.Mesh(g,mat);m.renderOrder=strong?30:0
  if(strong)m.scale.setScalar(.83)
  m.position.set(p.x,y,p.z+dir*.28)
  if(strong){m.quaternion.copy(camera.quaternion);m.rotateZ(dir*.8)}else m.rotation.set(-.95*dir,dir>0?0:Math.PI,-.6)
  playLayer.add(m)
  fx.push({m,life:strong?.19:.17,max:strong?.19:.17,opacity:strong?.46:.65,slash:true,spin:(strong?7:6.2)*dir})
 }
}
function strike(p,data){
 const perfect=data.q==='perfect',feel=shotFeel(data.type,data.charge,perfect)
 const impact=strokeImpact(data.type,data.charge,perfect,data.ultimate,data.counter)
 const {strong}=impact
 freeze=Math.max(freeze,impact.freeze)
 const profile=smashProfile(data.type,data.charge,perfect,data.ultimate)
 shake=Math.max(shake,impact.shake*(profile&&settings.softFlash ? .5 : 1))
 const racket=racketPoints(playLayer,models[p.i])
 smashFeel.start(p.i,data,match.ball,p.h.color,settings.effects,settings.softFlash,racket)
 if(!['drop','net'].includes(data.type))slashRibbon(p,strong?p.h.color:feel.color,strong,perfect)
 const pos=V(match.ball.sx,match.ball.sy,match.ball.sz)
 particles(pos,strong?0xffcc6a:feel.color,profile?Math.round(profile.sparks*(settings.softFlash ? .65 : 1)):feel.particles,feel.force)
 const sampledHit=playHitSfx(audio,data,effectsLevel())
 if(!sampledHit)contactNoise(...feel.noise)
 // Distinct light clear whoosh and breath, tap/net remain strictly quiet.
 if(data.type==='clear'&&!strong){
  sound(520,.13,'sine',1050,.23)
  if(getVoiceRules().enabled)exertion(p.id,0,CONTACT_FEEL.clear.breath)
 }
 if(profile){
 if(!sampledHit&&!data.ultimate)exertion(p.id,data.charge||0)
 // A brief low-end transient and crisp string snap, layered under the sample.
 sound(180+35*profile.audio,.105,'triangle',55,.45*profile.audio)
 contactNoise(.045,3100,.10*profile.audio)
 }
 if(strong&&!profile){
 if(!sampledHit){exertion(p.id,data.charge||0);sound(180,.19,'triangle',42);sound(1250,.055,'sawtooth',130)}
 if(settings.effects){
 const m=ring(playLayer,pos.x,pos.y,pos.z,.3,perfect?0xffdf81:0xffffff)
 m.rotation.x=-.35;fx.push({m,life:.19,max:.19,ring:true})
 }
 }
}
let tape=new Replay(),cut=null,flow=new MatchFlow(),returnModal=false,scoreStreak={who:-1,count:0}
settings.voice=false;settings.stands=audioLevel(settings.stands??.9,.9);settings.crowd??=true;settings.cinema??=true;settings.replays??=true
function callout(vi,en){
 if(!settings.voice||!settings.volume||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return
 const voices=speechSynthesis.getVoices(),vn=voices.find(v=>v.lang.startsWith('vi'))
 const msg=new SpeechSynthesisUtterance(vn?vi:en)
 msg.lang=vn?'vi-VN':'en-US';if(vn)msg.voice=vn
 msg.rate=1.08;msg.volume=Math.min(1,settings.volume*1.25)
 speechSynthesis.cancel();speechSynthesis.speak(msg)
}
function roar(level){
 react(level,settings,false,audio)
}
function setCinema(p,i,t=0){
 const node=$('cinema'),tone=hex(p.h.color)
 node.className='cut-in element-'+p.id+' side-'+i
 node.style.setProperty('--tone',tone)
 node.innerHTML='<div class="cut-slash"></div><div class="cut-stripes"></div><div class="cut-art"><img alt="" src="'+portraits[p.id]+'"></div><div class="cut-copy"><span class="cut-element">'+['BĂNG','HỎA','PHONG','THỔ','LÔI'][p.id]+' · '+p.h.name.toUpperCase()+'</span><strong>'+p.h.ult+'</strong><span class="cut-sub">TUYỆT KỸ</span></div><div class="cut-flash"></div>'
 node.hidden=false;applyCinema(t)
}
function applyCinema(t){
 const c=cutPresentation(t),el=$('cinema')
 el.style.setProperty('--cut-opacity',c.opacity)
 el.style.setProperty('--cut-shift',c.shift+'vw')
 el.style.setProperty('--cut-zoom',c.zoom)
 el.style.setProperty('--cut-flash',c.flash*.7)
}
function broadcast(type,i,d,p){
 if(mode==='training'&&type!=='ultimate')return
 if(type==='hit'){
  if(match.rally===9)callout('Pha đôi công tuyệt vời!','What a rally!')
  if(d.type==='smash'&&d.q==='perfect'&&match.rally<9)callout('Đập cầu hoàn hảo!','Perfect smash!')
 }
 if(type==='ultimate'&&!isGuest()&&(mode==='online'||settings.cinema&&settings.effects)){
  cut={i,t:0};match.presentationHold=true
  if(mode==='online'){keys.clear();match.cancelInput(0);resetRemoteInput()}
  if(settings.cinema&&settings.effects)setCinema(p,i)
  callout(p.h.ult,'Ultimate!')
 }
 if(type==='point'){
  if(p.score===TARGET-2)callout(p.sets?'Điểm quyết định trận đấu':'Điểm quyết định ván đấu',p.sets?'Match point!':'Set point!')
  else if(match.ball.ultimate&&p.score<TARGET-1)callout('Tuyệt kỹ ghi điểm!','Ultimate finish!')
 }
 if(type==='over'){roar(2);analytics.onMatchEnd('completed',{winnerSlot:i,playerWon:i===localSlot(),maxRally:match.maxRally})}
 if(type==='set')scoreStreak={who:-1,count:0}
 if(type==='serve')tape.frames=[]
 if(type==='set'||type==='over')tape.finish(match)
 flow.scored(type,i,mode!=='online'&&settings.replays)
}
function targetCameraZoom(){
 return mobileControls.enabled&&screen==='game'&&camera.aspect>1&&!cut&&!tape.playing&&!['celebration','result'].includes(flow.stage)?Math.min(HUD_CONFIG.cameraScale,camera.aspect/1.35):1
}
function resetCamera(){
 camera.zoom=targetCameraZoom();camera.updateProjectionMatrix()
 camBase.copy(defaultCam);camera.position.copy(defaultCam);camera.lookAt(0,.1,cameraLookZ())
 playLayer.position.set(0,0,0);$('vista').style.transform=''
 net.visible=true;$('hud').classList.remove('finishing')
}
function banner(text,duration){
 const el=$('roundBanner')
 el.getAnimations().forEach(a=>a.cancel())
 el.className='intro';el.textContent=text;el.hidden=false
 const animation=el.animate([{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.8},{opacity:0}],{duration,fill:'forwards'})
 animation.pause()
 if(!playSfx(audio,text==='START!'?'start_banner':'round_banner',effectsLevel()))sound(text==='START!'?660:330,.28,'triangle',text==='START!'?1320:550)
}
function roundIntro(){
 resetCamera();keys.clear();notice('',0)
 banner('ROUND '+match.set,FLOW_BALANCE.roundBannerTime*1000);if(match.set===1&&mode!=='training')playVoice(audio,match.p[0].id,'start',effectsLevel());updateHUD()
}
function finisherCamera(){
 const p=match.p[flow.winner],t=flow.time
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 const f=ease(t/(FLOW_BALANCE.celebrationDuration*.34))*(flow.final?1:1-ease((t-FLOW_BALANCE.celebrationDuration*.65)/(FLOW_BALANCE.celebrationDuration*.35)))
 const side=p.x>0?-1:1
 const distance=3.85
 camera.position.copy(defaultCam).lerp(V(p.x+side*(1.8-.85*f),2.15,p.z+(isGuest()?-distance:distance)),f)
 camera.lookAt(V(0,.1,cameraLookZ()).lerp(V(p.x,1.19,p.z),f))
 net.visible=f<.45
}
function present(dt,skip=false){
 if(flow.stage==='replay'){
  updateHUD();beginReplay()
  if(tape.playing)return
  flow.endReplay()
 }
 if(flow.stage==='pending'){
  flow.celebrate();celebrate(.8);keys.clear()
  $('hud').classList.add('finishing')
  if(flow.final)callout('Chiến thắng!','Victory!')
  else callout('Thắng ván đấu!','Set won!')
  const jingleKey=flow.final?((mode==='online'?flow.winner!==localSlot():mode!=='duo'&&flow.winner===1)?'defeat':'victory'):'set_win';if(!playSfx(audio,jingleKey,effectsLevel(),{noJitter:true}))sound(440,.4,'triangle',880);
  const cpuWon=(mode==='online'?flow.winner!==localSlot():mode!=='duo'&&flow.winner===1)&&getVoiceRules().playLoseOnCpuWin;
  playVoice(audio,cpuWon?match.p[localSlot()].id:match.p[flow.winner].id,cpuWon?'lose':'win',effectsLevel());
  updateHUD()
 }
 const prev=flow.stage
 if(skip){stopVoice(true);flow.skipCelebration(match)}
 else if(!isGuest())flow.tick(match,dt)
 $('celebrationPrompt').hidden=flow.stage!=='celebration'
 if(flow.stage==='round'&&prev!==flow.stage)roundIntro()
 if(flow.stage==='start'&&prev!==flow.stage)banner('START!',FLOW_BALANCE.startBannerTime*1000)
 if(flow.stage==='round'||flow.stage==='start'){
  const elapsed=flow.stage==='start'?flow.time-FLOW_BALANCE.roundBannerTime:flow.time
  for(const animation of $('roundBanner').getAnimations())animation.currentTime=elapsed*1000
 }
 if(flow.stage==='live'){$('roundBanner').hidden=true;keys.clear();updateHUD()}
 models.forEach((_,i)=>updateHero(i,dt,match.time+flow.time));renderBall()
 if(flow.stage==='celebration'||flow.stage==='result')finisherCamera()
 if(flow.stage==='result'&&prev!=='result')result(flow.winner)
}
function beginReplay(){
 if(cut)return
 dashFeel.clear();smashFeel.clear()
 if(!tape.start())return
 net.visible=true
 returnModal=!$('modal').hidden
 if(returnModal)$('modal').hidden=true
 $('playback').hidden=false;keys.clear();if(match?.cancelInput)for(let i=0;i<2;i++)match.cancelInput(i);trailCount=0
 for(const f of fx)f.m.visible=false
}
function endReplay(){
 flow.endReplay();resetCamera();tape.playing=false;$('playback').hidden=true;trailCount=0
 for(const f of fx)f.m.visible=true
 if(returnModal){$('modal').hidden=false;$('hud').classList.add('finishing');finisherCamera()}
 returnModal=false
 if(match){models.forEach((_,i)=>updateHero(i,0,match.time));renderBall();updateHUD()}
}
function resetShow(){mobileControls.reset();scoreboard.reset();dashFeel.clear();smashFeel.clear();silence();$('roundBanner').getAnimations().forEach(a=>a.cancel());$('roundBanner').hidden=true;frostRings.concat(titanRings,decoyBolts).forEach(r=>r.visible=false);craterMeshes.forEach(g=>g.visible=false);ghost.visible=decoyLanding.visible=false;
 if(match)match.presentationHold=false;
 tape=new Replay();cut=null;flow=new MatchFlow();resetCamera();returnModal=false
 $('playback').hidden=$('cinema').hidden=$('celebrationPrompt').hidden=true
 hideTrails();shake=zoom=0;playLayer.position.set(0,0,0);scoreStreak={who:-1,count:0};stopVoice(true);resetVoiceCooldowns()
 window.speechSynthesis?.cancel()
}
$('skip').onclick=endReplay
function playback(dt){
 const pose=tape.sample(dt),live=match,b=pose.ball
 const angle=(pose.time-tape.clip[0].time)*.55
 const target=V(b.x+4.7+Math.sin(angle),b.y+2.1,b.z+(b.from?-2.8:2.8))
 camera.position.lerp(target,1-Math.exp(-dt*6))
 camera.lookAt(b.x,b.y,b.z)
 try{
  match={p:pose.p,ball:pose.ball,holes:pose.holes||[],time:pose.time,phase:'rally',server:0,reach:p=>live.reach(p),quality:()=> 'miss'}
  models.forEach((_,i)=>updateHero(i,dt*tape.rate,pose.time));renderBall();drawCraters()
  landing.visible=landing2.visible=false
 }finally{match=live}
 if(tape.done)endReplay()
}
function showFrame(dt,now){
 if(!match)return
 if(!match.paused)animateAudience(dt)
 if(tape.playing){playback(dt);return true}
 if(match.paused||flow.stage==='result')return true
 if(cut){
  if(isGuest()){applyCinema(cut.t);return true} // Host owns the pause and resume.
  cut.t=Math.min(CUT_DURATION,cut.t+dt)
  applyCinema(cut.t)
  if(cut.t<CUT_DURATION)return true
  cut=null;match.presentationHold=false;$('cinema').hidden=true;camera.position.copy(defaultCam)
  // Resume next frame from exactly the frozen shuttle state.
  return true
 }
 if(flow.stage!=='live'){present(dt);return true}
 return false
}

function event(type,i,data){const p=match.p[i],pos=V(p.x,1.5,p.z),co=p.h.color;if(type==='crater'){shock(V(data.x,.15,data.z),0xff7733,.55);particles(V(data.x,.3,data.z),0xff8242,28,3);notice('HỐ LỬA · '+match.holes.filter(h=>h.owner===i).length+'/'+S.kael.craterLimit,1.05);return}if(type==='frost'){shock(V(p.x,.15,p.z),0x92edff,.7);particles(pos,0x93dfff,18,1.5);notice('BĂNG GIÁ · CHẬM '+Math.round((1-S.lyra.ultimateSpeed)*100)+'%',1.1);return}if(type==='rageRefund'){notice('KAEL · HOÀN '+S.kael.refundRage+' NỘ',1);sound(640,.18,'sine',940);return}if(type==='counter'){shock(pos,0xffdc84,.5);notice('TITAN · PHẢN CÔNG',.8);return}if(type==='autoReady'){notice('SMASH ĐỂ TỰ TUNG TUYỆT KỸ',1);return}if(type==='tempo'){shock(V(match.ball.x,.15,match.ball.z),0x72ffcb,.4);sound(510,.18,'sine',210);notice('ĐỔI HƯỚNG',.65);return}if(type==='chargeMax'){if(!playSfx(audio,'charge_max',effectsLevel()))sound(700,.12,'sine',1120);return}broadcast(type,i,data,p);
if(type==='hit'){if(match.phase==='rally')analytics.onFirstValidServe();trailCount=0;if(mode!=='training')tape.record(match);if(cut){models.forEach((_,j)=>updateHero(j,0,match.time));renderBall();updateHUD()}strike(p,data);if(data.type==='smash'&&!data.ultimate)playVoice(audio,p.id,'smash',effectsLevel(),{gainScale:.85+.25*(smashProfile(data.type,data.charge,data.q==='perfect')?.audio??1)})
if(data.kaelUltimate){sound(90,.29,'triangle',45);sound(420,.10,'sawtooth',95)}if(!data.ultimate&&!data.counter)notice((data.q==='perfect'?'PERFECT · ':'')+(data.charge>=.95?'MAX POWER · ':data.charge>=.45?'CHARGED · ':'')+shotNames[data.type],.65)}
if(type==='ultimate'){notice(p.h.ult.toUpperCase(),1.35);particles(pos,co,48,5);shock(pos,co);for(let n=0;n<4;n++){let a=n*Math.PI/2;shock(V(p.x+Math.cos(a)*.55,0,p.z+Math.sin(a)*.55),co,.25+n*.12)}zoom=.5;const ultKey='ult_'+['lyra','kael','zephyr','titan','volt'][p.id];if(!playSfx(audio,ultKey,effectsLevel()))sound(130,.5,'sawtooth',880);playVoice(audio,p.id,'ult',effectsLevel())}
if(type==='dive'||type==='lunge'){notice(type==='dive'?'DIVING SAVE!':'LUNGE SAVE!',1.1);shock(V(p.x,.14,p.z),0x7dffe1,.38);return}
if(type==='dash'){dashFeel.start(i,data,p,settings.effects,settings.softFlash);if(!playSfx(audio,'dash',effectsLevel()))sound(380,.14,'sine',850)}
if(type==='active'){particles(pos,co,24,3);shock(pos,co);sound(380,.26,'sine',850);notice(p.h.active+' · Nội tại',.65)}
if(type==='early')notice('P'+(i+1)+(Math.hypot(match.ball.tx-p.x,match.ball.tz-p.z)>match.reach(p)?' · Đến gần vòng hơn':' · Bấm sớm quá'),.48)
if(type==='armed'||type==='cancel'){notice(type==='armed'?'Tuyệt kỹ sẵn sàng · Đánh cầu để tung chiêu':'Đã hủy chuẩn bị',.8);sound(530,.18,'sine',950)}
if(type==='hit'&&data.q==='perfect')sound(980,.15,'sine',1420,['drop','net'].includes(data.type)?.32:1)
if(type==='lowrage')notice('CHƯA ĐỦ 100 NỘ',.7);
if(type==='point'){floorContact(match.ball);playSfx(audio,'shuttle_floor',effectsLevel());if(mode!=='training'){scoreStreak=scoreStreak.who===i?{who:i,count:scoreStreak.count+1}:{who:i,count:1};if(!playScoreSfx(audio,scoreStreak.count,effectsLevel()))sound(660,.18,'sine',880);if(p.score<TARGET-1)playVoice(audio,p.id,'score',effectsLevel(),{streak:scoreStreak.count})}else sound(660,.18,'sine',880);notice(mode==='training'&&!match.challenge?'Lượt tiếp theo':p.h.name+' +1',1.2)}
if(type==='serve'){trailCount=0;notice('',0)}

}
function animateGLB(glb,dt,name,speed,progress=null,reverse=false,snap=false){
 const action=glb.actions[name]||glb.actions.idle||Object.values(glb.actions)[0]
 if(action!==glb.current){
  if(!action.isRunning()||progress!=null)action.reset().play()
  glb.current=action
 }
 const blend=!snap&&glb.started&&dt?1-Math.exp(-dt*(progress!=null?26:16)):1
 glb.started=true
 for(const a of Object.values(glb.actions)){
  if(a!==action&&!a.weight)continue
  const weight=a.weight+((a===action?1:0)-a.weight)*blend
  a.setEffectiveWeight(weight)
  if(a!==action&&weight<.001)a.stop().setEffectiveWeight(0)
 }
 const dir=reverse?-1:1
 if(action===glb.actions.run)action.timeScale=dir*(.65+speed*.95)
 else if(action===glb.actions.walk)action.timeScale=dir*(1.05+speed*1.4)
 if(progress!=null){
  const dur=action.getClip().duration||.7
  action.timeScale=0
  action.time=Math.min(dur-.001,Math.max(0,progress)*dur)
 }else if(action.timeScale===0||((action.timeScale<0)!==reverse&&(action===glb.actions.run||action===glb.actions.walk)))action.timeScale=dir
 // Three skips unchanged samples. Restore them before applying this frame's offsets.
 for(const [bone,q] of glb.samples)bone.quaternion.copy(q)
 glb.mixer.update(dt)
 for(const [bone,q] of glb.samples)q.copy(bone.quaternion)
 for(const {bone,delta} of glb.grip||[])bone.quaternion.multiply(delta)
}
function smoothBodyYaw(m,p,t,i,running,allowTurn,serveTilt,dt,motion=null){
 const baseYaw=i?0:Math.PI,netDirZ=i?1:-1
 const mx=(motion?.dirX??p.dx??0)*netDirZ,mz=(motion?.dirZ??p.dz??0)*netDirZ,mLen=Math.hypot(mx,mz)
 const ux=mLen>1e-4?mx/mLen:0,uz=mLen>1e-4?mz/mLen:0
 let targetYaw=baseYaw+(p.aim[0]||0)*-.12+serveTilt
 if(allowTurn&&running&&mLen>1e-4){
  // Mario Tennis GBA curve: continuous ±30° lateral open stance and smooth zero-flip backpedal.
  const maxTurn=p.dash>0?.72:.50
  const turn=uz>=0
   ?Math.atan2(ux,.72+.28*uz)*(maxTurn/Math.atan2(1,.72))
   :ux*maxTurn*(1+.38*uz)
  targetYaw=baseYaw+turn
 }
 if(t.yaw==null)t.yaw=baseYaw
 const yawDiff=((targetYaw-t.yaw+Math.PI*3)%(Math.PI*2))-Math.PI
 t.yaw+=yawDiff*(dt>0?1-Math.exp(-dt*(motion?.turn>0.2?19:11)):0)
 m.rotation.y=t.yaw
 return {baseYaw,yawDiff,ux,uz,mLen}
}

function smashWind(i){
 const p=match?.p[i],b=match?.ball
 if(!p||!b||b.from===i||match.phase!=='rally'||p.dash>0)return 0
 const c=p.chargeInput
 if(c?.key===5)return attackCharge(p,match.phase)||0
 return 0
}
function emotionBones(glb,pose){
 if(!glb.bones)return
 for(const [name,x,z] of [['Head',pose.head,pose.roll*.5],['RightArm',pose.arm,pose.roll*.5],['LeftArm',pose.arm*.48,-pose.roll*.5]]){
  const b=glb.bones['mixamorig:'+name]
  if(b)b.quaternion.multiply(boneDelta.setFromEuler(boneEuler.set(x,0,z,'XYZ')))
 }
}
function updateHero(i,dt,time){
 const m=models[i],p=match?.p[i];if(!p)return
 const {rig,art,glow}=m.userData
 const reaction=emotionState(match,flow,tape.playing,i),pose=emotionPose(p.id,reaction)
 const reacting=!!reaction&&reaction.kind!=='tension'
 const winning=reacting&&reaction.kind==='win'
 m.userData.emotion.draw(reaction,pose,settings.effects)
 const motionAllowed=!reacting&&!p.dash&&!dashFeel.states[i]&&!p.swing
 const motion=updateMotion(rig.track.motion??=motionState(),p,match.phase,match.paused?0:dt,motionAllowed,chargeFraction(p.chargeInput))
 if(motion.dust&&settings.effects&&!match.paused&&!tape.playing&&!cut)particles(V(p.x-motion.dirX*.15,.115,p.z-motion.dirZ*.15),0xd9e8df,3,.45)
 m.position.set(p.x,0,p.z)
 m.scale.setScalar(1)
 m.rotation.y=(i?0:Math.PI)+(p.aim[0]||0)*-.14

 const glb=m.userData.glb
 const useGlb=!!glb
 // Visual size only — match coordinates, reach, physics and animation timing are unchanged.
 const visualScale=mobileControls.enabled?1.12:1
 rig.root.scale.setScalar(visualScale)
 rig.root.visible=!useGlb
 if(glb){
  glb.root.visible=useGlb
  if(useGlb){
   // Directional baked animation for actual offline saves; physics owns contact/recovery.
   const diveProgress=match.lab?diveClipProgress(p,match):null
   const direction=p.diving>0?p.diveDir:p.burst
   const directional=direction?directionalDive(direction,i):null
   const diveName=directional&&glb.actions?.[directional.name]?directional.name:glb.reviewDive
   if(diveProgress!==null&&diveName&&!reacting){
    m.rotation.y=directional&&glb.actions?.[directional.name]?directional.yaw:Math.atan2(direction?.[0]||0,direction?.[1]||-1)
    m.rotation.x=m.rotation.z=0
    glb.root.position.set(0,.074,0);glb.root.rotation.set(0,0,0);glb.root.scale.setScalar(visualScale)
    animateGLB(glb,dt,diveName,0,diveProgress,false,true)
    // Refresh skin bind transforms before measuring the current pose.
    groundDive(glb.root)
    art.shadow.visible=true;glow.visible=false
    markers[i].position.set(p.x,.14,p.z)
    markers[i].scale.setScalar(1)
    markers[i].material.color.setHex(p.h.color)
    glb.activeDive=diveName
    if($('diveClipName'))$('diveClipName').textContent=diveName
    return
   }
   glb.activeDive=null
   const t=rig.track
   const delta=Math.hypot(p.x-(t.x??p.x),p.z-(t.z??p.z))
   t.x=p.x;t.z=p.z
   const smooth=dt?1-Math.exp(-dt*18):1
   const moving=delta<1&&dt>0&&['serve','rally'].includes(match.phase)&&(lesson<0||match.state==='ready')
   t.speed=(t.speed||0)+((moving?Math.min(1,delta/dt/4.2):0)-(t.speed||0))*smooth
   if(moving)t.step=(t.step||0)+delta*(p.dash>0?2.0:2.35)
   const b=match.ball
   const incoming=match.phase==='rally'&&b&&b.from!==p.i
   const distToDrop=incoming?Math.hypot(b.tx-p.x,b.tz-p.z):99
   const readyWind=!idleChargeStance(p,match.phase)&&incoming&&Math.hypot(b.x-p.x,b.z-p.z)<3.4&&b.y>1.2
   t.wind=idleChargeStance(p,match.phase)?0:(t.wind||0)+((readyWind?1:0)-(t.wind||0))*smooth
   const run=motionAllowed?motion.speed:(t.speed||0),idle=1-Math.min(1,run*1.4),step=Math.sin(t.step||0)
   const breath=Math.sin(time*2.2+p.id)
   const hit=!reacting&&p.swing>0&&!p.pending&&p.last&&b?.from===p.i
   const low=hit&&(['serve','net','drop','drive'].includes(p.last)||b?.sy<1.22)
   const age=hit?.34-p.swing:1,e=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
   const strike=hit?1-e(age/.174):0,follow=hit?e(age/.14)*(1-e((age-.145)/.195)):0
   const strong=hit&&['smash','ultimate'].includes(p.last)
   const defense=hit&&!reacting&&!strong?defenseProfile(p,b,match.reach(p),age):null
   const dw=defense?.weight||0,ds=defense?.side||1
   const stroke=hit&&!strong?contactStyle(p.last):null,arc=stroke?.arc??1,finish=stroke?.follow??1,wrist=stroke?.wrist??0
   // Track Forehand vs Backhand per shot based on shuttle side relative to player facing net
   if(hit&&age<.06){
    const relX=((b?.sx??p.x)-p.x)*(p.i?-1:1)
    t.bh=relX<-.14?1:0
   }else if(!hit){
    if(incoming){const relX=(b.tx-p.x)*(p.i?-1:1);t.bh=relX<-.22?1:0}
    else t.bh=0
   }
   const bh=t.bh||0
   // Contextual Dash: Sprint Burst for repositioning vs Lunge/Dive Save only when chasing a low/late incoming shuttle
   const dash=p.dash>0?1:0
   const urgentSave=dash&&incoming&&(b.t>.52||b.y<1.38)&&distToDrop>match.reach(p)*.72
   const rescueDive=p.diving>0
   const dive=rescueDive?Math.sin(Math.PI*Math.min(1,1-p.diving/match.lab.diveAnimation))*.95:urgentSave?1:0
   const sprintDash=dash&&!urgentSave?1:0
     const clip=reacting&&glb.mixer?emotionClip(Object.keys(glb.actions),p.id,reaction.kind):null
   const smashClip=strong&&!reacting&&glb.actions?.smash?1:0
   const smashPose=smashClip?smashMotion(age):null
   const wonPoint=winning&&!clip?1:0
   const lostPoint=reacting&&!winning&&!clip?1:0
   // Split Idle into two authentic badminton stances:
   // 1) Serve Idle (server before serve): calm breathing, left foot slightly forward, left arm extended holding shuttle, right arm low
   // 2) Defensive Ready Stance (receiver / mid-rally idle): wide planted feet, steady low knees, torso pitched forward, racket held up in front
   const isServeIdle=match.phase==='serve'&&p.i===match.server&&!hit&&!reacting?idle:0
   const isReadyIdle=(!isServeIdle&&!hit&&!reacting)?idle:0

   // Smooth directional yaw (Mario Tennis GBA style): upright lateral strafe and zero-flip backpedal
   const running=run>.16&&!hit&&!dive&&!reacting&&(!motionAllowed||motion.moving)
   const {baseYaw,yawDiff,uz}=smoothBodyYaw(m,p,t,i,running,moving&&!readyWind,isServeIdle*.24,dt,motionAllowed?motion:null)
   const fwdRun=running?Math.max(0,uz):0
   const backRun=running&&uz<-.22?Math.min(1,(-uz-.22)/.5):0
   if(glb.mixer){
    const strafeOrBack=backRun>.35||(!p.dash&&(run<.55||Math.abs(uz)<.38))
    const moveClip=glb.actions.walk&&(strafeOrBack||!glb.actions.run)?'walk':'run'
    const gait=running&&motionAllowed&&!smashClip&&!clip?gaitProgress(motion):null
    animateGLB(glb,dt,clip||(smashClip?'smash':running?moveClip:isServeIdle?'wait':'idle'),run,reacting?Math.min(.96,reaction.age/reaction.duration):smashPose?.progress??gait,running&&backRun>.35)
    const stance=reacting||running||smashClip?0:isServeIdle?.78:.84
    t.stance=(t.stance??stance)+(stance-(t.stance??stance))*smooth
   }

   const winHop=wonPoint?Math.abs(Math.sin(time*8.5))*.24:0
   const jump=(low?0:strike)*(1-.92*dw)*(smashClip?.16:strong?.50:.24)+Math.abs(step)*(glb.mixer?0:.072)*run*(1-dive)+.025*sprintDash+winHop
   const side=(p.i?1:-1)*(p.dx||0)
   // Subtle breathing scale on idle (calm up/down chest rhythm, no bouncy hopping)
   const sx=1+.08*sprintDash+.16*dive+.08*follow-.06*strike+(breath*.012*idle*(1-reacting))
   const sy=1-.08*sprintDash-.18*dive-.08*follow+.10*strike-(breath*.014*idle*(1-reacting))
   const crouchDrop=.045*isReadyIdle-.057*isServeIdle+(smashPose?.crouch??0)+(motionAllowed?MF.brakeDrop*motion.brake+MF.chargeDrop*motion.charge:0)+(defense?.drop||0)*dw
   const courtY=.074
   glb.root.position.set(0,courtY+Math.max(0,jump)-crouchDrop-.025*(low?strike:0),.08*sprintDash*fwdRun+.22*dive+.08*(low?strike:0))
   const movingLean=motionAllowed&&!smashClip?(MF.travelLean+MF.startLean*motion.start)*motion.leanZ*(i?1:-1):0
   const turnLean=motionAllowed&&!smashClip?(MF.travelLean*motion.leanX*(i?1:-1)+MF.turnLean*motion.turn*motion.turnSign):0
   const pitch=(defense?.pitch||0)*dw+movingLean+(motionAllowed?.07*motion.brake+.07*motion.charge:0)+(glb.mixer?0:.07*run*fwdRun*(1-dive))+.08*sprintDash*fwdRun+.37*dive+.10*(low?strike:0)-.22*(strong&&!smashClip?strike:0)+(glb.mixer?0:.18)*lostPoint
   const poseWind=idleChargeStance(p,match.phase)?0:t.wind||0
   const twist=smashClip?smashPose.twist:bh?(.42*poseWind-(strong?1.05:.65*finish)*follow):(-.52*poseWind+(strong?1.15:.68*finish)*follow)
   const roll=(defense?.roll||0)*dw*ds-turnLean-.08*side*run*(1-dive)-.12*(low||smashClip?0:strike)*(bh?-1:1)+.05*Math.sin(time*5+p.id)*wonPoint
   glb.root.rotation.set(pitch,twist+.08*step*run*fwdRun*(1-dive),roll)
   glb.root.scale.set(sx*visualScale,sy*visualScale,sx*visualScale)

   if(glb.bones){
    const poseBone=(name,rx=0,ry=0,rz=0,undoThigh=0)=>{
     const bBone=glb.bones[name],r=glb.rest[name];if(!bBone||!r)return
     const delta=boneDelta.setFromEuler(boneEuler.set(rx,ry,rz,'XYZ'))
     if(undoThigh)delta.multiply(thighDelta.setFromAxisAngle(axisX,-undoThigh))
     const lower=/Hips|Leg|Foot/.test(name)
     const weight=glb.mixer?Math.max(t.stance,dive,lostPoint,wonPoint,lower?dw*.85:0,lower||smashClip?0:Math.max(hit?1:0,t.wind||0)*(1-lostPoint)):1
     if(!weight)return
     const target=thighDelta.copy(r.q).multiply(r.invBindQ).multiply(delta).multiply(r.bindQ).normalize()
     bBone.quaternion.slerp(target,weight)
    }
    const stride=step*run*(1-dive)*(backRun>.35?-1:1),lift=Math.cos(t.step||0)*run*(1-dive)
    const ready=isReadyIdle,serve=isServeIdle,reach=low?strike:0
    const lean=.30*ready+.09*serve+.018*breath*(ready+serve)
    poseBone('mixamorig:Hips',0,.08*stride)
    poseBone('mixamorig:Spine',.55*lean+.06*run*fwdRun+.08*sprintDash*fwdRun+.56*dive+.34*reach-.12*(strong?strike:0)+.24*lostPoint-.12*wonPoint,twist*.32-.08*stride)
    poseBone('mixamorig:Spine1',.45*lean)
    poseBone('mixamorig:Head',-lean-.10*run*fwdRun-.37*dive+.23*lostPoint-.10*wonPoint,-yawDiff*.35-(t.yaw-baseYaw)*.55-.24*serve+.18*Math.sin(time*4.5)*lostPoint,.08*Math.sin(time*8.5)*wonPoint)

    // Volt already has bent, staggered legs in bind pose. Undo the idle
    // thigh and knee rotations at each ankle to preserve the sole angle.
    for(const sign of [1,-1]){
     const left=sign===1,prefix=left?'mixamorig:Left':'mixamorig:Right'
     const thigh=(left?-.16:-.10)*ready+(left?.02:.61)*serve
     const knee=(left?.31:.11)*ready-(left?.54:.80)*serve
     const brace=(defense?.leg||0)*dw,lead=sign===-ds
     const spread=sign*((left?.08:.01)*ready-.19*serve+brace*(lead?.42:.19))
     poseBone(prefix+'UpLeg',thigh-brace*(lead?.55:.22)-sign*.58*stride+(left?.10:-.22)*sprintDash+(left?.65:-.84)*dive+sign*.30*reach,0,spread)
     poseBone(prefix+'Leg',knee+brace*(lead?.85:.42)+.58*Math.max(0,sign*lift)+(left?.48:-.12)*dive)
     poseBone(prefix+'Foot',-knee-brace*(lead?.5:.22)-(left?1.50:-.59)*dive,0,-spread,thigh)
    }

    // +Z faces the net. The left elbow starts bent, the racket arm points out to -X.
    const wind=idleChargeStance(p,match.phase)?0:t.wind||0
    poseBone('mixamorig:LeftArm',.54*stride+.32*sprintDash+.28*dive-.35*wind-1.72*wonPoint+.28*lostPoint-.93*serve-.75*ready,
     -.52*serve-.20*ready,-.36-.24*serve+.22*ready+.52*wonPoint-.23*lostPoint)
    poseBone('mixamorig:LeftForeArm',.62*serve-.16*ready+.22*run+.55*lostPoint,.38*serve)
    const high=low?0:strike
    const swing=-.52*stride-(bh?1.18:1.48)*wind-(strong?2.22:1.82*arc)*high-.94*reach*arc-.70*follow*finish
    const armX=wonPoint?-2.35:lostPoint?.16:dive?-2.16:swing-.42*serve-1.08*ready-.27*sprintDash
    const armY=.44+.46*serve+.42*ready+(bh?.90:-.38)*wind+(bh?.56:-.26)*high*arc+(bh?-.68:.92)*follow*finish+.42*dive
    poseBone('mixamorig:RightArm',armX,armY,.55-.30*ready-.20*serve-.36*wonPoint+.14*lostPoint-.22*dive)
    poseBone('mixamorig:RightForeArm',-.36*run-.43*wind-.27*serve-.88*ready-.18*wonPoint,.18*serve+.16*ready+wrist*strike)
   }
   if(reacting){
    glb.root.position.set(0,courtY+pose.hop,0)
    glb.root.rotation.set(pose.pitch,pose.yaw,pose.roll)
    glb.root.scale.setScalar(visualScale)
    emotionBones(glb,pose)
   }else if(reaction?.kind==='tension'&&!hit&&!run&&!p.dash){
    glb.root.rotation.x+=.035
   }
   if(defense)aimDefenseRacket(glb,playLayer,b,defense)
   if(glb.mixer&&glb.bones)applyPlant(glb,motion,motionAllowed&&!smashClip&&!tape.playing,dt)
   const power=attackCharge(p,match.phase),pulse=settings.effects?chargeGlow(p,match.phase,time,settings.softFlash):0
   const ragePulse=p.rage>=100?.26+.14*Math.sin(time*7):0
   for(const mat of glb.materials){if(!mat.emissive)continue;mat.emissive.setHex(power===1&&pulse>0?0xffe9a7:p.h.color);mat.emissiveIntensity=Math.max(ragePulse,pulse)}
  }
 }
 art.shadow.visible=true
 glow.visible=p.rage>=100
 rig.root.userData.rageTint=glow.visible?hex(p.h.color):null
 glow.scale.setScalar(1+.08*Math.sin(time*6))
 if(rig.root.visible)drawBasic(rig,p,time,dt)
 if(reacting){
  const turn=Math.min(1,reaction.age/(reaction.tier==='point'?.34:.78))
  if(winning&&!i)m.rotation.y*=1-turn*turn*(3-2*turn)*(reaction.tier==='point'?Math.min(1,(reaction.duration-reaction.age)/.25):1)
  if(!useGlb){
   m.position.y=pose.hop;m.rotation.x=pose.pitch;m.rotation.z=pose.roll;m.rotation.y+=pose.yaw
  }
 }else m.rotation.x=m.rotation.z=0
 dashFeel.pose(i,m,p,settings.effects&&!reacting&&!tape.playing&&match.phase==='rally'&&p.swing<=0)
 markers[i].position.set(p.x,.14,p.z);markers[i].material.color.setHex(p.h.color);markers[i].scale.setScalar(1);if(p.slow>0&&Math.random()<.06)particles(effectPos.set(p.x,.2,p.z),0xa5eaff,3,1)}

function renderBall(){hideTrails();elementFlight(match?.ball);for(const a of aims)a.visible=false;if(!match){shuttle.visible=landing.visible=landing2.visible=shadow.visible=false;return}
const b=match.ball,p=match.p[match.server],is=match.phase==='rally',v=shuttle.position
const landed=Number.isFinite(b?.tx)&&Number.isFinite(b?.tz)&&['point','setbreak','over'].includes(match.phase)
if(is)v.set(b.x,b.y,b.z)
else if(landed)v.set(b.tx,0,b.tz)
else v.set(p.x+.28,1.2,p.z+(p.i?.28:-.28))
const server=models[match.server],glb=server?.userData.glb
const hand=match.phase==='serve'&&server?.visible&&glb?.root.visible&&glb.bones?.['mixamorig:LeftHand']
if(hand){
 hand.getWorldPosition(v)
 playLayer.worldToLocal(v)
 v.add(direction.set(0,-.025,.045).applyQuaternion(server.quaternion))
 shuttle.quaternion.identity()
}
shuttle.scale.setScalar(shuttleVisualScale(match.phase,b));shuttle.visible=is||landed||match.phase==='serve';shadow.visible=is||landed;if(is||landed)orientShuttle(shuttle,b);else if(!hand)shuttle.quaternion.identity();keepShuttleAboveCourt(shuttle);shadow.position.set(v.x,.115,v.z);shadow.scale.set(.15,.013,.15);landing.visible=landing2.visible=is
renderFlash()

renderDecoy(is?b:null)
if(is&&settings.effects&&typeof match.preview==='function')for(let i=0;i<2;i++){if(b.from===i||!localControls(i))continue;const a=match.preview(i,match.p[i].chargeInput?.key??5);if(!a)continue;aims[i].visible=true;aims[i].position.set(a.x,.16,a.z);aims[i].scale.setScalar(1.9+.2*Math.sin(performance.now()/130));aims[i].material.color.setHex(match.p[i].h.color)}
if(is){let quality=match.quality(match.p[1-b.from]);landing.material.color.setHex(quality==='miss'?0xffdc64:quality==='perfect'?0x40ff93:0x73efff);landing2.material.color.copy(landing.material.color);landing.position.set(b.tx,.13,b.tz);landing2.position.copy(landing.position);landing2.scale.setScalar(1+.18*Math.sin(performance.now()/90));}
const feel=shotFeel(b?.type,b?.charge)
const showTrail=is&&shuttle.visible&&settings.effects&&!cut&&!trueShuttlePlain(b)
const style=contactStyle(b?.type)
if(showTrail&&(b.type==='smash'||b.ultimate||b.counter||style?.beam>0)){
 const profile=b.type==='smash'?smashFeel.profile(b):!b.ultimate&&!b.counter?style:null
 const head=clamp(b.t,0,1),color=b.ultimate||b.counter?match.p[b.from].h.color:b.type==='smash'?(profile?.tier==='perfect'?0xffda83:0xff984a):feel.color
 renderBeam(beamTrails[0],b,head,color,t=>flightPosition(b,t),profile)
}
trailCount=showTrail&&!b.decoy?.active?(b.ultimate?24:feel.trail):0
for(let i=0;i<trailMeshes.length;i++){
 const m=trailMeshes[i],t=b?.t-i*(style?.span??.384)/Math.max(1,trailCount)/(b?.duration||1)
 m.visible=i<trailCount&&t>=0
 if(!m.visible)continue
 const at=flightPosition(b,t);m.position.set(at.x,at.y,at.z)
 m.material.color.setHex(b.ultimate?match.p[b.from].h.color:feel.color)
 const fade=1-i/Math.max(1,trailCount);m.material.opacity=feel.alpha*fade*fade*(settings.softFlash?.65:1)
 m.scale.setScalar((b.ultimate?.19:feel.tail)*(1+.18*(b.charge||0))*fade)
}
}
let canvasWidth=0,canvasHeight=0
function resize(force=false){
 const world=$('world'),w=Math.round(world.clientWidth||innerWidth),h=Math.round(world.clientHeight||innerHeight)
 if(w<=0||h<=0||force!==true&&w===canvasWidth&&h===canvasHeight)return
 canvasWidth=w;canvasHeight=h
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=camera.aspect<1.35?52:42;camera.updateProjectionMatrix()
}
addEventListener('resize',resize);resize();
// Render original 3D portrait previews from the actual rig.
portraits=heroes.map((_,i)=>'art/h'+i+'.webp');for(const src of portraits){new Image().src=src}
function cssHero(h){return '--c:'+hex(h.color)+';--a:'+hex(h.armor)}
const titles=['Băng Cung','Hỏa Ngục','Long Thác','Lôi Đô']
let venue=0
try{venue=clamp(Number(localStorage.getItem('slCourt'))||0,0,3)}catch{}
$('courtWidth').value=String(settings.courtWidth)
$('courtWidth').onchange=e=>{if(isGuest())return;settings.courtWidth=+e.target.value;if(mode==='online'&&online.code)online.updateLobby({courtWidth:settings.courtWidth});else savePrefs()}
function stadiumUI(){
 $('venues').innerHTML=titles.map((t,j)=>`<button class="venue" aria-pressed="${j===venue}" data-v="${j}" ${isGuest()?'disabled':''} style="--land:${'url(art/court'+j+'.webp)'}">${t}</button>`).join('')
 $('lobby').style.setProperty('--sky','url(art/court'+venue+'.webp)')
 $('venues').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(isGuest())return;venue=+b.dataset.v;if(mode==='online'&&online.code)online.updateLobby({venue});else try{localStorage.setItem('slCourt',venue)}catch{}stadiumUI();initAudio();if(!playSfx(audio,'ui_click',effectsLevel()))sound(350,.12,'sine',570)})
}
stadiumUI()
function profile(i){
 const h=heroes[ids[i]]
 modal(`<div class="profile" style="${cssHero(h)}"><img src="${portraits[ids[i]]}"><div><h2>${h.name}</h2><p>${h.title} · ${h.role}</p><div class="stats">${['Tốc độ','Sức mạnh','Chính xác','Phòng thủ','Tích nộ'].map((x,j)=>'<label>'+x+' <span>'+h.s[j]+'/10</span></label><div class="bar"><i style="width:'+h.s[j]*10+'%"></i></div>').join('')}</div><h3>Nội tại</h3><p>${h.passives.join('<br>')}</p><h3>${h.active} · ${h.cd}s</h3><p>${h.activeDesc}</p><h3>${h.ult} · 100 nộ</h3><p>${h.ultDesc}</p></div></div>`)
}
// V4.1 presentation: navigation state is deliberately independent from Match/physics.
let lobbyPage='pick', previewRenderer=null, previewScene=null, previewCam=null, previewModel=null, previewHost=null, previewId=-1, previewYaw=.18, previewWin=false, previewSince=0, previewLast=0
const rotationHandlers=new WeakSet()
function showPreview(host,id,win=false){
 if(!host)return
 if(previewHost===host&&previewId===id&&previewWin===win)return
 previewHost=host;previewId=id;previewWin=win;previewSince=performance.now();previewYaw=.18
 host.style.backgroundImage='url("art/h'+id+'.webp")'
 if(renderer.isSoftware)return
 try{
  if(!previewRenderer){
   previewRenderer=new T.WebGLRenderer({antialias:true,alpha:true})
   previewRenderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
   previewRenderer.outputColorSpace=T.SRGBColorSpace
   previewRenderer.toneMapping=T.ACESFilmicToneMapping;previewRenderer.toneMappingExposure=1.24
   previewScene=new T.Scene();previewScene.add(new T.HemisphereLight(0xe0f0ff,0x596379,2.7))
   const main=new T.DirectionalLight(0xffe4cb,3);main.position.set(-3,5,4);previewScene.add(main)
   const edge=new T.DirectionalLight(0x83caff,2.1);edge.position.set(3,2,-4);previewScene.add(edge)
   previewCam=new T.PerspectiveCamera(35,1,.1,25);previewCam.position.set(0,1.15,4.15);previewCam.lookAt(0,.88,0)
  }
  if(previewModel)previewScene.remove(previewModel)
  previewModel=heroModel(id,2);previewScene.add(previewModel)
  previewModel.position.set(0,0,0);previewModel.scale.setScalar(1);previewModel.rotation.set(0,0,0)
  previewModel.userData.glow.visible=false
  for(const node of Object.values(previewModel.userData.art))if(node?.isObject3D)node.visible=false
  host.append(previewRenderer.domElement);host.classList.add('live-preview')
  previewRenderer.domElement.setAttribute('aria-hidden','true')
  if(!rotationHandlers.has(host)){
   rotationHandlers.add(host);let drag=null
   host.addEventListener('pointerdown',e=>{drag=e.clientX;host.setPointerCapture(e.pointerId);host.classList.add('dragging')})
   host.addEventListener('pointermove',e=>{if(drag===null)return;previewYaw+=(e.clientX-drag)*.012;drag=e.clientX})
   const end=()=>{drag=null;host.classList.remove('dragging')}
   host.addEventListener('pointerup',end);host.addEventListener('pointercancel',end)
   host.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();previewYaw+=e.key==='ArrowLeft'?-.2:.2}})
  }
 }catch(err){host.classList.remove('live-preview');console.warn('Preview unavailable',err)}
}
function drawPreview(now){
 if(!previewRenderer||!previewHost?.isConnected||!previewHost.getClientRects().length||!previewModel)return
 if(now-previewLast<30)return
 const dt=Math.min(.06,(now-previewLast)/1000);previewLast=now
 const w=previewHost.clientWidth,h=previewHost.clientHeight;if(!w||!h)return
 if(previewRenderer._uiW!==w||previewRenderer._uiH!==h){previewRenderer._uiW=w;previewRenderer._uiH=h;previewRenderer.setSize(w,h,false);previewCam.aspect=w/h;previewCam.updateProjectionMatrix()}
 const glb=previewModel.userData.glb,age=(now-previewSince)/1000
 previewModel.rotation.y=previewYaw
 previewModel.userData.rig.root.visible=!glb
 if(glb){
  glb.root.visible=true
  const reaction=previewWin&&age<FLOW_BALANCE.celebrationDuration?{kind:'win',tier:'set',age,duration:FLOW_BALANCE.celebrationDuration}:null,pose=emotionPose(previewId,reaction)
  const clip=reaction?emotionClip(Object.keys(glb.actions||{}),previewId,'win'):null
  previewModel.userData.emotion.draw(reaction,pose,settings.effects)
  if(glb.mixer)animateGLB(glb,dt,clip||(glb.actions.standing_relax?'standing_relax':'idle'),0,reaction?Math.min(.96,age/FLOW_BALANCE.celebrationDuration):null)
  glb.root.position.set(0,.02+Math.sin(age*2)*.008,0);glb.root.scale.setScalar(1);glb.root.rotation.set(pose.pitch,pose.yaw,pose.roll);glb.root.position.y+=pose.hop;emotionBones(glb,pose)
 }else{
  // Keep a fallback pose while the original GLB is loading.
  drawBasic(previewModel.userData.rig,{},age,dt)
 }
 previewRenderer.render(previewScene,previewCam)
}
function renderHeroDetail(){
 const id=ids[selected],h=heroes[id]
 $('heroStage').style.setProperty('--tone',hex(h.color));$('heroStage').style.backgroundImage='linear-gradient(180deg,#131d2ad9,#101e2a48),url(art/court'+[0,1,2,2,3][id]+'.webp)'
 $('heroName').textContent=h.name;$('heroTitle').textContent=h.title;$('heroRole').textContent=h.role
 const attrs=['Tốc độ','Lực đánh','Chính xác','Phòng thủ','Tích nộ']
 $('radar').innerHTML=attrs.map((a,j)=>'<div class="stat-row"><span>'+a+'</span><i><b style="width:'+h.s[j]*10+'%;background:'+hex(h.color)+'"></b></i><strong>'+h.s[j]+'/10</strong></div>').join('')
 $('heroPlaystyle').innerHTML='<h3>LỐI CHƠI</h3><strong>'+h.role+'</strong><p>'+['Điều cầu chính xác, làm chậm đối thủ.','Smash uy lực, ép sân.','Di chuyển linh hoạt, đổi nhịp cầu.','Chống đỡ và phản công.','Đánh lừa đối thủ bằng quỹ đạo.'][id]+'</p>'
 const skills=[...h.passives.map(x=>[x.split(' – ')[0],x.split(' – ').slice(1).join(' – ')]),[h.active,h.activeDesc],[h.ult,h.ultDesc]]
 $('skillDock').innerHTML=skills.map(([name,desc],j)=>'<article class="skill-tile '+(j===3?'ultimate':'')+'"><img alt="" src="art/skills/'+id+'-'+j+'.webp"><div><small>'+['Nội tại','Nội tại','Tự động','Ultimate · 100 nộ'][j]+'</small><strong>'+name+'</strong><p>'+desc+'</p></div></article>').join('')

 if(document.documentElement.classList.contains('sl-mobile'))for(const tile of $('skillDock').children){tile.tabIndex=0;tile.setAttribute('role','button');tile.setAttribute('aria-label',tile.textContent+' · Xem kỹ năng');tile.onclick=()=>profile(selected);tile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();profile(selected)}}}

 if(lobbyPage==='pick'&&!$('lobby').hidden&&!$('pickLayout').hidden)showPreview($('heroPreview'),id)
}
function updateLobbyPage(){
 const room=mode==='online'&&!online.code
 $('pickLayout').hidden=lobbyPage!=='pick'||room
 $('pickSides').hidden=lobbyPage!=='pick'||room||mode==='training'
 $('matchSetup').hidden=room
 $('trainingGuide').hidden=true
 $('matchSetup').querySelector('.gold').textContent=mode==='training'?'Tập tự do · Không giới hạn':'BO3 · 8 điểm/set'
 $('pickFooter').hidden=true
 $('randomOpponent').hidden=mode!=='ai'||lobbyPage!=='pick'
 $('confirmPick').textContent=mode==='training'?'VÀO SÂN TẬP':(mode==='duo'||mode==='ai')&&selected===0?'CHỌN ĐỐI THỦ':'XÁC NHẬN'
 $('turn').textContent=room?'Chơi Online · Tạo / Vào phòng':'Chọn tướng cho '+(selected===1&&mode==='ai'?'CPU':'P'+(selected+1))
 $('lobby').dataset.page=room?'room':lobbyPage; $('lobby').dataset.mode=mode
}
function scheduleWarm(){
 if(document.getElementById('initialLoading')||document.hidden||screen==='game'||starting){modelResources.pause();return}
 const picks=mode==='training'&&!$('trainingMenu').hidden?[2,0]:[ids[selected],ids[1-selected]]
 modelResources.plan(prefetchPlan(picks,{tutorial:mode==='training'}))
}
const matchMenuPause=createMenuPause();
function setMatchMenu(open){
 const mobileMatch=document.documentElement.classList.contains('sl-mobile')&&screen==='game';
 const wasOpen=$('matchMenuToggle').getAttribute('aria-expanded')==='true';
 if(mobileMatch&&open&&!wasOpen){
  matchMenuPause(true,match,mode!=='online'&&match?.phase!=='over'&&!tape.playing);
  if(match)clearControls();
 }
 if(!open)matchMenuPause(false,match,false);
 if(mobileMatch)$('pause').textContent=open&&mode!=='online'?'▶ Tiếp tục':'Ⅱ Tạm dừng';
 $('matchMenuToggle').setAttribute('aria-expanded',String(open))
 $('matchMenuPanel').classList.toggle('match-menu-open',open)
}
const matchMenuToggle=$('matchMenuToggle')
matchMenuToggle.onclick=()=>setMatchMenu(matchMenuToggle.getAttribute('aria-expanded')!=='true')
$('matchMenuPanel').addEventListener('click',e=>{if(e.target.closest('button')&&!(document.documentElement.classList.contains('sl-mobile')&&e.target.closest('#music')))setMatchMenu(false)})
document.addEventListener('pointerdown',e=>{
 if(!matchMenuToggle.contains(e.target)&&!$('matchMenuPanel').contains(e.target))setMatchMenu(false)
},{capture:true})
document.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&matchMenuToggle.getAttribute('aria-expanded')==='true'){
  e.preventDefault();e.stopPropagation();setMatchMenu(false);matchMenuToggle.focus()
 }
},{capture:true})
function updateHeader(){
 setMatchMenu(false)
 const inMatch=screen==='game'
 $('help').hidden=inMatch
 $('pause').hidden=$('home').hidden=!inMatch
 $('pause').disabled=inMatch&&mode==='online'
 $('pause').title=$('pause').disabled?'Trận Online không thể tạm dừng':''
}
function showTraining(){
 if(mode==='online')leaveOnline();mode='training';analytics.trackModeSelect('training');screen='menu';$('lobby').hidden=true;$('mainMenu').hidden=true;$('trainingMenu').hidden=false;scheduleWarm()
}
$('trainingBack').onclick=showMain
$('tutorialCard').onclick=()=>{mode='training';start(true)}
$('practiceCard').onclick=()=>openMode('training',true)
function openMode(next,freePractice=false){
 if(next==='training'&&!freePractice){showTraining();return}
 $('trainingMenu').hidden=true
 if(mode==='online'&&next!=='online')leaveOnline()
 mode=next;analytics.trackModeSelect(next);selected=0;lobbyPage='pick';screen='lobby'
 $('mainMenu').hidden=true;$('lobby').hidden=false
 stadiumUI();selectUI()
}
function showMain(){
 if(mode==='online')leaveOnline()
 $('trainingMenu').hidden=true;$('lobby').hidden=true;$('mainMenu').hidden=false;screen='menu';scheduleWarm()
}
$('mainMenu').querySelectorAll('[data-enter]').forEach(b=>b.onclick=()=>{initAudio();playSfx(audio,'ui_click',effectsLevel());openMode(b.dataset.enter)})
$('menuBack').onclick=()=>{if(lobbyPage==='setup'){lobbyPage='pick';selectUI()}else if(mode==='online'&&online.code){modal('<h2>Rời phòng?</h2><div class="modal-actions"><button id="confirmLeaveRoom">Rời phòng</button><button id="stayRoom">Ở lại</button></div>');$('confirmLeaveRoom').onclick=()=>{closeModal();showMain()};$('stayRoom').onclick=closeModal}else if(mode==='training')showTraining();else showMain()}
$('confirmPick').onclick=()=>{if(mode==='training'){start();return}if(selected===0){selected=1;selectUI();return}lobbyPage='setup';selectUI()}
$('rotateReset').onclick=()=>{previewYaw=.18}
$('randomOpponent').onclick=()=>{ids[1]=Math.floor(Math.random()*heroes.length);selectUI()}
function selectUI(){
 if(mode==='online')selected=localSlot()
 const who=i=>i===1&&mode!=='duo'&&mode!=='online'?'CPU':'P'+(i+1)
 $('turn').textContent='Chọn tướng cho '+who(selected)
 $('heroList').innerHTML=heroes.map((h,i)=>`<button aria-pressed="${ids[selected]===i}" class="hero-card" style="${cssHero(h)}" data-id="${i}"><img src="${portraits[i]}" alt=""><div class="picks">${ids.map((a,j)=>a===i?'<b class="side'+j+'">'+who(j)+'</b>':'').join('')}</div><div class="info"><strong>${h.name}</strong><span>${h.role}${" · Little Legend"}</span></div></button>`).join('')
 $('heroList').querySelectorAll('button').forEach(b=>b.onclick=()=>{ids[selected]=+b.dataset.id;if(mode==='online'&&online.code)online.updateLobby({hero:ids[selected]});selectUI();initAudio();primeVoices(audio,[ids[selected]]);if(!playSfx(audio,'ui_click',effectsLevel()))sound(550,.08,'sine',740);playVoice(audio,ids[selected],'select',effectsLevel())})
 for(let i=0;i<2;i++){
  let h=heroes[ids[i]],panel=$('select'+i)
  panel.classList.toggle('selected',i===selected);panel.style.cssText=cssHero(h)
  panel.innerHTML=`<button class="pickPlayer" aria-pressed="${i===selected}"><img src="${portraits[ids[i]]}"><div><b>${who(i)} · ${h.name}</b><span>${h.active}　/　${h.ult}</span></div></button><button class="viewSkill">Kỹ năng</button>`
  panel.firstChild.disabled=mode==='online'&&i!==localSlot();panel.firstChild.onclick=()=>{selected=i;selectUI()};panel.lastChild.onclick=()=>profile(i)
 }
 $('aiOptions').hidden=mode!=='ai';$('start').textContent=mode==='training'?'VÀO SÂN TẬP':'VÀO TRẬN'
 renderOnlineLobby()
 $('modes').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode))
 updateLobbyPage();renderHeroDetail();scheduleWarm()
}
const stadium=buildArena3D({software:renderer.isSoftware,mobileBatch:mobileDevice})
scene.add(stadium.group)
const palette=[
 [0x49849c,0x4d899e,0x4a849b,0x517b99,0x294d67,0xa6d8eb],
 [0x423936,0x473d38,0x403733,0x3c3030,0x271824,0xe9a14c],
 [0x28776e,0x327b74,0x2d756e,0x52645c,0x263e3d,0x9db69b],
 [0x222a42,0x252f48,0x242b42,0x34354e,0x222337,0xa587d4]]
const fieldMats=[court,mat(0x287477),mat(0x256c70),stone,navy,gold]
// Private copies keep the athletes' gold armor and racket frames consistent across courts.
const copies=fieldMats.map(m=>m.clone())
foundation.material=copies[3]
const courtLine=chalk.clone();arena.traverse(o=>{const j=fieldMats.indexOf(o.material);if(j>=0)o.material=copies[j];if(o.material===chalk)o.material=courtLine})
// Cache fixed arena artwork in software mode. The net, players and shuttle retain live depth ordering.
if(renderer.isSoftware){
 for(const group of [arena,foundation])group.traverse(o=>o.userData.scenery=true)
 net.traverse(o=>o.userData.scenery=false)
}
function loadVenue(){
 modelResources.pause();void ensureAudience()
 const width=settings.courtWidth;arena.scale.x=1.45*width
 stadium.layout(venue,width,isGuest())
 layoutAudience(courtHalfExtent(width))
 const side=isGuest()?-1:1
 defaultCam.set(side*.7,13.5*(1+.18*(width-1)),side*19.3*(1+.32*(width-1)))
 renderer.cacheKey=null
 renderer.venue=venue
 copies.forEach((m,i)=>m.color.setHex(palette[venue][i]))
 courtLine.color.setHex([0xe0faff,0xf4bf73,0xc0f4ea,0xe6b4ff][venue]);netMat.color.setHex([0xb3dcea,0xe4c091,0xa1efde,0xd8adee][venue])
 $('vista').hidden=false;$('vista').style.setProperty('--land','url(art/vista'+venue+'.webp)')
}
const aura=new T.Group();playLayer.add(aura)
const orbit=Array.from({length:18},(_,j)=>mesh(aura,ico,new T.MeshBasicMaterial({transparent:true,opacity:.88}),0,0,0,.1,.1,.1))
const bolt=Array.from({length:10},()=>mesh(aura,cyl,new T.MeshBasicMaterial({color:0xf0d4ff}),0,0,0,.022,.3,.022))
const winds=Array.from({length:3},()=>ring(aura,0,0,0,.36,0x8effce,.84))
const axis=V(0,1,0)
function elementFlight(b){
 aura.visible=!!(b?.ultimate&&settings.effects&&match?.phase==='rally'&&!cut&&match.p[b.from].id!==4)
 if(!aura.visible)return
 const p=match.p[b.from],id=p.id,t=b.t
 const at=u=>{const q=flightPosition(b,u);return V(q.x,q.y,q.z)}
 const head=t+.18*t*(1-t)
 orbit.forEach((m,j)=>{
  const r=(j+1)/18,a=j*2.4+t*14
  m.visible=id!==4&&id!==2
  m.material.color.setHex(j%3?p.h.color:0xffefcc)
  m.position.copy(at(Math.max(0,head-.18*r)))
  if(id===0){
   m.geometry=cone;m.position.x+=Math.cos(a)*.31;m.position.y+=Math.sin(a)*.31
   m.scale.set(.069,.37*(1-r*.65),.069);m.rotation.z=a-1.57
  }else if(id===1){
   m.geometry=ico;m.position.x+=Math.sin(a)*.24*r;m.position.y+=r*r*.6
   m.scale.setScalar(.18*(1-r)+.038);m.scale.y*=1.6;m.material.color.setHex(j%2?0xff480c:0xffbe29)
  }else if(id===3){
   m.geometry=boxgeo;m.position.y=.24+.65*(1-r);m.position.x+=j%2?.48:-.48
   m.rotation.set(a,r,a);m.scale.setScalar(.21*(1-r)+.055)
  }
 })
 winds.forEach((m,j)=>{m.visible=id===2;if(!m.visible)return
 m.position.copy(at(Math.max(0,head-j*.045)));m.scale.setScalar(.69+j*.38)
 m.rotation.set(.34*Math.sin(t*12+j),.28*Math.cos(t*14+j),0)})
 let prev=at(head)
 bolt.forEach((m,j)=>{m.visible=id===4;if(!m.visible)return
 const q=at(Math.max(0,head-(j+1)*.022));q.x+=Math.sin(t*64+j*4)*.32;q.y+=Math.cos(t*42+j*3)*.24
 m.position.lerpVectors(prev,q,.5);m.scale.y=q.distanceTo(prev);m.quaternion.setFromUnitVectors(axis,q.clone().sub(prev).normalize());prev=q})
}
function renderOnlineLobby(){
 const active=mode==='online', inRoom=!!online.code
 $('onlinePanel').hidden=!active
 $('roomForms').hidden=inRoom
 $('roomInfo').hidden=!inRoom
 $('activeRoom').textContent=online.code||''
 $('peerStatus').textContent=peerConnected?'Đã kết nối':'Đang chờ đối thủ...'
 $('courtWidth').disabled=isGuest()
 $('start').disabled=active&&!inRoom
 $('start').textContent=active?((isGuest()?guestReady:hostReady)?'HỦY SẴN SÀNG':'SẴN SÀNG'):mode==='training'?'VÀO SÂN TẬP':'VÀO TRẬN'
 for(const form of [$('createRoom'),$('joinRoom')])form.querySelector('button').disabled=roomRequest
}

function rememberCourt(){
 previousLocalCourt??={venue,width:settings.courtWidth}
}

function leaveOnline(){
 online.leave()
 useOnlineGdDefaults(product)
 roomRevision++
 roomRequest=peerConnected=hostReady=guestReady=false
 onlineStart=latestState=null
 finishLoading?.()
 resumeOnline()
 if(previousLocalCourt){
  venue=previousLocalCourt.venue
  settings.courtWidth=previousLocalCourt.width
  previousLocalCourt=null
 }
 $('courtWidth').value=String(settings.courtWidth)
 $('roomStatus').textContent=''
 stadiumUI()
}

$('roomCode').value=(inviteCode||'').trim().toUpperCase().slice(0,4)
for(const [form,role] of [['createRoom','host'],['joinRoom','guest']]){
 $(form).onsubmit=async e=>{
  e.preventDefault()
  if(roomRequest||online.code)return
  initAudio()
  $('roomStatus').textContent=''
  roomRequest=true;renderOnlineLobby()
  const revision=roomRevision
  try{
   if(role==='host'){analytics.trackRoomAttempt('create');await online.createRoom({hero:ids[0],venue,courtWidth:settings.courtWidth,analytics:analytics.wsHelloPayload()})}
   else{analytics.trackRoomAttempt('join');await online.joinRoom({code:$('roomCode').value,hero:ids[1],analytics:analytics.wsHelloPayload()})}
  }catch(error){
   if(revision!==roomRevision)return
   roomRequest=false;analytics.trackRoomError('ws_connect_failed');$('roomStatus').textContent=error.message;renderOnlineLobby()
  }
 }
}
$('leaveRoom').onclick=()=>{leaveOnline();selectUI()}
$('exitReconnect').onclick=home
$('invite').onclick=async()=>{
 const url=location.origin+'/?room='+online.code
 let copied=false
 try{await navigator.clipboard.writeText(url);copied=true}
 catch{
  const field=document.createElement('textarea')
  field.value=url;field.style.position='fixed';field.style.opacity='0'
  document.body.append(field);field.select()
  try{copied=document.execCommand('copy')}catch{}finally{field.remove()}
 }
 $('roomStatus').textContent=copied?'Đã sao chép liên kết':url
}

function seededRandom(seed){
 return ()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed/4294967296
 }
}

function clearControls(){
 mobileControls.reset();keys.clear();holds={}
 if(isGuest())sendGuestInput('cancel')
 else if(match){
  match.cancelInput(0)
  if(mode!=='online')match.cancelInput(1)
 }
}
function resetRemoteInput(){
 remoteDir=[0,0];remoteInputs.length=0;pendingBonus=0;lastSentDir=''
 match?.cancelInput(1)
}
function holdOnline(grace,title){
 reconnectUntil=performance.now()+grace
 $('reconnectTitle').textContent=title
 $('reconnectTime').textContent=Math.ceil(grace/1000)+' giây'
 $('reconnect').hidden=false
 accumulator=0;clearControls();resetRemoteInput()
}
function resumeOnline(){
 reconnectUntil=0;$('reconnect').hidden=true
 resetRemoteInput()
}

function applyLobby(state){
 ids=[state.hostHero,state.guestHero]
 hostReady=state.hostReady;guestReady=state.guestReady
 venue=state.venue;settings.courtWidth=state.courtWidth
 $('courtWidth').value=String(state.courtWidth)
 if(screen==='lobby'){stadiumUI();selectUI()}
}

function onOnline(msg){
 switch(msg.type){
  case 'error':
   roomRequest=false;$('roomStatus').textContent=msg.message;renderOnlineLobby()
   break
  case 'room_created': case 'room_joined':
   analytics.trackRoomSuccess(msg.role);useOnlineGdDefaults(true)
   rememberCourt()
   roomRequest=false;peerConnected=msg.type==='room_joined'
   $('roomStatus').textContent=''
   applyLobby(msg)
   break
  case 'peer_joined':
   peerConnected=true;ids[1]=msg.guestHero;selectUI()
   break
  case 'lobby_state':
   applyLobby(msg)
   break
  case 'rematch_status':
   if($('again')){$('again').textContent=(isGuest()?msg.guest:msg.host)?'ĐANG CHỜ ĐỐI THỦ…':'TÁI ĐẤU';$('again').disabled=!!(isGuest()?msg.guest:msg.host)}
   break
  case 'match_start':
   latestState=null;match=null;hostReady=guestReady=false;onlineStart=msg
   resetRemoteInput()
   venue=msg.venue;settings.courtWidth=msg.courtWidth
   void start()
   break
  case 'input':
   if(!isGuest()&&match&&!reconnectUntil&&flow.stage==='live'){
    const axis=value=>Number.isFinite(value)?clamp(value,-1,1):0
    remoteDir=[axis(msg.dx),axis(msg.dz)]
    if(msg.action==='cancel'){resetRemoteInput();break}
    if(remoteInputs.length<32 && (msg.action==='dash'||(['press','release'].includes(msg.action)&&[4,5,6].includes(msg.key)))){
     remoteInputs.push({action:msg.action,key:msg.key,dir:remoteDir,
      bonus:Number.isFinite(msg.rtt)?clamp(msg.rtt/2000,0,.055):0})
    }
   }
   break
  case 'snapshot':
   if(isGuest()&&msg.state){
    if(!match){latestState=msg.state;break}
    applyState(msg.state,true)
   }
   break
  case 'event':
   if(isGuest()&&match&&msg.state&&relayedEvents.has(msg.name)&&[0,1].includes(msg.player)){
    applyState(msg.state,false)
    event(msg.name,msg.player,msg.data)
    if(flow.stage==='pending')present(0)
   }
   break
  case 'flow_skip':
   if(starting)finishLoading?.()
   else if(match&&!reconnectUntil&&!isGuest()&&flow.stage==='celebration')present(0,true)
   break
  case 'peer_disconnected':
   peerConnected=false;holdOnline(msg.graceMs,'Đối thủ mất kết nối')
   break
  case 'connection_lost':
   holdOnline(msg.graceMs,'Đang kết nối lại')
   break
  case 'rejoined':
   peerConnected=msg.connected
   if(msg.connected){resumeOnline();if(match&&!isGuest())online.sendSnapshot(captureState())}
   else holdOnline(msg.graceMs,'Đối thủ mất kết nối')
   break
  case 'peer_reconnected':
   peerConnected=true;resumeOnline()
   if(match&&!isGuest())online.sendSnapshot(captureState())
   break
  case 'peer_left':
   if(!onlineStart&&online.role==='host'&&online.code){
    peerConnected=hostReady=guestReady=false;selectUI();break
   }
   home();$('roomStatus').textContent='Đối thủ đã rời phòng'
   break
  case 'room_closed':
   home();$('roomStatus').textContent=msg.reason==='timeout'?'Đã hết thời gian kết nối lại':'Phòng đã đóng'
   break
 }
}

function guestDirection(){
 const [x,z]=dirs()[0]
 return [-x,-z]
}
function sendGuestInput(action,key){
 const [dx,dz]=guestDirection(),stamp=dx+','+dz
 const now=performance.now()
 if(mobileDevice?!shouldSendDirection(lastSentDir,stamp,now-lastDirectionAt,action):!action&&lastSentDir===stamp)return
 if(online.sendInput({dx,dz,action,key,rtt:online.rtt})){lastSentDir=stamp;lastDirectionAt=now}
}

function applyGuestActions(){
 const p=match.p[1]
 for(const {action,key,dir,bonus} of remoteInputs){
  if(dir.some(Boolean))p.aim=dir
  if(action==='dash')match.dash(1,dir)
  else {
   pendingBonus=bonus
   match[action](1,key)
  }
 }
 remoteInputs.length=0
}

function captureState(){
 const {p,ball,holes,time,phase,server,set,rally,history,maxRally,wait}=match
 return {p:p.map(({h,pending,...player})=>player),ball,holes,time,phase,server,set,rally,history,maxRally,wait,
  flow:{stage:flow.stage,time:flow.time,winner:flow.winner,final:flow.final,reactionSeed:flow.reactionSeed},
  freeze,cinematic:cut?{i:cut.i,t:cut.t}:null}
}
function hostEvent(name,player,data){
 event(name,player,data)
 if(relayedEvents.has(name))online.sendEvent(name,player,data,captureState())
}

function applyState(state,syncFlow){
 const oldStage=flow.stage, reset=match.set!==state.set||match.phase==='point'&&state.phase==='serve'
 const sameShot=match.phase==='rally'&&state.phase==='rally'&&match.set===state.set&&match.rally===state.rally&&match.ball?.from===state.ball?.from
 const lastT=sameShot?match.ball?.t:0
 latestState=state;snapshotAt=performance.now()
 const {p,flow:hostFlow,freeze:hitStop,cinematic,...world}=state
 Object.assign(match,world)
 // Keep the immutable flight sample separate from the render-time extrapolation.
 if(state.ball)match.ball={...state.ball,t:Math.max(state.ball.t,lastT||0)}
 for(let i=0;i<2;i++){
  const fighter=match.p[i],{x,z}=fighter
  Object.assign(fighter,p[i])
  if(!reset){fighter.x=x;fighter.z=z}
 }
 if(cinemaStateValid(cinematic)){
  if(!cut||cut.i!==cinematic.i){
   keys.clear();lastSentDir='';if(settings.cinema&&settings.effects)setCinema(match.p[cinematic.i],cinematic.i,cinematic.t)
  }
  cut={i:cinematic.i,t:cinematic.t};match.presentationHold=true
 }else if(cut){cut=null;$('cinema').hidden=true;lastSentDir=''}
 if(!syncFlow)return
 const stage=hostFlow.stage==='pending'?'celebration':hostFlow.stage
 if(stage==='celebration'&&oldStage!=='celebration'){
  Object.assign(flow,hostFlow,{stage:'pending'})
  present(0)
 }
 Object.assign(flow,hostFlow,{stage})
 match.presentationHold=flow.stage!=='live'||!!cut
 if(flow.stage!==oldStage){
  if(flow.stage==='round')roundIntro()
  if(flow.stage==='start')banner('START!',FLOW_BALANCE.startBannerTime*1000)
  if(flow.stage==='live'){$('roundBanner').hidden=true;$('celebrationPrompt').hidden=true;lastSentDir=''}
  if(flow.stage==='result'){$('celebrationPrompt').hidden=true;result(flow.winner)}
 }
}

function renderGuest(dt,now){
 sendGuestInput()
 if(!latestState)return
 const [host,self]=match.p
 const [target,ownTarget]=latestState.p
 const smoothing=1-Math.exp(-dt*14)
 host.x+=(target.x-host.x)*smoothing;host.z+=(target.z-host.z)*smoothing
 // Rescue slide is simulated by the host; interpolate authoritative positions.
 if(!self.diving&&!self.lunging&&(now-snapshotAt)/1000>=latestState.freeze&&(!mobileDevice||((now-snapshotAt)/1000<=.15&&touchAllowed())))match.move(self,...guestDirection(),dt)
 const distance=Math.hypot(ownTarget.x-self.x,ownTarget.z-self.z)
 const moving=self.moving||self.dash>0
 const correction=distance>1.8?1:1-Math.exp(-dt*(moving?7:18))
 self.x+=(ownTarget.x-self.x)*correction;self.z+=(ownTarget.z-self.z)*correction
 const {ball:sample}=latestState,b=match.ball
 if(match.phase!=='rally'||!sample||!b)return
 const elapsed=clamp((now-snapshotAt)/1000-latestState.freeze,0,.12)
 const rate=sample.turn?.started?ULT_BALANCE.zephyrSpeed:1
 const limit=sample.turn&&!sample.turn.started?ULT_BALANCE.zephyrTurn:1
 b.t=clamp(Math.max(b.t,sample.t+elapsed*rate/sample.duration),0,limit)
 Object.assign(b,flightPosition(b,b.t))
}

$('modes').onclick=e=>{
 const b=e.target.closest('button')
 if(!b||b.dataset.mode===mode)return
 if(mode==='online')leaveOnline()
 openMode(b.dataset.mode)
};
async function loadingScreen(picks,pending){
 const el=$('loadingVs'),skip=$('skipLoading')
 el.querySelectorAll('.vs-side').forEach((side,i)=>{
  const img=side.querySelector('img')
  img.src=portraits[picks[i]]
  side.querySelector('b').textContent=i?(mode==='duo'||mode==='online'?'P2':'CPU'):'P1'
  side.querySelector('strong').textContent=heroes[picks[i]].name.toUpperCase()
  pending.push(img.decode())
 })
 const vista=new Image();vista.src='art/vista'+venue+'.webp';pending.push(vista.decode())
 const assetsDone=Promise.allSettled(pending)
 el.hidden=false
 playSfx(audio,'vs_loading',effectsLevel(),{noJitter:true})
 let timer,skipped=false
 await new Promise(resolve=>{
  finishLoading=()=>{skipped=true;resolve()}
  skip.onclick=()=>{skipped=true;if(mode==='online')online.skipFlow();resolve()}
  timer=setTimeout(resolve,FLOW_BALANCE.loadingDuration*1000)
 })
 clearTimeout(timer);finishLoading=null;skip.onclick=null
 if(!skipped&&mode!=='online')await Promise.race([assetsDone,new Promise(r=>setTimeout(r,1800))])
 el.hidden=true
}

let starting=false,pendingRematch=false
async function start(tutor=false){
 if(starting)return
 starting=true
 initAudio();stopVoice(true)
 const revision=roomRevision,session=onlineStart
 const picks=tutor===true?[2,0]:session?.picks||[...ids]
 primeVoices(audio,picks)
 const next=picks.map((id,i)=>heroModel(id,i))
 const pending=next.map(m=>m.userData.glbReady).filter(Boolean)
 modelResources.pause()
 if(tutor!==true)await loadingScreen(picks,pending)
 starting=false
 if(session&&revision!==roomRevision)return
 accumulator=snapshotTick=0
 loadVenue()
 resetShow()
 lesson=tutor===true?0:-1;lessonHits=0;freeze=0
 $('coach').hidden=lesson<0
 initAudio();closeModal()
 screen='game';updateHeader()
 const difficulty=$('difficulty').value
 const MatchType=tutor===true?TutorialMatch:RescueMatch
 match=new MatchType(picks,session?'duo':mode,difficulty,session?hostEvent:event,{
  width:settings.courtWidth,
  charge:session||product?undefined:getChargeConfig(),
  ai:product?serverAiProfiles[difficulty]:(settings.aiTuning[difficulty]||serverAiProfiles[difficulty]),
  rng:session?seededRandom(session.seed):undefined,
  hitBufferBonus:session?(i=>i===1?pendingBonus:0):undefined,
 })
 match.lesson=lesson>=0;analytics.onMatchInit({mode,submode:tutor===true?'tutorial':(mode==='training'?'practice':'match'),matchId:session?.matchId||null,heroId:picks[0],oppHeroId:picks[1],difficulty,venue,isRematch:pendingRematch});pendingRematch=false
 if(mode==='training'){match.server=1;match.p[0].rage=100}
 for(let i=0;i<2;i++){playLayer.remove(models[i]);models[i]=next[i];playLayer.add(models[i])}
 keys.clear();holds={}
 $('trainingMenu').hidden=true;$('mainMenu').hidden=true;$('lobby').hidden=true;$('hud').hidden=false
 if(lesson<0){flow.intro(match);roundIntro()}else {prepareLesson(0);updateHUD()}
 if(isGuest()&&latestState)applyState(latestState,true)
}
$('start').onclick=()=>{
 if(mode==='online'){online.updateLobby({ready:!(isGuest()?guestReady:hostReady)});return}
 start()
}
$('trainingGuide').onclick=()=>start(true)
function beginTutorial(){if(starting)return;if(mode==='online')leaveOnline();mode='training';start(true)}
let tutorialRing=null,coachState=''
function prepareLesson(n){
 lesson=n;analytics.trackTutorialStep(n,'start');coachState='';clearControls();match.prepare(n)
 if(!tutorialRing)tutorialRing=ring(playLayer,0,.18,0,1,0xffe267)
 const t=TARGETS[n];tutorialRing.visible=!!t
 if(t){tutorialRing.position.set(t.x,.18,t.z);tutorialRing.scale.setScalar(t.r);tutorialRing.material.color.setHex(0xffdf4b)}
 renderCoach()
}
function renderCoach(){
 const state=match.state, p=match.p[0], key=settings.bindings[0].map(keyLabel)
 const mood=state==='pass'?'success':state==='fail'?'fail':lesson===8?'celebrate':lesson===0?'welcome':p.chargeInput?'focus':'explain'
 const tag=lesson+'/'+state+'/'+mood+'/'+match.dashed;if(coachState===tag)return;coachState=tag
 let message=LESSONS[lesson][1]
 if(state==='position')message=lesson===7?'Mình sẽ tự nạp đầy nộ và đưa bạn vào vị trí nhé. Khi thi đấu, đánh cầu sẽ tích nộ.':'Để mình đưa bạn tới vị trí phù hợp nhé!'
 if(state==='feed')message=lesson===7?'Đang nạp nộ và đưa cầu sang. Chờ mình nhé!':'Quan sát cầu mình đang đưa sang nhé.'
 if(state==='dash')message='Tốt lắm! Đang lướt tới cầu…'
 if(state==='ready'&&lesson===6&&match.dashed)message='Đã tới vị trí! Bấm {j} để cứu cầu.'
 if(state==='flight')message='Cùng xem cầu rơi ở đâu nhé!'
 if(state==='pass')message=['','Đúng vị trí rồi!','Giao cầu qua lưới rồi!','Khéo lắm, cầu rơi sát lưới!','Hay quá, cầu rơi sâu cuối sân!','Cú đập chuẩn xác!','Cứu cầu thành công!','Tuyệt kỹ đổi hướng thành công!'][lesson]
 if(state==='fail')message=lesson===3?'Cầu đi sâu quá! Hãy chạm {j} nhanh hơn nhé.':lesson===4?'Cầu chưa tới cuối sân. Giữ {j} lâu hơn một chút nhé!':'Chưa đúng vòng vàng. Thử lại nhé!'
 const next=['dialog','pass','fail'].includes(state)
 if(mobileControls.enabled){renderMobileCoach($('coach'),{lesson,state,mood,dashed:match.dashed,title:LESSONS[lesson][0],message})}
 else {
 $('coach').classList.remove('mobile-coach');delete $('coach').dataset.coachPhase
 message=tutorialKeys(message,key)
 $('coach').innerHTML='<img class="coach-face" src="art/tutorial/'+mood+'.webp" alt="Lyra"><div class="coach-copy"><div class="coach-name">LYRA <span>· HUẤN LUYỆN VIÊN</span></div><div class="coach-title">'+LESSONS[lesson][0]+(lesson>0&&lesson<8?' · '+lesson+'/7':'')+'</div><p>'+message+'</p>'+(next?'<button id="coachNext">'+(state==='fail'?'Thử lại':lesson===8?'Bắt đầu thử thách':'Tiếp tục')+' · '+tutorialKey('Space')+'</button>':'')+'</div>'
 }
 if(next&&!mobileControls.enabled)$('coachNext').onclick=nextLesson
 if(tutorialRing&&TARGETS[lesson])tutorialRing.material.color.setHex(state==='pass'?0x63ffd1:state==='fail'?0xff857e:0xffdf4b)
}
function nextLesson(){
 if(!match||lesson<0||!['dialog','pass','fail'].includes(match.state))return
 if(lesson===8){beginGraduation();return}
 prepareLesson(match.state==='fail'?lesson:lesson+1)
}
function beginGraduation(){analytics.trackTutorialStep(7,'graduate');
 if(tutorialRing)tutorialRing.visible=false
 clearControls();resetShow();lesson=-1;$('coach').hidden=true;freeze=0;accumulator=0
 match=new GraduationMatch([2,0],event,{width:settings.courtWidth,charge:getChargeConfig()})
 notice('THỬ THÁCH CUỐI · THẮNG 3 PHA CẦU',2.3);updateHUD()
}
function finishTraining(){
 const done=match;if(!done?.completed||done.finishShown)return
 done.finishShown=true;clearControls();updateHUD();celebrate(.8)
 playSfx(audio,'victory',effectsLevel(),{noJitter:true})
 modal(mobileControls.enabled?mobileGraduationMarkup():'<div class="graduation-result"><img src="art/tutorial/celebrate.webp" alt="Lyra chúc mừng"><h2>CHÚC MỪNG!</h2><p>Bạn đã hoàn thành khóa huấn luyện!</p><strong>3 / 3 điểm thắng</strong><p class="graduation-note">Tự động về màn hình chính sau 5 giây.</p><button class="primary" id="graduationHome">VỀ MÀN HÌNH CHÍNH</button></div>')
 $('graduationHome').onclick=()=>home()
 setTimeout(()=>{if(match===done)home()},5000)
}
function guide(dt){match.advance(dt,dirs()[0]);renderCoach();return true}

function home(toPick=false){analytics.onLobbyReturn();mobileControls.reset();if(mode==='online')leaveOnline();resetShow();lesson=-1;if(tutorialRing)tutorialRing.visible=false;$('coach').hidden=true;screen='lobby';updateHeader();match=null;keys.clear();holds={};closeModal();$('lobby').hidden=false;$('hud').hidden=true;selected=0;lobbyPage='pick';selectUI();if(toPick===true)openMode(mode);else showMain()}
$('home').onclick=()=>{if(match&&match.phase!=='over')modal('<h2>Rời trận?</h2><p>Trận hiện tại sẽ kết thúc.</p><div class="modal-actions"><button id="leave">Về sảnh</button><button id="stay">Tiếp tục</button></div>');else return home();$('leave').onclick=home;$('stay').onclick=closeModal};
function updateHUD(){
 if(!match)return
 $('pingBadge').hidden=mode!=='online'
 $('pingBadge').textContent='Ping '+(online.rtt==null?'—':Math.round(online.rtt))+' ms'
 const p=match.p,training=mode==='training',serve=match.phase==='serve'
 const order=isGuest()?[1,0]:[0,1]
 if(!mobileDevice)for(const [slot,i] of order.entries()){
  const a=p[i],f=$('fighter'+slot),h=a.h,cpu=i===1&&mode!=='duo'&&mode!=='online'
  const k=settings.bindings[mode==='online'?0:i],local=localControls(i)
  const tag=lesson>=0&&i===1?'HLV':cpu?'CPU':'P'+(i+1)
  if(f.dataset.id!==String(a.id)){
   f.dataset.id=a.id;f.style.cssText=cssHero(h)
   const portrait=portraits[a.id]
   f.innerHTML=`<div class="rage-portrait"><img class="portrait-base" alt="" src="${portrait}"><img class="portrait-fill" alt="" src="${portrait}"></div>
   <div class="fighter-details"><div class="who"><strong>${h.name}</strong><small></small>
   <div class="fighter-status"><span class="dash-pill"></span><div class="bar stamina-bar" title="Thể lực"><i></i></div></div></div>
   <div class="rage-label"><span>Ultimate</span><b></b></div><div class="bar rage-bar"><i></i></div>
   <div class="keycaps">${['Đánh','Đập','Tuyệt Kỹ'].map(label=>'<div class="keycap"><kbd></kbd><small>'+label+'</small></div>').join('')}</div></div>`
  }
  const rage=clamp(a.rage,0,100),ready=rage>=100
  f.querySelector('small').textContent=tag
  f.style.setProperty('--rage',rage+'%')
  f.classList.toggle('charged',ready);f.classList.toggle('tired',a.stamina<SMASH_STAMINA_BALANCE.minStaminaToSmash)
  const caps=f.querySelector('.keycaps')
  caps.hidden=!local||mobileControls.enabled
  if(local){
   for(let j=0;j<3;j++){
    const node=caps.children[j],auto=j===2&&a.id===1
    node.firstChild.textContent=auto?'AUTO':keyLabel(k[j+4])
    node.classList.toggle('active',(!auto&&keys.has(k[j+4]))||(j===0&&serve&&match.server===i))
    node.classList.toggle('dim',j===1&&a.stamina<SMASH_STAMINA_BALANCE.minStaminaToSmash||j===2&&!ready)
    node.classList.toggle('ready',j===2&&ready)
   }
  }
  f.querySelector('.rage-label b').textContent=Math.floor(rage)+'%'
  const dash=f.querySelector('.dash-pill')
  dash.textContent=a.charges?'Lướt ✓':'Lướt '+(Math.ceil(a.recharge*10)/10).toFixed(1)+'s'
  dash.dataset.compact=a.charges?'✓':(Math.ceil(a.recharge*10)/10).toFixed(1)+'s'
  dash.title=dash.textContent
  f.querySelector('.stamina-bar i').style.width=a.stamina+'%'
 }
 const scoreState=scoreboardState(match,mode,isGuest());
 scoreboard.render(scoreState,settings.effects&&!tape.playing&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
 if(mobileControls.enabled)for(const [slot,player] of scoreState.players.entries()){const label=$('scoreName'+slot);if(label.textContent!==player.name)label.textContent=player.name;}
}
function modal(content){if(tape.playing)return;setMatchMenu(false);if(mode!=='online'&&match&&screen==='game'){pausedFromModal ||= !match.paused;match.paused=true}clearControls();$('modalContent').innerHTML=content
 if(flow.stage==='result'&&tape.clip.length>1&&content.includes('class="modal-actions"')&&!content.includes('id="leave"')){
 const btn=document.createElement('button');btn.textContent='Xem lại pha gần nhất';btn.onclick=beginReplay
 $('modalContent').querySelector('.modal-actions').append(btn)
 }
 $('modal').hidden=false}
function closeModal(){rebind=null;$('modal').hidden=true;if(match&&pausedFromModal)match.paused=false;pausedFromModal=false}
$('close').onclick=closeModal;
function pause(){if(mode==='online')return;if(tape.playing){endReplay();return}if(!match||match.phase==='over')return;if(!$('modal').hidden){closeModal();return}modal('<h2>Tạm dừng</h2><p>Trận đấu đã tạm dừng.</p><div class="modal-actions"><button id="resume" class="primary">Tiếp tục</button><button id="restart">Chơi lại</button></div>');$('resume').onclick=closeModal;$('restart').onclick=()=>{if(lesson>=0||match.challenge)start(true);else start()}}
$('pause').onclick=()=>{if(document.documentElement.classList.contains('sl-mobile')&&$('matchMenuToggle').getAttribute('aria-expanded')==='true'){setMatchMenu(false);return;}pause();};
function openGdHub(initial=0){
 if(product||tape.playing||starting)return
 const locked=mode==='online'&&screen!=='menu'
 modal('<div id="gdHubBody"></div>')
 mountGdHub($('gdHubBody'),{
  initial,locked,
  charge:root=>chargeSheet(root,{locked,onApply:data=>match?.setChargeConfig(data)}),
  sfx:sfxManager,voice:voiceManager,
 })
}
if($('gdHub'))$('gdHub').onclick=()=>openGdHub()
if($('feedback'))$('feedback').onclick=()=>window.open('https://forms.gle/xAQgrX1AkqW9BP12A','_blank','noopener,noreferrer')
$('help').onclick=()=>{
 if(tape.playing||starting)return
 if(mobileControls.enabled){modal(mobileHelpMarkup());$('beginTutorial').onclick=beginTutorial;return}
 modal('<h2>Ba nút · Tích lực</h2><button id="beginTutorial" class="primary">Học cùng Lyra</button><p>Nhấn nhanh để đánh bình thường, giữ trước khi cầu đến để gồng. Khi cầu vào tầm, vợt tự đánh một lần. J nhấn nhẹ để bỏ nhỏ dù đứng cuối sân; giữ vừa để cầu rơi giữa sân, giữ đầy để phông sâu. J đầy lực sau 0,75 giây; K (đập) đầy lực sau 0,9 giây theo cấu hình mặc định. Shift hủy gồng.</p><table><tr><th>Hành động</th><th>P1</th><th>P2</th></tr>'+labels.map((l,i)=>'<tr><td>'+l+'</td><td>'+keyLabel(settings.bindings[0][i])+'</td><td>'+keyLabel(settings.bindings[1][i])+'</td></tr>').join('')+'</table><p><b>Phông / Bỏ nhỏ</b>: lực thấp (tối đa 25%) sẽ bỏ nhỏ dù đứng xa lưới; gồng lực để phông sâu. <b>Tấn công</b>: Smash cầu cao, tạt nếu thấp. <b>Ultimate</b>: đánh trực tiếp khi đủ 100 nộ; không trừ nộ nếu hụt. Riêng Kael tự tung chiêu khi Smash hợp lệ ở 100 nộ; không cần bấm phím Ultimate. Nội tại kích hoạt tự động.</p><p>Shift lướt tối đa '+DASH_BALANCE.maxCharges+' lượt, hồi mỗi '+DASH_BALANCE.cooldown.toLocaleString('vi-VN')+' giây. Chọn sân ×1.35, ×1.45 hoặc ×1.5 ở sảnh. BO3, mỗi set 8 điểm.</p>')
 $('beginTutorial').onclick=beginTutorial
}
$('settings').onclick=()=>{if(tape.playing||starting)return;modal('<h2>Cài đặt</h2><label>Nhạc nền <input type="range" id="bgm" min="0" max="1" step=".01" value="'+settings.music+'"></label><label>Hiệu ứng âm thanh <input id="volume" type="range" min="0" max="1" step=".05" value="'+settings.volume+'"></label><label>Âm lượng khán đài <input id="stands" type="range" min="0" max="1" step=".05" value="'+settings.stands+'"></label><label>Hiệu ứng kỹ năng <input type="checkbox" id="effects" '+(settings.effects?'checked':'')+'></label><label>Chất lượng đồ họa <select id="quality"><option value="high">Cao</option><option value="low">Thấp</option></select></label><h3>Đổi phím</h3><p>Chọn ô và nhấn phím mới. Phím trùng sẽ được hoán đổi.</p><table><tr><th>Hành động</th><th>P1</th><th>P2</th></tr>'+labels.map((l,i)=>'<tr><td>'+l+'</td>'+[0,1].map(p=>'<td><button class="rebind" data-p="'+p+'" data-k="'+i+'">'+keyLabel(settings.bindings[p][i])+'</button></td>').join('')+'</tr>').join('')+'</table>');for(const [k,label] of Object.entries({softFlash:'Giảm chớp sáng (Soft/Dark Flash)',crowd:'Tiếng khán giả',cinema:'Ảnh cắt Ultimate (tạm dừng cầu)',replays:'Phát lại pha thắng ván'})){
 const row=document.createElement('label'),toggle=document.createElement('input')
 row.textContent=label;toggle.type='checkbox';toggle.checked=settings[k];row.append(toggle)
 $('modalContent').querySelector('h3').before(row)
 toggle.onchange=()=>{settings[k]=toggle.checked;if(k==='crowd'){syncAudioLevels();if(!toggle.checked)silence()}savePrefs()}
}
$('stands').oninput=e=>{settings.stands=audioLevel(e.target.value);syncAudioLevels();savePrefs()}
$('bgm').oninput=e=>setMusicLevel(e.target.value);$('quality').value=settings.quality;$('volume').oninput=e=>{settings.volume=audioLevel(e.target.value);syncAudioLevels();if(!settings.volume){silence();stopVoice(false);window.speechSynthesis?.cancel()}savePrefs()};$('effects').onchange=e=>{settings.effects=e.target.checked;savePrefs()};$('quality').onchange=e=>{settings.quality=e.target.value;applyQuality();savePrefs()};document.querySelectorAll('.rebind').forEach(b=>b.onclick=()=>{rebind=b;b.textContent='Nhấn phím…'})};
const aiFields=[
 ['reaction','Phản ứng (giây)',.01,1,'Thấp = nhanh'],['speed','Tốc độ di chuyển (×)',.01,1,'Cao = nhanh'],['error','Sai số phán đoán',.01,1,'Thấp = chính xác'],
 ['late','Tỷ lệ chậm nhịp (%)',.01,100,'Cao = dễ bị qua mặt'],['hit','Mốc bắt đầu đỡ (% đường bay)',.01,100,'Thấp = đỡ sớm'],
 ['smash','Ưu tiên đập cầu (%)',.01,100,'Khi cầu đủ cao và đủ thể lực'],['drop','Ưu tiên bỏ nhỏ (%)',.01,100,'Khi đối thủ lùi sâu'],['cross','Cầu chéo sân (%)',.01,100,'0 = đập thẳng'],
 ['charge','Mức tích lực tối đa (%)',.01,100,'Tùy thời gian đón cầu'],['dash','Mức dùng lướt (%)',.01,100,'Khi cần cứu cầu'],['ultimate','Ưu tiên Ultimate (%)',.01,100,'Khi đủ nộ']
];
function botTuning(){
 if(product)return
 const d=$('difficulty').value,profile=aiProfile(d,settings.aiTuning[d]);
 const name={easy:'Dễ',normal:'Thường',hard:'Khó'}[d];
 modal('<h2>Cân chỉnh AI · '+name+'</h2><p>Chỉnh riêng cho mỗi cấp độ, áp dụng từ trận tiếp theo. Các tỷ lệ là ưu tiên có điều kiện, không phải tỷ lệ trên toàn bộ số cú đánh.</p><div class="ai-tune">'+aiFields.map(([k,l,step,m,h])=>'<label><span>'+l+'<small>'+h+'</small></span><input type="range" id="ai-'+k+'" min="'+AI_LIMITS[k][0]+'" max="'+AI_LIMITS[k][1]+'" step="'+step+'" value="'+profile[k]+'"><output id="ai-out-'+k+'">'+(m===100?Math.round(profile[k]*m):profile[k].toFixed(2))+'</output></label>').join('')+'</div><div class="modal-actions"><button id="aiReset">Khôi phục mặc định</button><button id="aiSave" class="primary">Lưu thông số</button></div>');
 for(const [k,l,step,m] of aiFields){$('ai-'+k).oninput=e=>{$('ai-out-'+k).textContent=m===100?Math.round(+e.target.value*m):(+e.target.value).toFixed(2)}}
 $('aiReset').onclick=()=>{delete settings.aiTuning[d];savePrefs();botTuning()};
 $('aiSave').onclick=()=>{settings.aiTuning[d]=aiProfile(d,Object.fromEntries(aiFields.map(([k])=>[k,+$('ai-'+k).value])));savePrefs();closeModal()};
}
if($('botTuning'))$('botTuning').onclick=botTuning;analytics.setEnvironmentMeta({softwareRenderer:!!renderer.isSoftware,rttProvider:()=>mode==='online'?online.rtt:null});
function sfxManager(root){
 initAudio();
 const keys=Object.keys(SFX_SHEET);
 const rows=keys.map(k=>{
  const c=getSfxConfig(k);
  const current=c.customName||c.files[c.active]?.split('/').pop()||'';
  const opts=[
   `<option value="random"${c.mode==='random'?' selected':''}>Ngẫu nhiên (${c.files.length})</option>`,
   ...(c.mode==='streak'||k==='score_streak'?[`<option value="streak"${c.mode==='streak'?' selected':''}>Chuỗi 1→${c.files.length}</option>`]:[]),
   ...c.files.map((f,i)=>`<option value="fixed:${i}"${c.mode==='fixed'&&c.active===i?' selected':''}>Variant ${String.fromCharCode(65+i)} (${f.split('/').pop().replace(/^.*_([a-z0-9]+)\.wav$/i,'$1')})</option>`)
  ].join('');
  return `<div class="sfx-row${c.customName?' custom':''}" data-key="${k}">
   <div><b>${c.label}</b><small title="${current}">${c.customName?'[Tùy chỉnh] '+c.customName:current}</small></div>
   <button type="button" class="sfx-play">▶ Nghe</button>
   <select class="sfx-mode">${opts}</select>
   <input type="range" class="sfx-vol" min="0" max="1.5" step="0.05" value="${c.volume}" title="Âm lượng">
   <div><button type="button" class="sfx-swap">Thay file</button><input type="file" class="sfx-file" accept="audio/*" hidden></div>
  </div>`;
 }).join('');
 root.innerHTML=`<h3>Bảng Quản Lý & Test SFX</h3><p>Nghe thử từng âm thanh, khóa chọn <b>Variant A / B / C</b> hoặc <b>Thay file</b> (.wav/.mp3/.ogg) từ máy để test trực tiếp trong trận. File gốc nằm tại <code>dist/sfx-sheet.mjs</code>.</p><div class="sfx-grid">${rows}</div><div class="modal-actions"><button id="sfxCopy" type="button">Copy cấu hình JSON</button><button id="sfxReset" type="button">Khôi phục mặc định</button><button id="sfxDone" type="button" class="primary">Xong</button></div>`;
 root.querySelectorAll('.sfx-row').forEach(row=>{
  const k=row.dataset.key,sel=row.querySelector('.sfx-mode'),vol=row.querySelector('.sfx-vol'),fileIn=row.querySelector('.sfx-file'),sub=row.querySelector('small');
  let streakDemo=0;
  row.querySelector('.sfx-play').onclick=()=>{
   initAudio();
   const c=getSfxConfig(k);
   if(k==='cheer'&&!c.customName&&c.mode==='random'){react(2,settings,true,audio);return}
   if(c.mode==='streak'){streakDemo=(streakDemo%c.files.length)+1;playSfx(audio,k,effectsLevel(),{streak:streakDemo,noJitter:true})}
   else playSfx(audio,k,effectsLevel(),{noJitter:true});
  };
  sel.onchange=()=>{
   clearCustomSfx(k);row.classList.remove('custom');
   if(sel.value==='random')setSfxOverride(k,{mode:'random'});
   else if(sel.value==='streak')setSfxOverride(k,{mode:'streak'});
   else {const idx=+sel.value.split(':')[1];setSfxOverride(k,{mode:'fixed',active:idx})}
   const c=getSfxConfig(k);sub.textContent=c.files[c.active]?.split('/').pop()||'';
   initAudio();playSfx(audio,k,effectsLevel(),{noJitter:true});
  };
  vol.oninput=()=>{setSfxOverride(k,{volume:+vol.value})};
  row.querySelector('.sfx-swap').onclick=()=>fileIn.click();
  fileIn.onchange=async()=>{
   const file=fileIn.files?.[0];if(!file)return;
   initAudio();
   try{
    await swapSfxFile(audio,k,file);
    row.classList.add('custom');sub.textContent='[Tùy chỉnh] '+file.name;
    playSfx(audio,k,effectsLevel(),{noJitter:true});
   }catch(err){alert('Không đọc được file âm thanh: '+err.message)}
  };
 });
 $('sfxCopy').onclick=async()=>{
  const text=exportSfxOverrides();
  try{await navigator.clipboard.writeText(text);$('sfxCopy').textContent='Đã copy JSON ✓';setTimeout(()=>{if($('sfxCopy'))$('sfxCopy').textContent='Copy cấu hình JSON'},1600)}
  catch{prompt('Copy cấu hình SFX:',text)}
 };
 $('sfxReset').onclick=()=>{resetSfxOverrides();sfxManager(root)};
 $('sfxDone').onclick=closeModal;
}
let voiceTab=0;
function voiceManager(root){
 initAudio();
 const rules=getVoiceRules();
 const hk=VOICE_HEROES[voiceTab];
 const tabs=heroes.map((h,i)=>`<button type="button" class="${i===voiceTab?'on':''}" data-tab="${i}">${h.name}</button>`).join('');
 const eventKeys=Object.keys(VOICE_LABELS);
 const rows=eventKeys.map(ek=>{
  const c=getVoiceEntry(hk,ek);
  const current=c.customName||c.files[c.active]?.split('/').pop()||'';
  const opts=[
   ...(c.files.length>1?[`<option value="random"${c.mode==='random'?' selected':''}>Ngẫu nhiên (${c.files.length})</option>`]:[]),
   ...c.files.map((f,i)=>`<option value="fixed:${i}"${c.mode==='fixed'&&c.active===i?' selected':''}>${c.files.length>1?'Bản '+(i===0?'chính':'Alt'):'Mặc định'} (${f.split('/').pop()})</option>`)
  ].join('');
  return `<div class="sfx-row voice-row${c.customName?' custom':''}" data-ev="${ek}">
   <input type="checkbox" class="v-on" ${c.enabled?'checked':''} title="Bật/tắt câu này">
   <div><b>${VOICE_LABELS[ek]}</b><small title="${current}">${c.customName?'[Tùy chỉnh] '+c.customName:current}</small></div>
   <button type="button" class="sfx-play">▶ Nghe</button>
   <select class="sfx-mode">${opts}</select>
   <input type="range" class="sfx-vol" min="0" max="1.5" step="0.05" value="${c.volume}" title="Âm lượng">
   <div><button type="button" class="sfx-swap">Thay file</button><input type="file" class="sfx-file" accept="audio/*" hidden></div>
  </div>`;
 }).join('');
 root.innerHTML=`<h3>Bảng Quản Lý & Test Voiceline</h3>
  <p>Chỉnh quy tắc tránh đè thoại, nghe thử từng tướng, chọn bản chính/Alt hoặc <b>Thay file</b> trực tiếp. File gốc: <code>dist/voice-sheet.mjs</code>.</p>
  <div class="voice-rules">
   <label>Bật Voiceline <input type="checkbox" id="vrEnabled" ${rules.enabled?'checked':''}></label>
   <label>Thua CPU phát Lose <input type="checkbox" id="vrLose" ${rules.playLoseOnCpuWin?'checked':''}></label>
   <label>Hạ BGM khi nói <input type="number" id="vrDuck" min="0.15" max="1" step="0.05" value="${rules.bgmDucking}"></label>
   <label>CD Smash (s) <input type="number" id="vrSmashCd" min="0" max="15" step="0.5" value="${rules.smashCooldown}"></label>
   <label>CD Score (s) <input type="number" id="vrScoreCd" min="0" max="20" step="0.5" value="${rules.scoreCooldown}"></label>
   <label>Tỉ lệ Score (0-1) <input type="number" id="vrScoreCh" min="0" max="1" step="0.05" value="${rules.scoreChance}"></label>
  </div>
  <div class="voice-tabs">${tabs}</div>
  <div class="sfx-grid">${rows}</div>
  <div class="modal-actions"><button id="vCopy" type="button">Copy cấu hình JSON</button><button id="vReset" type="button">Khôi phục mặc định</button><button id="vDone" type="button" class="primary">Xong</button></div>`;
 $('vrEnabled').onchange=e=>setVoiceRule({enabled:e.target.checked});
 $('vrLose').onchange=e=>setVoiceRule({playLoseOnCpuWin:e.target.checked});
 $('vrDuck').onchange=e=>setVoiceRule({bgmDucking:clamp(+e.target.value,.15,1)});
 $('vrSmashCd').onchange=e=>setVoiceRule({smashCooldown:Math.max(0,+e.target.value)});
 $('vrScoreCd').onchange=e=>setVoiceRule({scoreCooldown:Math.max(0,+e.target.value)});
 $('vrScoreCh').onchange=e=>setVoiceRule({scoreChance:clamp(+e.target.value,0,1)});
 root.querySelectorAll('.voice-tabs button').forEach(b=>b.onclick=()=>{voiceTab=+b.dataset.tab;voiceManager(root)});
 root.querySelectorAll('.voice-row').forEach(row=>{
  const ek=row.dataset.ev,on=row.querySelector('.v-on'),sel=row.querySelector('.sfx-mode'),vol=row.querySelector('.sfx-vol'),fileIn=row.querySelector('.sfx-file'),sub=row.querySelector('small');
  on.onchange=()=>setVoiceEntry(hk,ek,{enabled:on.checked});
  row.querySelector('.sfx-play').onclick=()=>{initAudio();playVoice(audio,hk,ek,effectsLevel(),{preview:true})};
  sel.onchange=()=>{
   clearCustomVoice(hk,ek);row.classList.remove('custom');
   if(sel.value==='random')setVoiceEntry(hk,ek,{mode:'random'});
   else setVoiceEntry(hk,ek,{mode:'fixed',active:+sel.value.split(':')[1]});
   const c=getVoiceEntry(hk,ek);sub.textContent=c.files[c.active]?.split('/').pop()||'';
   initAudio();playVoice(audio,hk,ek,effectsLevel(),{preview:true});
  };
  vol.oninput=()=>setVoiceEntry(hk,ek,{volume:+vol.value});
  row.querySelector('.sfx-swap').onclick=()=>fileIn.click();
  fileIn.onchange=async()=>{
   const file=fileIn.files?.[0];if(!file)return;
   initAudio();
   try{
    await swapVoiceFile(audio,hk,ek,file);
    row.classList.add('custom');sub.textContent='[Tùy chỉnh] '+file.name;
    playVoice(audio,hk,ek,effectsLevel(),{preview:true});
   }catch(err){alert('Không đọc được file âm thanh: '+err.message)}
  };
 });
 $('vCopy').onclick=async()=>{
  const text=exportVoiceOverrides();
  try{await navigator.clipboard.writeText(text);$('vCopy').textContent='Đã copy JSON ✓';setTimeout(()=>{if($('vCopy'))$('vCopy').textContent='Copy cấu hình JSON'},1600)}
  catch{prompt('Copy cấu hình Voiceline:',text)}
 };
 $('vReset').onclick=()=>{resetVoiceOverrides();voiceManager(root)};
 $('vDone').onclick=closeModal;
}
let rebind=null;function savePrefs(){try{localStorage.setItem('shuttlePrefs',JSON.stringify({...settings,courtWidth:previousLocalCourt?.width??settings.courtWidth}))}catch{}}
function applyQuality(){renderer.setPixelRatio(renderer.isSoftware?.8:settings.quality==='low'?1:Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=settings.quality==='high';resize(true)}
applyQuality();
function result(i){
 if(!match||match.phase!=='over')return
 const p=match.p,h=p[i].h,won=mode==='duo'||i===localSlot()
 modal('<div class="result-layout"><section class="result-stage"><h2>'+ (won?'CHIẾN THẮNG!':'THẤT BẠI')+'</h2><p>'+h.name+' · '+h.title+'</p><div id="winnerPreview" class="hero-preview" tabindex="0" aria-label="Xoay nhân vật chiến thắng"></div></section><section class="result-summary"><h2>KẾT QUẢ TRẬN</h2><div class="result-score"><img src="'+portraits[p[0].id]+'" alt="'+p[0].h.name+'"><strong>'+p[0].sets+' – '+p[1].sets+'</strong><img src="'+portraits[p[1].id]+'" alt="'+p[1].h.name+'"></div><table><tr><th>'+p[0].h.name+'</th><th>Set</th><th>'+p[1].h.name+'</th></tr>'+match.history.map((r,j)=>'<tr><td>'+r[0]+'</td><td>Set '+(j+1)+'</td><td>'+r[1]+'</td></tr>').join('')+'</table><details><summary>Thống kê · Rally dài nhất '+match.maxRally+'</summary><table>'+[['hits','Đánh thành công'],['perfect','Perfect'],['smash','Smash'],['ult','Ultimate'],['points','Điểm']].map(([k,l])=>'<tr><td>'+p[0].stats[k]+'</td><td>'+l+'</td><td>'+p[1].stats[k]+'</td></tr>').join('')+'</table></details><div class="modal-actions"><button id="again" class="primary">TÁI ĐẤU</button><button id="back">Đổi tướng</button><button id="toMenu">Về menu</button></div></section></div>')
 showPreview($('winnerPreview'),p[i].id,true)
 $('again').onclick=()=>{analytics.trackRematchClick(mode);if(mode==='online'){if(online.send('rematch')){$('again').textContent='ĐANG CHỜ ĐỐI THỦ…';$('again').disabled=true}}else {pendingRematch=true;start()}}
 $('back').onclick=()=>home(true);$('toMenu').onclick=()=>home()
 sound(660,.45,'triangle',1320)
}
addEventListener('keydown',e=>{if(starting){if((e.code==='Escape'||e.code==='Space')&&!$('loadingVs').hidden){e.preventDefault();if(!e.repeat)$('skipLoading').click()}return}if(rebind&&!$('modal').hidden){if(e.code.startsWith('Shift'))return;e.preventDefault();if(e.code==='Escape'){rebind.textContent=keyLabel(settings.bindings[+rebind.dataset.p][+rebind.dataset.k]);rebind=null;return}let p=+rebind.dataset.p,k=+rebind.dataset.k,old=settings.bindings[p][k];for(let j=0;j<2;j++)for(let a=0;a<7;a++)if(settings.bindings[j][a]===e.code)settings.bindings[j][a]=old;settings.bindings[p][k]=e.code;savePrefs();introKeys();rebind=null;document.querySelectorAll('.rebind').forEach(b=>b.textContent=keyLabel(settings.bindings[+b.dataset.p][+b.dataset.k]));return}
if(tape.playing){e.preventDefault();if(!e.repeat&&(e.code==='Escape'||e.code==='Space'))endReplay();return}
if(e.code==='Escape'){e.preventDefault();if(!$('modal').hidden)closeModal();else if(screen==='lobby')$('menuBack').click();else pause();return}if(!match||match.paused||reconnectUntil||!$('modal').hidden)return;
if(flow.stage==='celebration'&&e.code==='Space'){e.preventDefault();if(!e.repeat){if(mode==='online')online.skipFlow();if(!isGuest())present(0,true)};return}
if(flow.stage!=='live')return;
if(lesson>=0&&e.code==='Space'){e.preventDefault();if(!e.repeat&&!cut)nextLesson();return}
if(e.code.startsWith('Shift')){
 const i=mode==='duo'&&e.code==='ShiftRight'?1:0
 if(!e.repeat&&!cut){if(isGuest())sendGuestInput('dash');else match.dash(i,dirs()[i])}
 return
}
for(let i=0;i<2;i++){if(i===1&&mode!=='duo')continue;let k=settings.bindings[i].indexOf(e.code);if(k<0)continue;e.preventDefault();keys.add(e.code);if(e.repeat||cut)return;if(k>=4){let d=dirs()[i];if(isGuest())sendGuestInput('press',k);else{if(d.some(Boolean))match.p[i].aim=d;match.press(i,k)}}}
});
addEventListener('keyup',e=>{keys.delete(e.code);if(!match||match.paused||cut||tape.playing||flow.stage!=='live')return;for(let i=0;i<2;i++){if(i===1&&mode!=='duo')continue;const k=settings.bindings[i].indexOf(e.code);if(k===4||k===5){if(isGuest())sendGuestInput('release',k);else match.release(i,k)}}});
addEventListener('blur',()=>{clearControls();if(tape.playing)endReplay();if(match&&!match.paused&&match.phase!=='over')pause()});
function directionFor(k){return [+keys.has(k[3])- +keys.has(k[1]),+keys.has(k[2])- +keys.has(k[0])]}
let touchDirection=[0,0]
function dirs(){const d=settings.bindings.map(directionFor);if(touchDirection.some(Boolean))d[0]=touchDirection.slice();return d}
const touchAllowed=()=> $('matchMenuToggle').getAttribute('aria-expanded')!=='true'&&!!match&&screen==='game'&&mode!=='duo'&&!starting&&!match.paused&&!cut&&!tape.playing&&!reconnectUntil&&$('modal').hidden&&flow.stage==='live'&&['serve','rally'].includes(match.phase)
const touchKey={clear:4,smash:5,ult:6};let touchClearHeld=false
const mobileControls=mountMobileControls({
 move:dir=>{touchDirection=dir;if(mobileDevice&&match&&isGuest()&&touchAllowed())sendGuestInput()},
 press:action=>{
  if(!touchAllowed())return
  if(action==='dash'){if(isGuest())sendGuestInput('dash');else match.dash(0,dirs()[0]);return}
  if(action==='clear')touchClearHeld=true
  const k=touchKey[action],d=dirs()[0]
  if(isGuest())sendGuestInput('press',k)
  else{if(d.some(Boolean))match.p[0].aim=d;match.press(0,k)}
 },
 release:action=>{if(action==='clear')touchClearHeld=false;if(!touchAllowed()||!['clear','smash'].includes(action))return;const k=touchKey[action];if(isGuest())sendGuestInput('release',k);else match.release(0,k)},
 cancel:()=>{touchClearHeld=false;if(!match)return;if(isGuest())sendGuestInput('cancel');else match.cancelInput(0)},
 advance:()=>{if(mobileControls.enabled&&mobileTutorialAdvance(lesson,match?.state)){if(tutorialAdvanceAllowed())nextLesson();return}if(match&&flow.stage==='celebration'){if(mode==='online')online.skipFlow();if(!isGuest())present(0,true)}}
})
const mobileHud=mobileControls.enabled?mountHudLayout(document,window):null;
function tutorialAdvanceAllowed(){return !!match&&screen==='game'&&lesson>=0&&!starting&&!match.paused&&!cut&&!tape.playing&&!reconnectUntil&&$('modal').hidden&&$('matchMenuToggle').getAttribute('aria-expanded')!=='true'&&flow.stage==='live'&&!!mobileTutorialAdvance(lesson,match.state)}
function syncMobile(){
 const p=match?.p[localSlot()],tutorialLabel=mobileTutorialAdvance(lesson,match?.state),tutorialNext=tutorialAdvanceAllowed()
 mobileControls.sync({matchActive:!!match&&screen==='game',matchVisible:!!match&&screen==='game'&&mode!=='duo'&&$('modal').hidden&&!reconnectUntil&&!tape.playing,
 canPlay:touchAllowed()&&!tutorialLabel,canAdvance:tutorialNext||!!match&&flow.stage==='celebration'&&!match.paused&&!cut&&$('matchMenuToggle').getAttribute('aria-expanded')!=='true',tutorialAdvanceLabel:tutorialNext?tutorialLabel:null,rage:p?.rage,charges:p?.charges,dashMax:DASH_BALANCE.maxCharges,recharge:p?.recharge,dashCooldown:DASH_BALANCE.cooldown,auto:p?.id===1,chargeKey:p?.chargeInput?.key,chargePower:attackCharge(p,match?.phase),highlight:mobileTutorialAction(lesson,match?.state,match?.dashed)})
}
if(!inviteCode&&(product||!new URLSearchParams(location.search).has('art-review')&&!new URLSearchParams(location.search).has('defense-review')&&!new URLSearchParams(location.search).has('dive-review')))showMain();else {$('mainMenu').hidden=true;selectUI();}let last=performance.now(),hudTick=0;
document.addEventListener('sl-initial-ready',scheduleWarm);document.addEventListener('visibilitychange',scheduleWarm);
const chargeNodes=[0,1].map(i=>$('charge'+i)),chargeProjection=V(0,0,0),chargeTop=V(0,0,0);
function updateChargeHUD(){
 let cameraReady=false;
 if(!mobileDevice){camera.updateMatrixWorld();cameraReady=true;}
 for(let i=0;i<2;i++){
  const el=chargeNodes[i],p=match?.p[i],power=attackCharge(p,match?.phase);
  const show=power!==null&&screen==='game'&&match.phase==='rally'&&!match.paused&&!cut&&!tape.playing;
  el.hidden=!show;if(!show)continue;
  if(!cameraReady){camera.updateMatrixWorld();cameraReady=true;}
  el.classList.toggle('max',power===1);el.classList.toggle('soft',!!settings.softFlash);
  el.style.setProperty('--progress',(power*ATTACK_ARC_DEGREES)+'deg');
  el.style.setProperty('--charge-color',hex(p.h.color));
  const height=models[i]?.userData.glb?.root.visible?(p.id===3?1.76:1.68):1.75;
  chargeProjection.set(p.x,height*(mobileControls.enabled?1.12:1),p.z).project(camera);
  chargeTop.set(p.x,0,p.z).project(camera);
  let size=Math.max(48,Math.min(112,Math.abs(chargeTop.y-chargeProjection.y)*innerHeight*.48));
  if(mobileHud&&i===localSlot()){
   const c=HUD_CONFIG.controls[7],r=mobileHud.safe();
   if(r?.width){
    const point=v=>({x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2});
    const b=mobileChargeBounds(point(chargeProjection),point(chargeTop),r,c.s/100);
    el.classList.add('mobile-attached');el.style.width=b.size+'px';el.style.height=b.size+'px';el.style.opacity=c.o/100;el.style.left=b.x+'px';el.style.top=b.y+'px';continue;
   }
  }
  el.classList.remove('mobile-attached');el.style.opacity='';
  el.style.width=size+'px';el.style.height=size+'px';
  el.style.left=Math.min(innerWidth-size*.52,(chargeProjection.x+1)*innerWidth/2+size*.28)+'px';
  el.style.top=((1-chargeProjection.y)*innerHeight/2+size*.66)+'px';
 }
}
function frame(now,manualDt=null){if(manualDt==null)requestAnimationFrame(frame);let dt=manualDt??Math.min(.05,(now-last)/1000);last=now;drawPreview(now);if(mobileControls.enabled)syncMobile();
if(reconnectUntil){
 $('reconnectTime').textContent=Math.max(0,Math.ceil((reconnectUntil-now)/1000))+' giây'
 return
}
if(!match){if(camera.zoom!==1){camera.zoom=1;camera.updateProjectionMatrix()}chargeNodes.forEach(el=>el.hidden=true);return}
serviceZone.visible=match.phase==='serve'&&!tape.playing
serviceZone.position.z=match.server?-4:4
const focusZoom=targetCameraZoom();
if(camera.zoom!==focusZoom){camera.zoom=focusZoom;camera.updateProjectionMatrix()}
const showing=showFrame(dt,now)
if(!showing){
 const frozen=freeze>0
 freeze=Math.max(0,freeze-dt)
 if(isGuest())renderGuest(dt,now)
 else if(!frozen){
  accumulator=Math.min(accumulator+dt,STEP*4)
  const input=qaDriver?qaDriver():dirs()
  if(mode==='online')input[1]=remoteDir
  while(accumulator>=STEP&&!cut&&freeze<=0&&flow.stage==='live'){
   accumulator-=STEP
   if(mode==='online')applyGuestActions()
   if(!isGuest()&&match.phase==='rally'&&match.ball){for(let pi=0;pi<2;pi++){if(pi===1&&mode!=='duo')continue;const held=keys.has(settings.bindings[pi][4])||(pi===0&&touchClearHeld);if(held&&match.ball.from!==pi&&!match.p[pi].chargeInput&&!match.p[pi].pending&&match.p[pi].recovery<=0){const d=input[pi];if(d?.some(Boolean))match.p[pi].aim=d;match.press(pi,4)}}}
   if(mode==='training'&&lesson<0&&!match.challenge)match.p[0].rage=Math.min(100,match.p[0].rage+STEP*12)
   if(lesson<0||!guide(STEP))match.update(STEP,match.review?diveReviewInput(match,STEP,input):input)
   if(match.challenge&&match.completed){finishTraining();break}
   if(mode==='online'&&!match.p[1].chargeInput)pendingBonus=0
   if(!cut&&mode!=='training'&&mode!=='online'&&match.phase==='rally')tape.record(match)
  }
 }
 models.forEach((_,i)=>updateHero(i,frozen||freeze>0?0:dt,match.time))
 renderBall()
}else accumulator=0
if(!match.paused&&!cut){
 const live=!tape.playing&&flow.stage==='live'&&match.phase==='rally'
 dashFeel.frame(freeze>0?0:dt,models,match.p,settings.effects,live)
 smashFeel.frame(dt,models,match.p,settings.effects,live,smashWind,settings.softFlash)
}
if(mode==='online'&&!isGuest()){
 snapshotTick+=dt
 if(snapshotTick>=.033){snapshotTick%=.033;if(!mobileDevice||(online.socket?.readyState===WebSocket.OPEN&&online.socket.bufferedAmount<32768))online.sendSnapshot(captureState())}
}
hudTick+=dt
if(hudTick>.06){updateHUD();hudTick=0}
if(!match?.paused&&!cut){for(let i=fx.length-1;i>=0;i--){let f=fx[i];f.life-=dt;if(f.life<=0){playLayer.remove(f.m);if(f.v&&particlePool.length<128)particlePool.push(f);else f.m.material.dispose();if(f.ring)f.m.geometry.dispose();fx[i]=fx[fx.length-1];fx.pop();continue}f.m.material.opacity=(f.opacity??1)*f.life/f.max;if(f.slash){f.m.rotation.z+=dt*f.spin;f.m.scale.addScalar(dt*1.8)}else if(f.ring)f.m.scale.addScalar(dt*(f.grow??3));else{f.m.position.addScaledVector(f.v,dt);f.v.y-=dt*4}}}
if(!tape.playing&&!['celebration','result'].includes(flow.stage)){
shake=Math.max(0,shake-dt*2.8);zoom=Math.max(0,zoom-dt)
const target=camTarget.copy(defaultCam)
if(screen==='lobby')target.set(5,10,15.4)
else if(settings.effects&&zoom>0)target.multiplyScalar(1-.04*zoom/.5)
const amp=settings.effects&&shake>0?shake*shake:0
const sx=amp?Math.sin(now*.072)*amp*.22:0
const sy=amp?Math.cos(now*.095)*amp*.15:0
if(renderer.isSoftware){
 camera.position.copy(defaultCam)
 renderer.domElement.style.transform=''
}else{
 camBase.lerp(target,dt?1-Math.exp(-dt*9):.09)
 camera.position.copy(camBase)
}
playLayer.position.set(sx,sy,0)
camera.lookAt(0,.1,cameraLookZ())
const v=$('vista')
if(v&&!v.hidden)v.style.transform=''
}else playLayer.position.set(0,0,0)
$('message').textContent=!cut&&!tape.playing&&now<noticeUntil?notices:''
if(!match.paused)stadium.update(now/1000,dt)
if(!tape.playing)drawCraters();renderer.render(scene,camera);updateChargeHUD();if(!tape.playing)renderFlash()
}
// Cinematic-only elemental geometry. Never affects shuttle physics.
const ultimateLayers=heroes.map((h,id)=>{
 const group=new T.Group();scene.add(group);group.visible=false
 const solid=new T.MeshBasicMaterial({color:h.color,transparent:true,opacity:.92})
 const bright=new T.MeshBasicMaterial({color:0xfff4d3,transparent:true,opacity:.82})
 const faint=new T.MeshBasicMaterial({color:h.color,transparent:true,opacity:.28,depthWrite:false})
 function arc(radius,start,span,tube,material,y=0){
  const m=mesh(group,new T.TorusGeometry(radius,tube,6,48,span),material,0,y,0);m.rotation.z=start;return m
 }
 if(id===0){
  for(let j=0;j<9;j++){
   let a=j*2*Math.PI/9,crystal=mesh(group,cone,j%3?solid:bright,Math.sin(a)*1.35,Math.cos(a)*1.35,0,.13,.76,.13);crystal.rotation.z=-a
   let outer=mesh(group,cone,faint,Math.sin(a)*1.47,Math.cos(a)*1.47,-.10,.17,1.05,.17);outer.rotation.z=-a
  }
  arc(1.12,0,Math.PI*2,.019,faint)
 }else if(id===1){
  for(let j=0;j<7;j++){
   const a=j*Math.PI/7
   arc(1.50-j*.055,a+.49,1.15,.055-j*.003,j%2?solid:bright)
  }
  for(let j=0;j<15;j++){
   const a=j*.41,r=1.18+.35*Math.sin(j*1.6)
   const flame=mesh(group,cone,j%3?solid:bright,Math.cos(a)*r,Math.sin(a)*r,0,.13,.61,.13);flame.rotation.z=a-.68
  }
 }else if(id===2){
  for(let j=0;j<5;j++){
   const o=arc(.83+j*.15,j*1.4,Math.PI*1.47,j%2?.025:.047,j%2?bright:solid);o.rotation.x=.37+j*.1;o.rotation.y=j*.37
  }
  for(let j=0;j<8;j++){const a=j*.8,m=mesh(group,cone,bright,Math.cos(a)*1.4,Math.sin(a)*1.4,0,.035,.42,.035);m.rotation.z=a}
 }else if(id===3){
  for(let j=0;j<11;j++){
   const a=j*.57,r=1.28+.22*Math.sin(j)
   const m=mesh(group,ico,mat(j%2?0x6e604e:0xa18457,.2,.77),Math.cos(a)*r,Math.sin(a)*r,0,.18+.055*(j%3),.22+.047*(j%4),.2);m.rotation.set(a,a*.7,a*.8)
   mesh(group,ico,bright,m.position.x+.11,m.position.y+.03,.18,.04,.08,.04)
  }
  for(let j=0;j<3;j++)arc(1.15+j*.18,j*1.42,1.55,.032,solid)
 }else{
  for(let j=0;j<7;j++){
   let a=j*Math.PI*2/7
   let prev=V(Math.cos(a)*1.04,Math.sin(a)*1.04,.06)
   for(let k=1;k<=4;k++){
    const r=1.04+k*.18,b=a+(k%2?.16:-.08)
    const next=V(Math.cos(b)*r,Math.sin(b)*r,.06)
    beam(group,prev,next,k%2?.022:.035,k%2?bright:solid);prev=next
   }
  }
  arc(1.23,.4,4.7,.022,faint)
 }
 return group
})
function stageUltimate(){
 const p=match.p[cut.i],side=cut.i?1:-1
 const f=Math.sin(Math.PI*cut.t/.68)
 sigil.visible=true;sigil.position.set(p.x,1.24,p.z-side*.68)
 sigil.children.forEach((m,j)=>{
  const a=j*Math.PI/9+cut.t*(p.id===2?4:1.7),r=1.04+f*.32
  m.position.set(Math.cos(a)*r,Math.sin(a)*r,0)
  m.rotation.z=a+(p.id===2?0:Math.PI/2);m.scale.y=.09+f*(j%2?.22:.09)
  m.material.color.setHex(j%3?p.h.color:0xffe0a0)
  m.geometry=[cone,ico,cone,boxgeo,cyl][p.id]
  m.scale.x=m.scale.z=[.075,.11,.046,.16,.021][p.id]
  if(p.id===0){m.rotation.z=a-Math.PI/2;m.scale.y*=1.65}
  if(p.id===1){m.rotation.z=.26*Math.sin(a);m.position.y+=cut.t*.67;m.material.color.setHex(j%2?0xff4e10:0xffcd46)}
  if(p.id===2){m.rotation.z=a;m.scale.y=.45}
  if(p.id===3){m.rotation.set(a,a,a);m.position.y*=.75}
  else{m.rotation.x=m.rotation.y=0}
  if(p.id===4){m.rotation.z=a+Math.PI/2+(j%2?.7:-.7);m.scale.y=.68}
 })
 const dist=camera.aspect<1.2?5.9:4.9
 camera.position.set(p.x+side*(2.1-.82*f),2.14+f*[-.30,.24,-.24,-.55,.42][p.id],p.z+side*(dist-.32*f))
 camera.lookAt(p.x,1.43,p.z)
 const layer=ultimateLayers[p.id];layer.visible=true
 layer.position.set(p.x,1.42,p.z-side*.77)
 layer.rotation.set(0,side===1?Math.PI:0,(p.id===2?1.8:p.id===1?.65:.22)*cut.t)
 layer.scale.setScalar(.76+.26*f)

 stadium.group.visible=audienceGroup.visible=foundation.visible=false;aura.visible=false;arena.visible=false;markers.forEach(m=>m.visible=false);models[1-cut.i].visible=false
 shuttle.visible=landing.visible=landing2.visible=shadow.visible=ghost.visible=decoyLanding.visible=false
 hideTrails()
}
function restoreUltimate(){ultimateLayers.forEach(g=>g.visible=false);stadium.group.visible=audienceGroup.visible=foundation.visible=true;sigil.visible=false;arena.visible=true;markers.forEach(m=>m.visible=true);models[1-cut.i].visible=true}
let qaDriver=null
if(!product&&(new URLSearchParams(location.search).has('celebration-review')||new URLSearchParams(location.search).has('qa-celebration')&&['localhost','127.0.0.1'].includes(location.hostname))){
 // Loopback-only deterministic end-to-end QA. Seed score; use real movement and shot checks.
 const qa={
  async setup(winner,opponent,seed=6){
   resetShow();mode='duo';settings.characterArt='mesh';settings.replays=false;settings.cinema=false;settings.effects=true;settings.quality='low';applyQuality()
   venue=2;loadVenue();screen='game';$('mainMenu').hidden=$('lobby').hidden=true;$('hud').hidden=false;updateHeader()
   const picks=[winner,opponent],next=picks.map((id,i)=>heroModel(id,i))
   await Promise.all(next.map(m=>m.userData.glbReady))
   for(let i=0;i<2;i++){playLayer.remove(models[i]);models[i]=next[i];playLayer.add(next[i]);models[i].visible=true}
   match=new Match(picks,'duo','normal',event,{width:1.45,rng:seededRandom(47)})
   match.p[0].score=seed;match.p[1].score=6;match.server=0;accumulator=0;freeze=0
   let serveAge=0
   qaDriver=()=>{
    if(match.phase==='serve'){
     serveAge+=1/30;if(serveAge>.32){match.hit(match.server);serveAge=0}
     return [[0,0],[0,0]]
    }
    if(match.phase!=='rally')return [[0,0],[0,0]]
    const b=match.ball,i=1-b.from,p=match.p[i],out=[[0,0],[0,0]]
    if(i===1&&match.rally>=2)return out
    const dx=b.tx-p.x,dz=b.tz-p.z
    if(Math.hypot(dx,dz)>.20)out[i]=[dx,dz]
    if(b.t>.44&&match.quality(p)!=='miss'&&p.recovery<=0){
     p.aim=[i===0?.9:-.6,0]
     match.hit(i,i===0&&match.rally>=2?'smash':'clear',.88,false)
    }
    return out
   }
   if(renderer.isSoftware){audienceGroup.visible=false;stadium.group.visible=false}
   updateHUD()
   return {webgl:!renderer.isSoftware,models:models.map(m=>!!m.userData.glb)}
  },
  step(dt=1/30){if(renderer.isSoftware)renderer.last=0;frame(last+dt*1000,dt);return {phase:match.phase,stage:flow.stage,t:flow.time,score:match.p.map(p=>p.score),rally:match.rally,stats:match.p.map(p=>({...p.stats})),winner:flow.winner,renderer:renderer.isSoftware?'software':'webgl'}}
 }
 if(new URLSearchParams(location.search).has('qa-celebration'))window.celebrationQA=qa
 else celebrationReview(qa)
}
else if(!product&&new URLSearchParams(location.search).has('dive-review'))diveReview()
else if(!product&&new URLSearchParams(location.search).has('charge-review'))chargeReview()
else if(!product&&new URLSearchParams(location.search).has('defense-review'))defenseReview()
else if(!product&&new URLSearchParams(location.search).has('art-review'))artReview()
else requestAnimationFrame(frame);
async function diveReview(){
 // Repeatable training screen uses the actual offline rescue engine; no saved settings writes.
 mode='duo';screen='game';venue=2;loadVenue()
 $('mainMenu').hidden=$('lobby').hidden=true;$('hud').hidden=false;updateHeader()
 let reviewHero=4
 const next=[4,1].map((id,i)=>heroModel(id,i))
 const panel=document.createElement('section')
 panel.id='diveReviewPanel'
 panel.style.cssText='position:fixed;right:12px;top:72px;z-index:9999;width:min(300px,42vw);background:#111e2ef2;border:1px solid #57988b;border-radius:10px;padding:12px;color:#e5faf6;font:13px system-ui;display:grid;gap:8px;max-height:85vh;overflow:auto'
 panel.innerHTML='<strong style="font-size:18px">DIVING SAVE · 3D TEST</strong><a href="./">Về game</a><label>Nạp GLB riêng (tùy chọn)<input id="diveFile" type="file" accept=".glb" style="width:100%"></label><span id="diveAsset" role="status">Đang tải Volt...</span><label>Tướng <select id="diveHero"><option value="0">Lyra</option><option value="1">Kael</option><option value="2">Zephyr</option><option value="3">Titan</option><option value="4" selected>Volt</option></select></label><label><input type="checkbox" id="diveAuto" checked> Tự thực hiện tình huống</label><div id="diveCases" style="display:grid;grid-template-columns:1fr 1fr;gap:5px"></div><label>Tốc độ <select id="diveSpeed"><option value="1">1×</option><option value=".5">0.5×</option></select></label><span id="diveResult" role="status">Chọn tình huống</span><small id="diveClipName"></small><small>Manual: WASD hướng cầu · Shift + J (Lunge: di chuyển + J). Cùng logic cứu cầu với đấu offline.</small>'
 document.body.append(panel)
 const status=$('diveAsset'),result=$('diveResult')
 await Promise.all(next.map(m=>m.userData.glbReady))
 for(let i=0;i<2;i++){playLayer.remove(models[i]);models[i]=next[i];playLayer.add(models[i]);models[i].visible=true}
 function assetStatus(){
  const g=models[0].userData.glb,n=DIVE_DIRECTIONS.filter(name=>g?.actions?.[name]).length
  status.textContent=n===5?'Animation chính thức · '+heroes[reviewHero].name+' · 5/5 hướng (GLB dùng chung)': 'Chưa tải đủ animation · '+n+'/5 hướng';
 }
 assetStatus()
 function startCase(kind){
  initAudio();resetShow();keys.clear();closeModal();$('diveClipName').textContent=''
  match=makeDiveReview(kind,(type,i,data)=>{
   event(type,i,data)
   if(type==='dive'||type==='lunge'){
    result.textContent=type==='dive'?'Cứu cầu thành công · Dive':'Cứu cầu thành công · Lunge'
   }else if(type==='point'&&!match.p[0].stats.dives&&!match.p[0].stats.lunges)result.textContent='Không cứu được cầu'
  },{hero:reviewHero,width:1.45,charge:getChargeConfig()})
  match.review.auto=$('diveAuto').checked
  if(!match.review.auto){match.review.waiting=true;match.ball.duration=4.0;match.ball.t=.65;match.ball.elapsed=2.6;Object.assign(match.ball,flightPosition(match.ball,.65))}
  accumulator=freeze=0;flow=new MatchFlow();result.textContent=DIVE_CASES[kind].label+' · '+(match.review.auto?'Auto':'Manual · Chờ bạn thao tác')
  $('hud').hidden=false;updateHUD()
 }
 for(const [k,v] of Object.entries(DIVE_CASES)){
  const b=document.createElement('button');b.textContent=v.label;b.dataset.diveCase=k;b.onclick=()=>{startCase(k);b.blur()};$('diveCases').append(b)
 }
 $('diveHero').onchange=async e=>{
  reviewHero=Number(e.target.value);if(match)match.paused=true;status.textContent='Đang tải '+heroes[reviewHero].name+'...';
  const pair=[reviewHero,reviewHero===1?2:1].map((id,i)=>heroModel(id,i));
  $('diveHero').disabled=true
  await Promise.all(pair.map(m=>m.userData.glbReady));
  for(let i=0;i<2;i++){playLayer.remove(models[i]);models[i]=pair[i];playLayer.add(models[i]);models[i].visible=true}
  $('diveHero').disabled=false;assetStatus();startCase('right')
 }
 $('diveFile').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return
  const url=URL.createObjectURL(file)
  status.textContent='Đang kiểm tra GLB...'
  if(match)match.paused=true
  try{
   if(reviewHero!==2)throw Error('Chọn Zephyr trước khi nạp GLB standalone.')
   const candidate=await loadGLB(url,GLB_HEROES[2])
   const clip=selectDiveClip(candidate.clips)
   if(!clip||!candidate.bones['mixamorig:RightHand']||!candidate.bones['mixamorig:Hips']||!candidate.materials.length)throw Error('Cần GLB Zephyr đã bake V3, gồm mesh, rig Mixamo và clip 1.4s.')
   const idle=candidate.clips.find(c=>c.name==='idle')
   if(!idle)throw Error('GLB cần có action idle để kiểm tra phục hồi.')
   candidate.racket=attachRacket(candidate,GLB_HEROES[2])
   candidate.mixer=new T.AnimationMixer(candidate.root)
   candidate.actions=Object.fromEntries(candidate.clips.map(c=>[c.name,candidate.mixer.clipAction(c).setEffectiveWeight(0)]))
   candidate.samples=Object.values(candidate.bones).map(b=>[b,b.quaternion.clone()])
   candidate.reviewDive=clip.name
   const model=models[0],old=model.userData.glb
   if(old)model.remove(old.root)
   model.add(candidate.root);model.userData.glb=candidate
   status.textContent='GLB standalone · '+DIVE_DIRECTIONS.filter(n=>candidate.actions[n]).length+'/5 hướng · '+clip.duration.toFixed(2)+'s.'
   startCase('right')
  }catch(err){status.textContent='Chưa nạp được V3: '+err.message;if(match)match.paused=false}
  finally{URL.revokeObjectURL(url)}
 }
 startCase('right')
 let prev=performance.now()
 function tick(now){requestAnimationFrame(tick);const dt=Math.min(.05,(now-prev)/1000)*Number($('diveSpeed').value);prev=now;frame(now,dt)}
 requestAnimationFrame(tick)
 // Local QA observes real match state without simulating success.
 if(['localhost','127.0.0.1'].includes(location.hostname))window.diveQA={get match(){return match},get clip(){return models[0].userData.glb?.activeDive},get actions(){return Object.keys(models[0].userData.glb?.actions||{})},startCase}
}
async function chargeReview(){
 const params=new URLSearchParams(location.search),id=Number(params.get('hero')||0),hero=Number.isInteger(id)&&id>=0&&id<5?id:0;
 settings.characterArt='mesh';settings.effects=true;mode='duo';screen='game';venue=2;loadVenue()
 $('mainMenu').hidden=$('lobby').hidden=true;$('hud').hidden=false;updateHeader()
 const picks=[hero,(hero+1)%5],next=picks.map((id,i)=>heroModel(id,i))
 await Promise.all(next.map(m=>m.userData.glbReady))
 for(let i=0;i<2;i++){playLayer.remove(models[i]);models[i]=next[i];playLayer.add(next[i]);models[i].visible=true}
 const panel=document.createElement('div')
 panel.style.cssText='position:fixed;top:78px;right:16px;z-index:9999;display:flex;gap:8px;align-items:center;background:#101924e8;border:1px solid #627986;padding:8px 12px;border-radius:8px;color:white'
 panel.innerHTML='<a href="./">Về game</a><button id="chargeDemo">Test Max Charge</button>'
 document.body.append(panel)
 function setup(){
  resetShow();keys.clear();match=new Match(picks,'duo','normal',event,{width:1.45,rng:seededRandom(47)})
  match.server=1;match.hit(1);const p=match.p[0],b=match.ball
  p.x=0;p.z=4.6
  Object.assign(b,{x:0,z:-4,y:1.65,sx:0,sz:-4,sy:1.65,tx:0,tz:5.1,arc:3.2,duration:2.5,t:0,elapsed:0,curve:0,type:'clear'})
  accumulator=freeze=0;flow=new MatchFlow();flow.stage='live';match.presentationHold=false
  match.press(0,5);updateHUD();$('chargeDemo').blur()
 }
 $('chargeDemo').onclick=setup
 setup();document.body.dataset.chargeRenderer=renderer.isSoftware?'software':'webgl'
 requestAnimationFrame(frame)
}
async function celebrationReview(qa){
 const panel=document.createElement('div')
 panel.style.cssText='position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:9999;background:#111d2cf0;border:1px solid #59c9dc;border-radius:12px;padding:12px 16px;display:flex;gap:12px;align-items:center;color:white;font:14px system-ui'
 panel.innerHTML='<a href="./" style="color:#b5eaff">Về game</a><button id="recordReview">Quay gameplay V4.7</button><span id="recordState" role="status">Rally thật · điểm đầu 7–6 · 5 tướng</span><a id="reviewDownload" hidden>Video AVI</a>'
 document.body.append(panel)
 const btn=$('recordReview'),status=$('recordState'),link=$('reviewDownload')
 btn.onclick=async()=>{
  btn.disabled=true;link.hidden=true
  const output=document.createElement('canvas');output.width=640;output.height=360;const ctx=output.getContext('2d')
  const frames=[],fps=8
  try{
   for(let hero=0;hero<5;hero++){
    status.textContent='Đang tải '+heroes[hero].name
    const init=await qa.setup(hero,(hero+1)%5,7)
    if(!init.models.every(Boolean))throw Error('GLB chưa tải đủ')
    renderer.setPixelRatio(1);renderer.setSize(640,360,false);camera.aspect=640/360;camera.updateProjectionMatrix()
    let lastState
    for(let n=0;n<100;n++){
     // Fixed simulation time: do not accelerate real engine rules to win the point.
     for(let j=0;j<3;j++)lastState=qa.step(1/(fps*3))
     ctx.drawImage(renderer.domElement,0,0,640,360)
     ctx.fillStyle='#101b2bed';ctx.fillRect(200,6,240,54);ctx.fillStyle='#fff';ctx.textAlign='center'
     ctx.font='bold 13px system-ui';ctx.fillText(heroes[hero].name+'  vs  '+heroes[(hero+1)%5].name,320,23)
     ctx.font='bold 25px system-ui';ctx.fillText(lastState.score.join(' : '),320,49)
     ctx.fillStyle='#111d2eea';ctx.fillRect(0,330,640,30);ctx.fillStyle='#e8f8ff';ctx.font='12px system-ui'
     const title=lastState.stage==='celebration'?'THẮNG SET · '+heroes[hero].name:'RALLY THẬT · V4.7 · điểm khởi tạo 7–6'
     ctx.fillText(title+(init.webgl?'':' · Canvas fallback'),320,349)
     const jpg=await new Promise(r=>output.toBlob(r,'image/jpeg',.8))
     frames.push(new Uint8Array(await jpg.arrayBuffer()))
     status.textContent=heroes[hero].name+' · '+(hero+1)+'/5 · '+lastState.score.join('–')+' · '+lastState.stage
     if(lastState.stage==='celebration'&&lastState.t>=3.15)break
     await new Promise(r=>setTimeout(r,0))
    }
    if(lastState?.winner!==0||lastState.stage!=='celebration')throw Error('Kịch bản chưa thắng set: '+heroes[hero].name)
   }
   const video=mjpegAVI(frames,640,360,fps);link.href=URL.createObjectURL(video);link.download='SHUTTLE-LEGENDS-V4.7-Gameplay.avi';link.hidden=false;link.textContent='Tải clip '+Math.round(frames.length/fps)+' giây';status.textContent='Hoàn tất · '+frames.length+' khung hình · không thu âm';document.body.dataset.reviewReady='true'
  }catch(e){status.textContent='Không hoàn tất: '+e.message;console.error(e)}
  finally{btn.disabled=false}
 }
}
async function defenseReview(){
 const page=document.createElement('main');page.id='artReview';document.body.append(page)
 $('app').hidden=true;document.body.style.overflow=document.documentElement.style.overflow='auto'
 page.innerHTML='<div class="reviewhead"><div><a href="./">Về game</a><h1>V4.6 · Defensive Return</h1><p>Khung hình 3D từ engine của game, tại thời điểm cứu cầu thành công.</p></div><span class="renderstatus">'+(renderer.isSoftware?'Canvas 2D · chế độ tương thích':'Three.js · WebGL')+'</span></div><div id="defenseScore" class="review-score"></div><div class="defense-grid" id="defenseGrid"></div>'
 const reviewScore=$('scoreboard').cloneNode(true)
 $('defenseScore').append(reviewScore)
 const sample=new Match([0,2],'ai')
 for(const winner of [0,1]){for(let n=0;n<TARGET;n++){sample.phase='rally';sample.ball={};sample.point(winner)}sample.update(sample.wait)}
 sample.p[0].score=5;sample.p[1].score=3
 new Scoreboard(reviewScore).render(scoreboardState(sample,'ai'),false)
 // Keep original ids out of the document after cloning; the isolated preview uses real CSS.
 $('app').querySelector('#scoreboard').remove()
 const model=heroModel(0,0)
 await model.userData.glbReady
 settings.characterArt='mesh';venue=2;loadVenue();mode='duo'
 renderer.setPixelRatio(1);renderer.setSize(600,400,false);camera.aspect=1.5;camera.fov=39;camera.updateProjectionMatrix()
 const scenarios=[
  ['Giao cầu · Lyra','serve',0,0,1.3,4],
  ['Cứu cầu thấp sát lưới','net',.28,.35,.72,1.45],
  ['Với cầu ngang thuận tay','clear',1.03,.07,1.44,4],
  ['Cứu cầu trái tay','clear',-.82,.02,1.52,4],
  ['Cứu cầu phía sau','clear',.22,-.84,1.8,5],
  ['Chặn Smash','smash',.18,.3,1.46,4],
 ]
 playLayer.remove(models[0]);models[0]=model;playLayer.add(model)
 models[1].visible=false;serviceZone.visible=false;markers.forEach(o=>o.visible=false)
 audienceGroup.visible=false;stadium.group.visible=false
 for(const [label,inType,dx,dz,y,z] of scenarios){
  match=new Match([0,1],'duo');const p=match.p[0];p.x=0;p.z=z
  if(inType==='serve'){match.server=0}
  else{
   match.server=1;match.hit(1);Object.assign(match.ball,{type:inType,x:p.x+dx,y,z:p.z-dz})
   if(!match.hit(0,'clear'))throw Error('Defense review: rejected '+label)
  }
  flow=new MatchFlow();model.userData.rig.track={speed:0,wind:0,step:0};model.userData.glb?.mixer?.stopAllAction()
  for(const a of Object.values(model.userData.glb?.actions||{}))a.setEffectiveWeight(0)
  if(model.userData.glb){model.userData.glb.current=null;model.userData.glb.started=false}
  updateHero(0,1/60,0);renderBall()
  camera.position.set(2.75,2.05,z-(inType==='net'?.9:2.75));camera.lookAt(dx*.30,.91,z)
  if(renderer.isSoftware)renderer.last=0
  renderer.render(scene,camera)
  const appendFrame=text=>{
   const fig=document.createElement('figure'),img=new Image();img.alt=text;img.src=renderer.domElement.toDataURL('image/png');fig.append(img)
   const caption=document.createElement('figcaption');caption.textContent=text;fig.append(caption);$('defenseGrid').append(fig)
  }
  if(inType==='serve'&&model.userData.glb?.racket){
   const racket=model.userData.glb.racket
   const q=racket.quaternion.clone()
   racket.rotateZ(Math.PI);if(renderer.isSoftware)renderer.last=0;renderer.render(scene,camera)
   appendFrame('Lyra · V4.5 (trước sửa)')
   racket.quaternion.copy(q);if(renderer.isSoftware)renderer.last=0;renderer.render(scene,camera)
   appendFrame('Lyra · V4.6 (đã sửa)')
  }else appendFrame(label)
 }
 match=null;page.dataset.ready='true'
}

async function artReview(){
 const page=document.createElement('main');page.id='artReview';page.classList.toggle('compact',new URLSearchParams(location.search).has('compact'))
 document.body.append(page);$('app').hidden=true
 document.body.style.overflow='auto';document.documentElement.style.overflow='auto'
 const software=!!renderer.isSoftware
 page.innerHTML=`<div class="reviewhead"><div><a href="./">Về game</a> · <a href="?art-review=1">Chi tiết</a> · <a href="?art-review=1&compact=1">Bảng tổng hợp</a><h1>Art Review · V3.1</h1><p>Cả 5 tướng · Little Legend 3D (V3.1). Đối chiếu Splash Art, nhân vật trên sân và hiệu ứng riêng. Xem Cut-in Ultimate (màn review giữ hình lâu hơn; trong trận 0,68 giây).</p></div><span class="renderstatus">${software?'Canvas 2D · WebGL không khả dụng':'Three.js · WebGL'}</span></div><div id="reviewRows"></div>`
 renderer.setPixelRatio(1);camera.fov=42
 function snapshot(w,h){
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  if(software)renderer.last=0
  renderer.render(scene,camera)
  return renderer.domElement.toDataURL('image/png')
 }
 const list=$('reviewRows')
 const reviewModels=heroes.map((_,id)=>heroModel(id))
 await Promise.all([...reviewModels.map(m=>m.userData.glbReady),ensureAudience()])
 venue=0;loadVenue();mode='duo';serviceZone.visible=false
 settings.characterArt='mesh';
 const labels=['Splash Art','3D (góc trước)','Ultimate (khung tiếp xúc)','Sân đấu (camera mặc định)']
 const capture=(src,label,name)=>`<figure><img src="${src}" alt="${label} — ${name}"><figcaption>${label} <a download="${name}-${label.startsWith('Ultimate')?'ultimate':label.startsWith('Sân')?'court':label.startsWith('3D')?'model':'splash'}.${label==='Splash Art'?'webp':'png'}" href="${src}">Lưu ảnh</a></figcaption></figure>`
 for(let id=0;id<heroes.length;id++){
  const h=heroes[id]
  playLayer.remove(models[0]);models[0]=reviewModels[id];playLayer.add(models[0])

  match=new Match([id,1],'duo','normal',undefined,{width:settings.courtWidth})
  const attacker=match.p[0]
  match.server=1;match.hit(1);Object.assign(match.ball,{x:attacker.x,y:1.15,z:attacker.z})
  updateHero(0,0,0);updateHero(1,0,0);renderBall()
  // The same model from gameplay, front three-quarter camera.
  playLayer.position.set(0,0,0)
  const visible=[...scene.children,...playLayer.children].map(o=>[o,o.visible])
  scene.children.forEach(o=>{if(!o.isLight&&o!==playLayer)o.visible=false})
  playLayer.children.forEach(o=>{if(o!==models[0])o.visible=false})
  camera.position.set(.74,1.72,.12);camera.lookAt(0,1.35,4);reviewFront=true;updateHero(0,0,0)
  const front=snapshot(480,510);reviewFront=false
  visible.forEach(([o,v])=>o.visible=v);camera.position.copy(defaultCam);camera.lookAt(0,.1,-.6)
  attacker.rage=100;updateHero(0,0,0);renderBall()
  const court=snapshot(480,430)
  Object.assign(match.ball,{x:attacker.x+match.reach(attacker)*.28,y:2.4,z:attacker.z-.36})
  // Kael triggers his ultimate by landing a smash at full rage.
  if(!match.hit(0,id===1?'smash':'ultimate')||!match.ball.ultimate)throw new Error('Art review: '+h.name+' ultimate rejected')
  cut={i:0,t:.34};reviewFront=true;updateHero(0,0,cut.t);renderBall();stageUltimate()
  const ultimate=snapshot(420,510);restoreUltimate();cut=null;reviewFront=false
  const section=document.createElement('section');section.className='reviewrow'
  section.style.setProperty('--tone',hex(h.color));section.innerHTML=`<h2>${h.name} ${'· Little Legend V3.1'} <small>${h.title} · ${h.ult}</small></h2><div class="reviewgrid">${capture(portraits[id],labels[0],h.name)}${capture(front,labels[1],h.name)}${capture(ultimate,labels[2],h.name)}${capture(court,labels[3],h.name)}</div>`
  const demo=document.createElement('button');demo.className='demoCut';demo.textContent='Xem Cut-in Ultimate';demo.onclick=()=>demoCinema(id);section.querySelector('h2').append(demo)
  list.append(section)
  await new Promise(r=>requestAnimationFrame(r))
 }
 match=null;page.dataset.ready='true'
 list.querySelectorAll('h2').forEach((el,id)=>{const btn=document.createElement('button');btn.className='demoCut';btn.style.marginRight='8px';btn.textContent='Xoay 3D · Xem động tác';btn.onclick=()=>inspectRig(id);el.append(btn)})
}

function demoCinema(id){
 const overlay=$('cinema'),oldParent=overlay.parentElement
 document.body.append(overlay);overlay.style.position='fixed';overlay.style.zIndex='20';overlay.style.pointerEvents='auto'
 setCinema({id,h:heroes[id]},0)
 const ts=performance.now()
 // Review mode holds the cut-in at its readable center; live play still lasts .68s.
 function tick(now){const elapsed=(now-ts)/1000,t=elapsed<.16?elapsed:elapsed<2.5?.34:Math.min(CUT_DURATION,.48+(elapsed-2.5));applyCinema(t)
  if(t<CUT_DURATION)requestAnimationFrame(tick)
  else{overlay.hidden=true;overlay.style.position='';overlay.style.zIndex='';overlay.style.pointerEvents='';oldParent.append(overlay)}
 }
 requestAnimationFrame(tick)
}

// Isolated review stage, driven by the same joints and timing as a live rally.
function inspectRig(id){
 const dialog=document.createElement('dialog'),h=heroes[id]
 dialog.style.cssText='background:#101c30;color:white;border:1px solid '+hex(h.color)+';border-radius:14px;padding:14px;width:min(92vw,540px);margin:auto;text-align:center'
 dialog.innerHTML=`<button style="float:right;padding:6px 14px">Đóng</button><h2 style="color:${hex(h.color)};margin:4px">${h.name}</h2><canvas style="display:block;width:min(100%,59vh);height:auto;margin:8px auto"></canvas><label>Xoay <input type="range" min="-180" max="180" value="22"></label> <select aria-label="Động tác" style="color:#102039;background:white;padding:6px"><option value="smash">Đập cầu</option><option value="drop">Đón thấp</option><option value="run">Chạy</option><option value="idle">Chờ cầu</option></select> <label><input type="checkbox"> Chậm</label>`
 document.body.append(dialog)
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.showModal()
 const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d')
 canvas.width=canvas.height=540
 const studio=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.1,30)
 studio.background=new T.Color(0x18263d)
 const model=heroModel(id),rig=model.userData.rig,p=new Match([id,id],'duo').p[1]
 studio.add(light.clone(),sun.clone(),model)
 model.position.set(0,0,0);model.rotation.set(0,0,0)
 rig.root.visible=true;model.userData.glow.visible=false
 const range=dialog.querySelector('input'),slow=dialog.querySelector('[type=checkbox]'),select=dialog.querySelector('select')
 let last=performance.now(),t=0
 function draw(now){
  if(!dialog.open){dialog.remove();return}
  const dt=Math.min(.06,(now-last)/1000)*(slow.checked?.3:1);last=now;t+=dt
  const angle=+range.value*Math.PI/180,action=select.value,run=action==='run',swing=!run&&action!=='idle',low=action==='drop'
  const age=t%1.65-.68
  p.x=0;p.z=0;p.dz=run?1:0;p.last=action;p.swing=swing&&age>=0?Math.max(0,.34-age):0
  rig.track.z=run?-dt*5:0
  const ball=swing?{x:-.62,z:.46,y:low?1.1:2.61,sx:-.62,sz:.46,sy:low?1.1:2.61,from:age<-.27?1:age<0?0:1}:null
  const glb=model.userData.glb;rig.root.visible=!glb;if(glb){glb.root.visible=true;if(glb.mixer)animateGLB(glb,dt,glb.actions[action]?action:'idle',0)}else drawBasic(rig,p,t,dt)
  const distance=swing?4.8:3.94
  cam.position.set(Math.sin(angle)*distance,1.82,Math.cos(angle)*distance);cam.lookAt(0,swing?1.61:1.32,0)
  if(renderer.domElement.width!==540||renderer.domElement.height!==540)renderer.setSize(540,540,false)
  renderer.render(studio,cam);ctx.drawImage(renderer.domElement,0,0,540,540)
  requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw)
}

