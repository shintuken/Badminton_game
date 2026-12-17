// V3.2 TFT Chibi "Ionic Spark" 3D characters:
// Soft stylized PBR + Fresnel neon rim-light (no harsh black outlines),
// sculpted curved hair locks, pleated holographic skirts / techwear jackets,
// glossy star-highlight anime eyes, chunky sneakers, and elemental rackets.
// Keeps exact bone names & arm/racket reach so gameplay & IK tests stay identical.
import * as T from './three.module.min.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const sphere=new T.SphereGeometry(1,22,16)
const cone=new T.ConeGeometry(1,1,12)
const gemGeo=new T.OctahedronGeometry(1)
const cyl=new T.CylinderGeometry(1,1,1,16)
const mats=new Map()

// Stylized TFT material with soft Fresnel neon rim-light (gives 3D thickness without harsh black outlines)
function rimMat(color,rimColor=0xffffff,rough=.46,metal=.08,rimPower=2.5,rimStrength=.52){
 const key=[color,rimColor,rough,metal,rimPower,rimStrength].join()
 if(mats.has(key))return mats.get(key)
 const m=new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,side:T.DoubleSide,fog:false})
 const rc=new T.Color(rimColor)
 m.onBeforeCompile=(sh)=>{
  sh.uniforms.uRimColor={value:rc}
  sh.uniforms.uRimPower={value:rimPower}
  sh.uniforms.uRimStrength={value:rimStrength}
  sh.fragmentShader='uniform vec3 uRimColor;uniform float uRimPower;uniform float uRimStrength;\n'+sh.fragmentShader
  sh.fragmentShader=sh.fragmentShader.replace(
   '#include <dithering_fragment>',
   `float rimF=pow(1.0-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.0,1.0),uRimPower);
    gl_FragColor.rgb+=uRimColor*rimF*uRimStrength;
    #include <dithering_fragment>`
  )
 }
 mats.set(key,m)
 return m
}

function unlit(color,opacity=1){
 const key='u'+color+'_'+opacity
 if(!mats.has(key))mats.set(key,new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,fog:false,side:T.DoubleSide}))
 return mats.get(key)
}

