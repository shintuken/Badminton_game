// Original V3.0 Lyra / Kael character sculpts. All dimensions are in the existing
// skeleton's local units; the gameplay capsule, contact and stroke timing are unchanged.
import * as T from './three.module.min.js'
const V=(x,y,z)=>new T.Vector3(x,y,z)
const sphere=new T.SphereGeometry(1,24,18),small=new T.SphereGeometry(1,16,12),diamond=new T.OctahedronGeometry(1)
const palette=new Map()
function mat(c,metal=.05,rough=.5){
 const key=[c,metal,rough].join()
 if(!palette.has(key))palette.set(key,new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough,side:T.DoubleSide}))
 return palette.get(key)
}
function mesh(p,g,c,x=0,y=0,z=0,metal=.05){const o=new T.Mesh(g,typeof c==='number'?mat(c,metal):c);o.position.set(x,y,z);p.add(o);return o}
function ell(p,c,x,y,z,a,b,d,metal=.05,geo=sphere){const o=mesh(p,geo,c,x,y,z,metal);o.scale.set(a,b,d);return o}
function gem(p,c,x,y,z,a,b,d,rot=0){const o=ell(p,c,x,y,z,a,b,d,.35,diamond);o.rotation.z=rot;return o}
function loft(p,c,rows,n=24,metal=.05){
 const xyz=[],idx=[]
 for(let k=0;k<rows.length;k++){
  const [x,y,z,w,d]=rows[k]
  for(let j=0;j<n;j++){const t=j*Math.PI*2/n;xyz.push(x+w*Math.sin(t),y,z+d*Math.cos(t))
   if(k){const a=(k-1)*n+j,b=(k-1)*n+(j+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,c,0,0,0,metal)
}
// A smooth tapered lock / ribbon sculpt. Cross section follows the curved centerline.
function strand(p,c,points,n=12,metal=.03){
 const curve=new T.CatmullRomCurve3(points.map(a=>V(...a.slice(0,3)))),xyz=[],idx=[],N=(points.length-1)*5
 for(let k=0;k<=N;k++){
  const t=k/N,u=t*(points.length-1),i=Math.min(points.length-2,Math.floor(u)),f=u-i
  const pos=curve.getPoint(t),dir=curve.getTangent(t),a=V(0,0,1).cross(dir).normalize(),b=dir.clone().cross(a).normalize()
  const w=T.MathUtils.lerp(points[i][3],points[i+1][3],f),d=T.MathUtils.lerp(points[i][4],points[i+1][4],f)
  for(let j=0;j<n;j++){
   const q=pos.clone().addScaledVector(a,w*Math.cos(j*2*Math.PI/n)).addScaledVector(b,d*Math.sin(j*2*Math.PI/n));xyz.push(...q.toArray())
   if(k){const m=(k-1)*n+j,l=(k-1)*n+(j+1)%n;idx.push(m,l,m+n,l,l+n,m+n)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,c,0,0,0,metal)
}
function tube(p,c,r,points){const path=new T.CatmullRomCurve3(points.map(a=>V(...a)));return mesh(p,new T.TubeGeometry(path,Math.max(8,points.length*4),r,8,false),c)}
// Rounded plate made from a 2D curved perimeter, beveled into real 3D geometry.
function plate(p,c,pts,x,y,z,scale=1,angle=0,metal=.3){
 const sh=new T.Shape();sh.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)sh.lineTo(...pts[i]);sh.closePath()
 const o=mesh(p,new T.ExtrudeGeometry(sh,{depth:.021,bevelEnabled:true,bevelThickness:.018,bevelSize:.017,bevelSegments:3,steps:1,curveSegments:8}),c,x,y,z,metal)
 o.scale.setScalar(scale);o.rotation.z=angle;return o
}
function almond(p,c,z,w,h,bulge=.015,y=-.005){
 const pos=[0,y,z+bulge],idx=[],n=40
 for(let i=0;i<n;i++){
  const t=i*Math.PI*2/n,x=Math.cos(t),ys=Math.sin(t)*(1-.37*Math.abs(x))
  pos.push(x*w,y+ys*h,z-.008*Math.abs(x))
 }
 for(let i=0;i<n;i++)idx.push(0,i+1,(i+1)%n+1)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,c)
}
const crest=[[-.13,.12],[0,.17],[.13,.12],[.105,-.01],[0,-.15],[-.105,-.01]]
const shinShape=[[-.103,.15],[.1,.15],[.083,-.10],[0,-.19],[-.075,-.10]]
export function dressChibi(id,h,{root,hip,chest,head,limbs,grip,rim,tail,cape,suit,bones,glow}){
 const ice=id===0,skin=ice?0xffcdb4:0xeeb38b,skinShade=ice?0xe7a38f:0xc17a5d
 const main=ice?0x2455af:0xad272a,dark=ice?0x172b57:0x592024,mid=ice?0x3675cf:0xdb4231
 const gold=ice?0xc3e5f5:0xf8ba57,shade=ice?0x7194ce:0x9a5625,white=ice?0xeaf4ff:0xffe19b
 const hair=ice?0xdceaff:0xca271c,hairShadow=ice?0x8fa5d2:0x7c161b,highlight=ice?0xf4f7ff:0xec502d
 const eyeColor=ice?0x237bad:0xb96c24,eyeLight=ice?0x49d8ff:0xf8ac4d
 const black=0x211b2a,boot=ice?0x1a345d:0x522324
 const old=[];root.traverse(o=>{if(o.isMesh&&o!==suit)old.push(o)});old.forEach(o=>o.removeFromParent())
 // Two skinned torso weights retained from the V2.9 rig. Add sculpted chest and flexible waist.
 suit.material=mat(dark);suit.visible=true
 root.userData.chibi=true
 // Soft and compact chest, stylized layered gold trim.
 loft(chest,main,[[0,-.04,0,.162,.125],[0,.04,0,.184,.153],[0,.16,.006,.23,.174],[0,.28,.005,ice?.265:.30,.19],[0,.37,0,ice?.25:.286,.164],[0,.44,0,.15,.115],[0,.47,0,.095,.087]],28,.12)
 ell(chest,skin,0,.49,0,.11,.14,.102)
 // chest finisher panel, clean heraldic diamond and a continuous V-shaped border
 plate(chest,dark,crest,0,.245,.177,1.05,0,.12)
 tube(chest,gold,.021,[[-.232,.355,.114],[-.162,.292,.172],[-.075,.233,.213],[0,.18,.216],[.075,.233,.213],[.162,.292,.172],[.232,.355,.114]])
 gem(chest,gold,0,.284,.225,.064,.091,.027)
 gem(chest,glow,0,.289,.252,.044,.068,.025)
 for(const s of [-1,1]){
  tube(chest,shade,.016,[[s*.15,.05,.128],[s*.187,.15,.158],[s*.225,.22,.125]])
  ell(chest,main,s*(ice?.242:.285),.335,0,ice?.15:.191,.128,.174,.18)
  const q=ell(chest,gold,s*(ice?.25:.29),.372,.015,ice?.151:.192,.077,.177,.45);q.rotation.z=-s*.15
  const r=ell(chest,mid,s*(ice?.266:.31),.406,-.005,ice?.124:.15,.058,.144,.22);r.rotation.z=-s*.19
  if(ice){gem(chest,glow,s*.306,.453,.032,.059,.133,.046,-s*.35);gem(chest,gold,s*.354,.387,.081,.044,.083,.028,-s*.63)}
  else plate(chest,gold,[[-.035,-.05],[.04,-.055],[.105,.05],[.027,.105]],s*.34,.42,.09,.74,-s*.22)
 }
 ell(hip,dark,0,-.015,0,.213,.144,.16)
 ell(hip,gold,0,.058,0,.211,.047,.177,.4)
 gem(hip,gold,0,.059,.19,.069,.068,.026)
 gem(hip,glow,0,.059,.213,.033,.041,.017)
 for(const s of [-1,1]){
  // Four broad rounded fabric panels, articulated separately from legs.
  const a=loft(hip,main,[[s*.236,-.25,.032,.045,.075],[s*.212,-.139,.022,.106,.115],[s*.17,-.032,.004,.117,.128],[s*.153,.028,0,.07,.1]],20,.08)
  tube(hip,gold,.015,[[s*.154,.014,.12],[s*.197,-.089,.147],[s*.238,-.238,.08]])
  if(ice)gem(hip,glow,s*.253,-.15,.09,.036,.112,.029,-s*.22)
 }
 const eyes=[]
 // Smooth sculpted head: fuller cheeks, small jaw, broad forehead, no angular plane.
 loft(head,skin,[[0,-.284,.063,.035,.043],[0,-.249,.049,.122,.13],[0,-.181,.027,.232,.22],[0,-.085,.014,.306,.266],[0,.042,0,.329,.288],[0,.154,-.018,.313,.269],[0,.25,-.027,.253,.223],[0,.308,-.03,.14,.133],[0,.328,-.03,.002,.002]],40)
 for(const s of [-1,1]){
  ell(head,skin,s*.321,-.073,-.018,.054,.091,.045)
  ell(head,skinShade,s*.343,-.073,.001,.024,.056,.021)
  // Eyes rotate around a dedicated bone; vertical compression produces a clean blink.
  const eye=bones.find(b=>b.name==='Eye'+s);eye.position.set(s*.134,-.044,.256);eye.rotation.set(0,s*.29,s*.20);eyes.push(eye)
  almond(eye,black,.004,.121,.074,.027,0)
  almond(eye,0xfff5ea,.011,.109,.061,.028,-.006)
  ell(eye,eyeColor,-s*.009,-.007,.032,.057,.057,.016)
  ell(eye,eyeLight,-s*.009,-.019,.045,.046,.042,.009)
  ell(eye,0x101827,-s*.009,.002,.053,.029,.040,.007)
  ell(eye,0xffffff,-s*.023,.025,.060,.012,.014,.004)
  ell(eye,0xdff4ff,s*.008,-.024,.060,.007,.008,.004)
  tube(eye,black,.013,[[-s*.112,.012,.013],[-s*.054,ice?.051:.041,.038],[s*.034,.057,.036],[s*.118,.026,.007]])
  if(ice)strand(eye,black,[[s*.081,.041,.011,.012,.007],[s*.107,.06,.009,.012,.006],[s*.132,.077,.003,.001,.001]],8)
  // eyebrows unaffected by eye blink
  strand(head,ice?0x6175a5:0x681c16,[[s*.041,ice?.073:.058,.296,.006,.006],[s*.132,ice?.119:.102,.289,.025,.013],[s*.202,.108,.255,.018,.011],[s*.258,.091,.195,.001,.001]],12)
  if(ice)gem(head,gold,s*.344,-.157,.007,.021,.056,.018)
 }
 ell(head,skin,0,-.105,.285,.035,.036,.037)
 ell(head,skinShade,0,-.133,.302,.024,.009,.009)
 almond(head,0x76363c,.263,.054,.018,.013,-.19)
 almond(head,0xffe5db,.272,.042,.008,.009,-.184)
 tube(head,ice?0x9e5354:0x8a493c,.004,[[-.047,-.190,.256],[-.012,-.214,.269],[.023,-.208,.268],[.055,-.182,.251]])
 if(ice)ell(head,0xf3a3a0,-.213,-.133,.239,.035,.015,.006)
 // Large clean hair masses and swept sculpted locks, lighter satiny bevels.
 ell(head,hairShadow,0,.108,-.074,.352,.304,.306,.03)
 ell(head,hair,0,.168,-.145,.349,.265,.27,.02)
 if(ice){
  // Curved split bang and side waves. Keep eyes and jaw clear.
  const locks=[
   [[-.025,.35,.02,.10,.11],[-.08,.294,.184,.144,.081],[-.186,.211,.284,.098,.049],[-.295,.148,.188,.061,.043],[-.34,.095,.113,.003,.002]],
   [[.018,.35,-.018,.11,.10],[.062,.288,.181,.125,.084],[.158,.215,.287,.105,.049],[.276,.146,.19,.061,.04],[.346,.084,.1,.002,.002]],
   [[-.20,.29,-.096,.12,.11],[-.315,.164,.009,.1,.088],[-.35,-.035,.049,.083,.072],[-.312,-.223,.077,.071,.055],[-.405,-.385,.071,.002,.002]],
   [[.20,.29,-.096,.12,.11],[.315,.164,.009,.1,.088],[.35,-.035,.049,.083,.072],[.312,-.223,.077,.071,.055],[.405,-.385,.071,.002,.002]],
  ]
  locks.forEach((l,i)=>strand(head,i<2?highlight:hair,l,18))
  for(const s of [-1,1]){
    strand(head,hair,[[s*.02,.366,.035,.061,.05],[s*.09,.31,.237,.092,.047],[s*.199,.233,.33,.066,.028],[s*.27,.167,.267,.027,.018],[s*.32,.132,.196,.001,.001]],16)
    strand(head,highlight,[[s*.216,.249,.08,.037,.03],[s*.326,.087,.122,.05,.037],[s*.322,-.099,.137,.039,.028],[s*.371,-.27,.124,.001,.001]],16)
  }
  for(let k=-3;k<=3;k++){
   const x=k*.105,len=.63+.10*Math.cos(k)
   strand(tail,k%3===0?hairShadow:hair,[[x*.6,.185,.018,.11,.088],[x,.02,-.10,.112,.094],[x*1.20,-.20,-.20,.12,.095],[x*1.31+.04,-.43,-.25,.091,.071],[x*1.2-.05,-len,-.218,.019,.015],[x*1.25-.1,-len-.09,-.19,.001,.001]],16)
  }
  // Silver circlet follows the head, ice gems with different heights.
  tube(head,gold,.027,[[-.31,.278,.183],[-.156,.312,.33],[0,.299,.332],[.156,.312,.33],[.31,.278,.183]])
  for(let k=-2;k<=2;k++){const s=k/2;gem(head,gold,k*.126,.349-.026*Math.abs(k),.343-.034*Math.abs(k),.054,.107-.013*Math.abs(k),.038,-s*.22);gem(head,glow,k*.126,.403-.032*Math.abs(k),.358-.034*Math.abs(k),.044,.108-.014*Math.abs(k),.027,-s*.22)}
 }else{
  // Swept flame-shaped quiff, built from rounded volumes rather than cones.
  const locks=[
   [[-.29,.15,-.025,.089,.073],[-.24,.31,.15,.132,.08],[-.16,.41,.21,.101,.057],[-.24,.52,.105,.047,.027],[-.325,.55,-.014,.001,.001]],
   [[-.13,.17,.236,.13,.08],[-.06,.30,.27,.144,.077],[.055,.37,.207,.11,.052],[.11,.48,.071,.042,.025],[.073,.55,-.021,.001,.001]],
   [[.024,.12,.247,.058,.044],[.107,.267,.285,.133,.077],[.214,.385,.13,.106,.051],[.284,.44,-.024,.041,.026],[.267,.53,-.102,.001,.001]],
   [[.17,.143,.198,.103,.077],[.275,.267,.122,.117,.075],[.36,.34,.012,.08,.054],[.404,.402,-.116,.032,.021],[.39,.46,-.18,.001,.001]],
   [[-.314,.04,-.017,.063,.062],[-.34,.21,-.075,.102,.084],[-.39,.27,-.17,.064,.046],[-.48,.34,-.21,.001,.001]],
   [[.28,.036,-.065,.073,.066],[.38,.19,-.09,.105,.072],[.422,.24,-.20,.062,.048],[.48,.34,-.26,.001,.001]],
   [[-.11,.22,-.24,.14,.092],[-.16,.38,-.24,.14,.11],[-.13,.49,-.31,.08,.053],[-.24,.56,-.38,.001,.001]],
   [[.11,.24,-.27,.14,.102],[.17,.38,-.25,.135,.11],[.23,.47,-.31,.074,.055],[.25,.54,-.39,.001,.001]]
  ]
  locks.forEach((l,i)=>strand(head,i===1||i===2?highlight:i>4?hairShadow:hair,l,18))
  // overlapping front locks with pointed swept tips and dark separation
  strand(head,hair,[[.017,.151,.29,.09,.029],[.082,.273,.341,.1,.036],[.185,.384,.256,.084,.039],[.247,.452,.126,.036,.022],[.221,.556,-.01,.001,.001]],18)
  strand(head,highlight,[[-.16,.18,.28,.058,.022],[-.151,.30,.34,.08,.032],[-.14,.399,.269,.06,.026],[-.21,.486,.17,.027,.018],[-.28,.53,.01,.001,.001]],18)
  for(const s of [-1,1])strand(head,hair,[[s*.325,.15,-.04,.066,.085],[s*.315,-.038,.02,.067,.055],[s*.28,-.13,.027,.001,.001]],14)
 }
 // Short fantasy mantle follows the same cloth bone; cannot interfere with feet.
 for(let j=-1;j<=1;j++){
  const l=ice?.48:.64
  const c=loft(cape,j===0?main:dark,[[j*.20,-l-.035*Math.abs(j),-.13,.015,.017],[j*.175,-l*.76,-.14,.126,.031],[j*.127,-.23,-.11,.133,.032],[j*.1,0,0,.123,.034]],18)
 }
 for(const {s,thigh,shin,foot,arm,fore,hand} of limbs){
  const leg=ice?.119:.143,ar=ice?.092:.121
  loft(thigh,dark,[[0,-.49,0,leg*.65,leg*.66],[0,-.38,0,leg*.87,leg*.84],[0,-.18,0,leg*1.04,leg*.96],[0,0,0,leg*.92,leg*.94]],22)
  // Soft knee articulation with rounded knee guards.
  ell(shin,dark,0,.005,0,leg*.77,leg*.8,leg*.79)
  loft(shin,main,[[0,-.48,0,.078,.09],[0,-.39,0,.099,.108],[0,-.20,0,leg*.86,leg*.87],[0,-.065,0,leg*.78,leg*.8],[0,.004,0,leg*.72,leg*.72]],22,.13)
  plate(shin,gold,shinShape,0,-.165,.104,ice?.90:1.04,0,.36)
  plate(shin,mid,shinShape,0,-.165,.136,ice?.69:.81,0,.17)
  gem(shin,glow,0,-.115,.164,.039,.078,.017)
  ell(shin,gold,0,-.329,0,.099,.030,.112,.35)
  // Sporty chunky shoe: heel, shaped toe, layered sole and laces.
  ell(foot,boot,0,-.055,.079,.13,.087,.192,.05)
  ell(foot,dark,0,-.096,.073,.134,.033,.197)
  ell(foot,white,0,-.084,.076,.135,.019,.199,.1)
  ell(foot,main,0,-.04,.151,.12,.065,.125,.13)
  for(let k=0;k<3;k++)tube(foot,gold,.008,[[-.067,-.002-k*.012,.08+k*.033],[0,.006-k*.012,.085+k*.033],[.067,-.002-k*.012,.08+k*.033]])
  loft(arm,ice?skin:skin,[[0,-.386,0,ar*.70,ar*.70],[0,-.275,0,ar*.80,ar*.81],[0,-.14,0,ar*.94,ar*.91],[0,0,0,ar*.86,ar*.87]],22)
  ell(fore,skin,0,0,0,ar*.7,ar*.7,ar*.7)
  loft(fore,dark,[[0,-.344,0,.066,.071],[0,-.276,0,.077,.079],[0,-.153,0,ar*.88,ar*.87],[0,-.065,0,ar*.92,ar*.92],[0,0,0,ar*.68,ar*.68]],22)
  ell(fore,main,0,-.125,.018,ar*.94,.118,ar*.93,.15)
  ell(fore,gold,0,-.24,0,.084,.033,.086,.36)
  plate(fore,mid,crest,0,-.12,.077,.57,0,.2)
  gem(fore,glow,0,-.103,.108,.025,.04,.013)
  // Closed hand with wrapped fingers, thumb opposite the four knuckles.
  ell(hand,dark,0,-.002,0,.083,.078,.073)
  if(s>0){for(let f=0;f<4;f++)ell(hand,skin,s*.025,-.045+f*.026,.042,.031,.019,.025,0,small);ell(hand,skin,-.055,.025,.036,.032,.029,.022,0,small)}
 }
 // Correct hand-fixed grip, racket head and string-bed. SweetSpot bone length remains identical.
 tube(grip,0x241e27,.026,[[0,-.113,0],[0,.165,0]])
 for(let f=0;f<6;f++)ell(grip,dark,0,-.087+f*.042,0,.029,.009,.029,.03,small)
 for(let f=0;f<4;f++)ell(grip,skin,.027,-.047+f*.031,.027,.041,.018,.033,.03,small)
 ell(grip,skin,-.036,.039,.025,.031,.042,.029,.03,small)
 tube(grip,gold,.014,[[0,.152,0],[0,.62,0]])
 const outer=mesh(rim,new T.TorusGeometry(.177,.016,8,40),glow);outer.scale.y=1.31
 const inner=mesh(rim,new T.TorusGeometry(.164,.007,6,40),gold);inner.scale.y=1.31
 for(let j=-4;j<=4;j++){const x=j*.034,y=.161*Math.sqrt(1-j*j/25);tube(rim,0xdcecf6,.0027,[[x,-y*1.31,0],[x,y*1.31,0]]);tube(rim,0xdcecf6,.0027,[[-y,x*1.31,0],[y,x*1.31,0]])}
 const compress=(bone,f)=>{for(const o of bone.children)if(o.isMesh){o.position.y*=f;o.scale.y*=f}}
 hip.position.y=.76;chest.position.y=.17;head.position.y=.615
 head.scale.setScalar(1.38)
 compress(hip,.8);compress(chest,.79);cape.position.multiplyScalar(.88)
 for(const {thigh,shin,foot,arm,fore,hand} of limbs){
  compress(thigh,.72);compress(shin,.73);compress(arm,.78);compress(fore,.78)
  shin.position.y=-.49*.72;foot.position.y=-.48*.73
  arm.position.y=.325*.79;arm.position.x*=.96;fore.position.y=-.386*.78;hand.position.y=-.344*.78
 }
 const a=suit.geometry.attributes.position
 for(let j=0;j<a.count;j++)a.setY(j,.76+(a.getY(j)-1.05)*.79)
 a.needsUpdate=true;suit.geometry.computeVertexNormals()
 return {eyes,hipHeight:.745,leg1:.49*.72,leg2:.48*.73,arm1:.386*.78,arm2:.344*.78}
}