function put(p,geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);p.add(m);return m
}
// Smooth tapered sculpted hair lock / ribbon along a 3D spline
function lock(p,mat,pts,seg=10){
 const curve=new T.CatmullRomCurve3(pts.map(a=>V(a[0],a[1],a[2]))),xyz=[],idx=[],N=(pts.length-1)*4
 for(let k=0;k<=N;k++){
  const t=k/N,u=t*(pts.length-1),i=Math.min(pts.length-2,Math.floor(u)),f=u-i
  const pos=curve.getPoint(t),dir=curve.getTangent(t)
  const up=Math.abs(dir.z)>.9?V(1,0,0):V(0,0,1)
  const a=up.clone().cross(dir).normalize(),b=dir.clone().cross(a).normalize()
  const w=T.MathUtils.lerp(pts[i][3],pts[i+1][3],f),d=T.MathUtils.lerp(pts[i][4]??pts[i][3],pts[i+1][4]??pts[i+1][3],f)
  for(let j=0;j<seg;j++){
   const ang=j*2*Math.PI/seg
   const q=pos.clone().addScaledVector(a,w*Math.cos(ang)).addScaledVector(b,d*Math.sin(ang))
   xyz.push(q.x,q.y,q.z)
   if(k){const m=(k-1)*seg+j,l=(k-1)*seg+(j+1)%seg;idx.push(m,l,m+seg,l,l+seg,m+seg)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals()
 const o=new T.Mesh(g,mat);p.add(o);return o
}
function tube(p,mat,r,pts,seg=14){
 const path=new T.CatmullRomCurve3(pts.map(a=>V(...a)))
 const m=new T.Mesh(new T.TubeGeometry(path,seg,r,8,false),mat);p.add(m);return m
}
function ring(p,mat,r,tr,x,y,z,rx=0,ry=0,sx=1,sy=1){
 const m=new T.Mesh(new T.TorusGeometry(r,tr,8,28),mat)
 m.position.set(x,y,z);m.rotation.set(rx,ry,0);m.scale.set(sx,sy,1);p.add(m);return m
}
function bolt(p,mat,x,y,z,s,rz=0){
 const sh=new T.Shape();sh.moveTo(.12,.52);sh.lineTo(-.28,-.04);sh.lineTo(-.02,-.04);sh.lineTo(-.16,-.52);sh.lineTo(.3,.08);sh.lineTo(.04,.08);sh.closePath()
 const m=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2}),mat)
 m.scale.setScalar(s);m.position.set(x,y,z);m.rotation.z=rz;p.add(m);return m
}
// Flared pleated holographic skirt for Lyra & Volt
function skirt(p,mat,trimMat,y=-.02,rTop=.17,rBot=.31,h=.22,pleats=14){
 const xyz=[],idx=[]
 for(let r=0;r<=1;r++){
  const yy=y+(r===0?h*.5:-h*.5),rad=r===0?rTop:rBot
  for(let j=0;j<pleats*2;j++){
   const t=j*Math.PI/pleats,wave=r===1?(j%2?.024:-.016):0
   xyz.push((rad+wave)*Math.sin(t),yy,(rad+wave)*Math.cos(t)*.88)
   if(r){const a=j,b=(j+1)%(pleats*2),c=pleats*2+j,d=pleats*2+(j+1)%(pleats*2);idx.push(a,b,c,b,d,c)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,mat);p.add(m)
 ring(p,trimMat,rBot*.99,.011,0,y-h*.48,0,Math.PI/2,0,1,.88)
 return m
}

// Ionic Spark palettes matching our 5 approved concepts
const LOOK=[
 // 0: Lyra — Silvery ice-blue hair, white/ice-blue cropped tech jacket, dark-navy pleated skirt, cyan neon rim
 {skin:0xffe2d0,hair:0xdceeff,hair2:0x7fd6ff,jacket:0xeef7ff,inner:0x1b2748,bottom:0x1c284a,neon:0x5ce6ff,eye:0x2ea8ff,eye2:0x9ef0ff,shoe:0xeef6ff,blush:0xff9eb8,rim:0x70e8ff},
 // 1: Kael — Fiery crimson-orange hair, crimson-obsidian bomber jacket, dark shorts, glowing amber-gold rim
 {skin:0xf7c5a3,hair:0xee4522,hair2:0xffb830,jacket:0xd92e28,inner:0x1f1d28,bottom:0x23202d,neon:0xffa629,eye:0xff7b1c,eye2:0xffe066,shoe:0xd92e28,blush:0xff876c,rim:0xff9d3b},
 // 2: Zephyr — Windblown mint-emerald hair, teal-white sleeveless tech vest, dark shorts, neon mint rim
 {skin:0xffe0c4,hair:0x9ff5d4,hair2:0x2dd4a4,jacket:0x1fb89a,inner:0x1c2b33,bottom:0x202830,neon:0x66ffd4,eye:0x18c496,eye2:0xa8ffe6,shoe:0xeafaf4,blush:0xff9e99,rim:0x66ffd8},
 // 3: Titan — Cute chestnut hair + dark-bronze/gold horned hoodie, dark-slate shorts, glowing amber crystal rim
 {skin:0xf5c8a2,hair:0x7d4c2d,hair2:0xb87645,jacket:0x4a3b31,inner:0x252732,bottom:0x262936,neon:0xffc247,eye:0xd48528,eye2:0xffe27a,shoe:0xb88940,blush:0xf2937c,rim:0xffca57},
 // 4: Volt — Lavender-violet twin ponytails, deep-purple/black idol jacket, holographic skirt, neon yellow-violet rim
 {skin:0xffe0d4,hair:0x9966ff,hair2:0xd980ff,jacket:0x3c206e,inner:0x1b152b,bottom:0xdce8ff,neon:0xffe44d,eye:0xa64dff,eye2:0xff99ff,shoe:0x7440d9,blush:0xff92bc,rim:0xd088ff}
]

export function dressLegend(id,h,{root,hip,chest,head,limbs,grip,rim,tail,cape,suit,bones,glow}){
 const L=LOOK[id],titan=id===3,girl=id===0||id===4
 const old=[];root.traverse(o=>{if(o.isMesh&&o!==suit)old.push(o)});old.forEach(o=>o.removeFromParent())
 suit.visible=false;root.userData.chibi=true;root.userData.legend=true

 const mSkin=rimMat(L.skin,0xfff2e8,.55,.02,2.8,.28);mSkin.emissive.setHex(L.skin);mSkin.emissiveIntensity=.24
 const mHair=rimMat(L.hair,L.rim,.38,.08,2.2,.62)
 const mHair2=rimMat(L.hair2,L.rim,.35,.1,2.0,.72)
 const mJacket=rimMat(L.jacket,L.rim,.42,.15,2.4,.55)
 const mInner=rimMat(L.inner,L.rim,.52,.1,2.6,.35)
 const mBottom=rimMat(L.bottom,id===4?0xa8d8ff:L.rim,id===4?.25:.48,id===4?.32:.1,2.0,id===4?.8:.42)
 const mShoe=rimMat(L.shoe,L.rim,.38,.12,2.5,.45)
 const mNeon=unlit(L.neon)
 const mDark=rimMat(0x1b162a,L.rim,.5,.15,2.6,.3)
 const mWhite=unlit(0xffffff)

 // Proportions: ~2.1-head-tall TFT Chibi silhouette; arm lengths unchanged for IK
 const HS=titan?1.48:1.58,W=titan?1.22:1
 const LEG=.31,ARM1=.301,ARM2=.268
 hip.position.y=.70;chest.position.y=.15;head.position.y=.55;head.scale.setScalar(HS)

 // ---- TORSO (cropped techwear jacket + neon piping + inner top) ----
 put(chest,sphere,mInner,0,.13,0,.185*W,.185,.155*W)
 // Cropped jacket shell (open slightly at front center)
 for(const s of [-1,1]){
  put(chest,sphere,mJacket,s*.085*W,.145,-.01,.14*W,.175,.165*W,0,0,-s*.08)
  tube(chest,mNeon,.011,[[s*.05*W,.28,.14*W],[s*.055*W,.16,.165*W],[s*.06*W,.04,.155*W]],6)
 }
 put(chest,sphere,mJacket,0,.155,-.045,.195*W,.175,.145*W)
 // High techwear collar
 ring(chest,mJacket,.14*W,.035,0,.31,0,Math.PI/2,0,1.08,.95)
 ring(chest,mNeon,.152*W,.009,0,.335,0,Math.PI/2,0,1.08,.95)
 // Back glowing elemental emblem (highly readable for P1!)
 if(id===4)bolt(chest,mNeon,0,.15,-.195,.26,0)
 else put(chest,gemGeo,mNeon,0,.16,-.195,.055,.075,.02)

 // ---- HIP / SKIRT / SHORTS ----
 if(girl){
  skirt(hip,mBottom,mNeon,-.03,.16,.285,.23,14)
  put(hip,sphere,mInner,0,-.03,0,.17,.11,.14)
 }else{
  put(hip,sphere,mBottom,0,-.02,0,.205*W,.135,.165*W)
  ring(hip,mNeon,.185*W,.012,0,.04,0,Math.PI/2,0,1,.86)
 }

 // ---- HEAD & EXPRESSIVE ANIME FACE ----
 put(head,sphere,mSkin,0,0,0,.34,.305,.322)
 for(const s of [-1,1])put(head,sphere,mSkin,s*.325,-.03,-.01,.045,.068,.04)
 const eyes=[]
 for(const s of [-1,1]){
  let eye=bones.find(b=>b.name==='Eye'+s);if(!eye){eye=new T.Bone();eye.name='Eye'+s;bones.push(eye);head.add(eye)}
  eye.position.set(s*.132,-.032,.284);eye.rotation.set(0,s*.36,0);eyes.push(eye)
  // Glossy layered anime eye with star-shaped catchlight
  put(eye,sphere,unlit(0xfffaff),0,0,-.006,.092,.106,.018)                      // soft sclera
  put(eye,sphere,unlit(0x211433),0,-.004,.005,.08,.098,.018)                     // dark iris rim
  put(eye,sphere,unlit(L.eye),0,-.016,.015,.068,.078,.014)                       // main iris
  put(eye,sphere,unlit(L.eye2),0,-.042,.022,.048,.034,.01)                       // luminous lower crescent
  put(eye,sphere,unlit(0x140b24),0,-.006,.024,.034,.042,.01)                     // pupil
  put(eye,gemGeo,mWhite,-s*.024,.034,.033,.026,.03,.006,0,0,Math.PI/4)           // star highlight
  put(eye,sphere,mWhite,s*.026,-.036,.033,.013,.014,.005)                        // lower sparkle
  tube(eye,unlit(0x261538),.011,[[-s*.095,.055,.01],[0,.108,.025],[s*.092,.072,.01]],8) // crisp lash
  // Soft rosy blush & brow
  put(head,sphere,unlit(L.blush,.55),s*.205,-.115,.268,.052,.025,.012,.15,s*.62,0)
  tube(head,unlit(0x4a2a42),.0085,[[s*.055,.11,.305],[s*.135,.13,.29],[s*.205,.112,.268]],6)
 }
 // Cute smile & tiny nose
 tube(head,unlit(0x8c3d4d),.009,[[-.048,-.122,.315],[-.015,-.146,.322],[.018,-.146,.322],[.05,-.12,.314]],10)
 put(head,sphere,rimMat(0xf0b0a4,0xffffff,.6,0),0,-.055,.328,.016,.013,.012)

 // ---- HAIR BASE CAP + SCULPTED BANGS ----
 const cap=new T.SphereGeometry(1,26,18,0,Math.PI*2,0,1.9)
 put(head,cap,mHair,0,.04,-.032,.372,.355,.365,-.46,0,0)
 // Sculpted tapered front bangs (keep face & eyes clear)
 lock(head,mHair,[[0,.34,.05,.09,.06],[0,.26,.25,.10,.05],[-.02,.13,.33,.045,.025],[0,.07,.34,.005,.005]],10)
 for(const s of [-1,1]){
  lock(head,mHair,[[s*.06,.34,.04,.09,.06],[s*.15,.24,.24,.09,.05],[s*.22,.12,.28,.055,.03],[s*.25,.03,.26,.008,.008]],10)
  lock(head,mHair2,[[s*.22,.24,.04,.08,.06],[s*.32,.08,.12,.068,.045],[s*.33,-.1,.14,.04,.03],[s*.30,-.22,.14,.008,.008]],10)
 }

 // ---- HERO SIGNATURE KITS (matching approved TFT Chibi Ionic Spark concepts) ----
 if(id===0){ // LYRA — twin fluffy snow buns + long flowing ice twin-tails + crystal headset crown
  for(const s of [-1,1]){
   put(head,sphere,mHair,s*.29,.31,-.03,.15,.145,.145)
   put(head,sphere,mHair2,s*.29,.31,-.03,.085,.085,.085)
   // Curved flowing twin-tails attached to tail bone for secondary motion!
   lock(tail,mHair,[[s*.26,.22,.02,.085,.075],[s*.38,.0,-.04,.095,.08],[s*.44,-.26,-.08,.08,.065],[s*.38,-.52,-.04,.035,.03],[s*.34,-.62,-.02,.005,.005]],12)
   lock(tail,mHair2,[[s*.30,.12,.05,.05,.04],[s*.42,-.12,-.02,.055,.045],[s*.40,-.42,-.04,.025,.02],[s*.36,-.54,-.02,.004,.004]],10)
   // Glowing cyan earcups
   put(head,cyl,mNeon,s*.355,-.01,-.01,.07,.04,.07,0,0,Math.PI/2)
  }
  ring(head,mNeon,.365,.018,0,.04,0,0,0,1,1.02)
  for(let k=-2;k<=2;k++)put(head,gemGeo,k%2?mNeon:mWhite,k*.085,.39-.025*Math.abs(k),.16-.025*Math.abs(k),.032,.11-.018*Math.abs(k),.024,0,0,-k*.16)
 }
 if(id===1){ // KAEL — swept flame spikes + obsidian tech headband + fiery shoulder sparks
  for(let k=-3;k<=3;k++){
   const a=k*.33,hgt=.38+.07*(3-Math.abs(k))
   lock(head,k%2?mHair2:mHair,[[Math.sin(a)*.2,.24,-.04,.095,.075],[Math.sin(a)*.29,.38,-.09,.075,.055],[Math.sin(a)*.36,.24+hgt,-.18,.035,.025],[Math.sin(a)*.4,.30+hgt,-.24,.005,.005]],10)
  }
  ring(head,mDark,.355,.038,0,.11,0,Math.PI/2-.14,0,1.02,.98)
  put(head,gemGeo,mNeon,0,.13,.355,.045,.072,.02)
  for(const s of [-1,1])put(chest,gemGeo,mNeon,s*.24,.30,.02,.045,.085,.04,0,0,-s*.4)
  lock(tail,mHair2,[[0,.1,-.04,.09,.06],[0,-.1,-.15,.07,.045],[0,-.34,-.22,.03,.02],[0,-.48,-.26,.004,.004]],10)
 }
 if(id===2){ // ZEPHYR — windblown mint spikes + sleek neon aviator goggles + flowing translucent scarf
  for(let k=-2;k<=2;k++){
   lock(head,k%2?mHair2:mHair,[[k*.12,.28,.02,.09,.07],[k*.18+.06,.37,-.05,.07,.055],[k*.24+.14,.42,-.16,.025,.02],[k*.28+.18,.44,-.22,.004,.004]],10)
  }
  // Neon aviator goggles resting on forehead
  ring(head,mDark,.105,.02,-.13,.21,.30,.22,-.22,1.1,.85)
  ring(head,mDark,.105,.02,.13,.21,.30,.22,.22,1.1,.85)
  put(head,sphere,unlit(0x88ffee),.13,.21,.305,.088,.068,.014,.22,.22,0)
  put(head,sphere,unlit(0x88ffee),-.13,.21,.305,.088,.068,.014,.22,-.22,0)
  ring(head,mDark,.355,.022,0,.19,-.02,Math.PI/2-.18,0,1.02,.98)
  // Translucent holographic wind scarf trailing behind (moves with cape bone!)
  const mScarf=unlit(0x55ffd2,.72)
  ring(chest,mScarf,.17,.048,0,.31,0,Math.PI/2,0,1.12,1.02)
  for(const s of [-1,1]){
   lock(cape,mScarf,[[s*.08,.0,0,.06,.025],[s*.22,-.12,-.12,.08,.02],[s*.38,-.24,-.26,.075,.018],[s*.48,-.36,-.34,.025,.01],[s*.52,-.42,-.38,.004,.004]],10)
  }
 }
 if(id===3){ // TITAN — adorable horned bronze-gold tech hoodie + glowing crystal horns (NO messy beard!)
  const hood=new T.SphereGeometry(1,26,18,0,Math.PI*2,0,2.15)
  put(head,hood,mJacket,0,.04,-.05,.405,.385,.395,-.52,0,0)
  ring(head,mNeon,.365,.02,0,.03,.12,.18,0,1.02,.95)
  // Glowing amber crystal horns
  for(const s of [-1,1]){
   lock(head,mNeon,[[s*.26,.26,.02,.072,.065],[s*.34,.40,.01,.052,.048],[s*.32,.53,.0,.022,.02],[s*.28,.58,0,.005,.005]],10)
   put(chest,gemGeo,mNeon,s*.29,.27,0,.085,.095,.085,0,0,-s*.35) // glowing crystal shoulder plates
  }
  put(cape,gemGeo,mNeon,0,-.14,-.08,.09,.12,.03)
 }
 if(id===4){ // VOLT — cyber cat-ear headphones + bouncy lavender twin ponytails + yellow bolt clips
  ring(head,mDark,.368,.024,0,.04,0,0,0,1.02,1.02)
  for(const s of [-1,1]){
   // Earcups + glowing cat ears
   put(head,cyl,mDark,s*.36,-.02,-.01,.08,.045,.08,0,0,Math.PI/2)
   put(head,cyl,mNeon,s*.385,-.02,-.01,.05,.012,.05,0,0,Math.PI/2)
   put(head,cone,mDark,s*.22,.40,.02,.105,.21,.075,0,0,-s*.32)
   put(head,cone,mNeon,s*.22,.39,.045,.055,.12,.03,0,0,-s*.32)
   // Yellow lightning hair clips on bangs
   bolt(head,mNeon,s*.20,.19,.28,.16,s*.25)
   // Sculpted bouncy twin ponytails attached to tail bone so they bounce at 60fps!
   lock(tail,mHair,[[s*.28,.20,.0,.105,.095],[s*.44,.04,-.05,.125,.105],[s*.48,-.18,-.10,.105,.09],[s*.40,-.36,-.06,.065,.055],[s*.52,-.44,-.04,.012,.012]],12)
   lock(tail,mHair2,[[s*.34,.10,.02,.06,.055],[s*.46,-.14,-.06,.07,.06],[s*.44,-.34,-.04,.035,.03],[s*.50,-.40,-.02,.008,.008]],10)
  }
 }

 // ---- SMOOTH CHUBBY LIMBS & CHUNKY SNEAKERS ----
 for(const {s,thigh,shin,foot,arm,fore,hand} of limbs){
  thigh.position.x=s*.125;shin.position.y=-LEG;foot.position.y=-LEG
  arm.position.set(s*.225*W,.235,0);fore.position.y=-ARM1;hand.position.y=-ARM2
  put(thigh,sphere,girl?mSkin:mBottom,0,-.14,0,.115,.165,.115)
  put(shin,sphere,girl?mDark:mSkin,0,-.15,0,.098,.175,.098)
  if(girl)ring(shin,mNeon,.098,.014,0,-.04,0,Math.PI/2)                           // thigh-high neon sock band
  // Chunky stylish sneaker
  put(foot,sphere,mShoe,0,-.04,.065,.13,.095,.185)
  put(foot,sphere,mWhite,0,-.095,.065,.136,.032,.192)
  put(foot,sphere,mNeon,0,-.08,.07,.138,.016,.194)
  // Sleeved arm + smooth forearm + cute hand
  put(arm,sphere,mJacket,0,-.13,0,.112*(titan?1.18:1),.168,.112*(titan?1.18:1))
  put(fore,sphere,mSkin,0,-.11,0,.095,.155,.095)
  ring(fore,mNeon,.096,.016,0,-.18,0,Math.PI/2)
  put(hand,sphere,id===4||id===2?mDark:mSkin,0,0,0,.105,.098,.105)
 }

 // ---- SLEEK ELEMENTAL IONIC SPARK RACKET ----
 tube(grip,mDark,.024,[[0,-.11,0],[0,.16,0]],6)
 ring(grip,mNeon,.034,.01,0,0,0,Math.PI/2)
 tube(grip,mNeon,.015,[[0,.15,0],[0,.62,0]],6)
 const hoop=ring(rim,mNeon,.176,.022,0,0,0);hoop.scale.y=1.31
 const innerHoop=ring(rim,mDark,.162,.01,0,0,0);innerHoop.scale.y=1.31
 for(let j=-4;j<=4;j++){
  const x=j*.034,y=.16*Math.sqrt(1-j*j/25)
  tube(rim,unlit(0xeef6ff,.75),.003,[[x,-y*1.31,0],[x,y*1.31,0]],2)
  tube(rim,unlit(0xeef6ff,.75),.003,[[-y,x*1.31,0],[y,x*1.31,0]],2)
 }
 put(rim,gemGeo,glow,0,0,.008,.032,.045,.015)

 return {eyes,hipHeight:.70,leg1:LEG,leg2:LEG,arm1:ARM1,arm2:ARM2}
}
