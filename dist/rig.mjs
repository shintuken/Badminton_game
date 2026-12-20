import {idleChargeStance} from './charge-feel.mjs'
import * as T from './three.module.min.js'
import {dressLegend} from './legends.mjs'
const v=(...a)=>new T.Vector3(...a),up=v(0,1,0),down=v(0,-1,0),clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const paint=new Map(),orb=new T.SphereGeometry(1,14,10),jewel=new T.OctahedronGeometry(1)
function material(c){
 if(!paint.has(c))paint.set(c,new T.MeshToonMaterial({color:c,side:T.DoubleSide,fog:false}))
 return paint.get(c)
}
function add(parent,g,c,x=0,y=0,z=0){
 const o=new T.Mesh(g,typeof c==='number'?material(c):c);parent.add(o);o.position.set(x,y,z);return o
}
function oval(p,c,x,y,z,a,b,d,geo=orb){let o=add(p,geo,c,x,y,z);o.scale.set(a,b,d);return o}
// Cross sections follow a sculpted centerline. Each row gives x,y,z and two radii.
function form(p,c,rows,n=10){
 const verts=[],idx=[]
 for(let i=0;i<rows.length;i++){
  const [x,y,z,w,d]=rows[i]
  for(let j=0;j<n;j++){
   const t=j*2*Math.PI/n
   verts.push(x+w*Math.sin(t),y,z+d*Math.cos(t))
   if(i){let a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return add(p,g,c)
}
function line(p,c,r,...points){
 const path=new T.CatmullRomCurve3(points.map(t=>v(...t)))
 return add(p,new T.TubeGeometry(path,points.length*2,r,5,false),c)
}
function shard(p,c,x,y,z,w,h,d,angle=0){const o=oval(p,c,x,y,z,w,h,d,jewel);o.rotation.z=angle;return o}
export function champion(id,h){
 const titan=id===3,girl=id===0||id===4,root=new T.Group(),bones=[]
 function bone(p,name,x=0,y=0,z=0){const b=new T.Bone();b.name=name;b.position.set(x,y,z);bones.push(b);p.add(b);return b}
 const unit=titan?1.12:id===2?.99:1.035
 root.scale.setScalar(unit);root.userData.actor=true
 const hip=bone(root,'Hips',0,1.05,0),chest=bone(hip,'Spine',0,.22,0),head=bone(chest,'Head',0,.69,0)
 const width=titan?.39:girl?.236:.29
 const armor=[0x2561ac,0x99271b,0x11604f,0x86603c,0x52228f][id],deep=[0x122954,0x421824,0x102a32,0x382c32,0x251337][id]
 const trim=id===0?0xc5ebff:id===2?0xb19868:0xf0b24f,ink=0x151323,skin=id===1?0xd88a60:0xffc6a6
 const hair=[0xe1ecff,0xc32713,0xd6ded7,0x735338,0x471a6b][id],shade=[0x89abe0,0x791c1a,0x839991,0x342729,0x28103f][id]
 const light=[0xffffff,0xff7831,0xeafffb,0xffc064,0xb760eb][id]
 const glow=new T.MeshBasicMaterial({color:h.color}),gold=new T.MeshBasicMaterial({color:0xffdf97})
 const waist=girl?.148:width*.72
 // Weighted flexible undersuit between pelvis and spine.
 const body=form(root,deep,[[0,.92,0,.13,.11],[0,1.02,0,waist+.06,.15],[0,1.16,0,waist,.128],[0,1.3,0,waist+.02,.14],[0,1.51,0,width,.175],[0,1.68,0,width,.14],[0,1.75,0,.09,.09]],16)
 const geo=body.geometry,indices=[],weights=[]
 for(let j=0;j<geo.attributes.position.count;j++){
  const w=ease((geo.attributes.position.getY(j)-1.02)/.38)
  indices.push(0,1,0,0);weights.push(1-w,w,0,0)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 root.remove(body);const suit=new T.SkinnedMesh(geo,body.material);root.add(suit);suit.frustumCulled=false
 form(chest,armor,[[0,.012,0,waist,.14],[0,.2,.01,width,.18],[0,.31,.008,width*1.08,.19],[0,.41,0,width,.155],[0,.46,0,.12,.107]],14)
 oval(hip,trim,0,.055,0,waist+.058,.047,.172)
 oval(chest,titan?deep:skin,0,.51,0,.09,.145,.09)
 for(const side of [-1,1]){
  for(const z of [-1,1]){
   line(chest,trim,.019,[0,.14,z*.18],[side*width*.63,.275,z*.17],[side*width,.435,z*.07])
   shard(chest,glow,0,.245,.201*z,.051,.09,.02)
  }
  for(let j=0;j<3;j++){
   const x=side*(waist+.028+j*.02)
   shard(hip,j===1?trim:armor,x,.005-j*.082,-.02,.095,.205,.157,side*.39)
  }
 }
 // Face, layered hair and hero-specific headgear
 if(!titan){
  form(head,skin,[[0,-.217,.092,.026,.035],[0,-.169,.036,.114,.127],[0,-.076,.013,.181,.169],[0,.041,0,.197,.191],[0,.158,0,.174,.15],[0,.218,0,.02,.02]],24)
  for(const s of [-1,1]){
   oval(head,skin,s*.189,-.044,-.005,.038,.068,.029)
   const eye=bone(head,'Eye'+s,s*.083,-.045,.175);eye.rotation.y=s*.39;eye.rotation.z=s*.15
   oval(eye,0xfff8ed,0,0,0,.065,.033,.014)
   oval(eye,ink,-s*.009,0,.012,.027,.034,.01)
   oval(eye,glow,-s*.009,-.006,.018,.021,.025,.007)
   oval(eye,ink,-s*.009,.003,.024,.012,.019,.005)
   oval(eye,0xffffff,-s*.016,.01,.03,.007,.008,.003)
   line(eye,ink,.008,[-s*.06,.01,.009],[0,.031,.018],[s*.071,.027,.002])
   line(eye,shade,.011,[-s*.055,.049,.007],[s*.02,.071,.006],[s*.06,.064,-.004])
  }
  shard(head,0xe59d80,0,-.09,.178,.014,.028,.018)
  line(head,0x9b4947,.005,[-.038,-.138,.174],[0,-.142,.177],[.038,-.137,.174])
  oval(head,shade,0,.072,-.048,.222,.221,.213)
  for(let j=-5;j<=5;j++){
   const s=j/5,x=s*.19,tip=id===1?.22+.13*Math.cos(j*2):id===2?.11+.067*Math.sin(j):.035+.05*Math.cos(j*1.6)
   form(head,j%3?hair:light,[[x+.04,tip,.213-.11*s*s,.002,.003],[x,.147,.16-.086*s*s,.055,.053],[x*.69,.235,.07,.069,.105],[x*.54-.072,.29+(id===1?.12:0)-s*s*.075,-.042,.002,.003]],8)
  }
  for(const s of [-1,1]){
   form(head,hair,[[s*.17,girl?-.31:-.117,.13,.002,.001],[s*.193,.01,.081,.044,.084],[s*.148,.185,.06,.082,.087],[s*.1,.256,0,.001,.001]])
   shard(head,trim,s*.194,-.133,.012,.019,.06,.019)
  }
  for(let j=-3;j<=3;j++){
   const f=j/3
   form(head,j%2?hair:shade,[[f*.24,id===1?.08:-.2,-.255,.002,.002],[f*.17,.075,-.164,.084,.111],[f*.205,.197,-.111,.065,.09],[f*.245,.244+(id===1?.14:0),-.235,.001,.001]],8)
  }
 }else{
  form(head,armor,[[0,-.235,.055,.105,.104],[0,-.12,0,.21,.218],[0,.13,0,.222,.22],[0,.248,0,.132,.14],[0,.29,0,0,0]],8)
  for(const s of [-1,1]){
   shard(head,deep,s*.095,.001,.201,.139,.067,.042,s*.28)
   shard(head,gold,s*.09,.001,.237,.104,.02,.015,s*.28)
   shard(head,trim,s*.176,.08,.104,.062,.214,.12,s*.12)
  }
  shard(head,trim,0,.116,.219,.035,.196,.041)
 }
 const tail=bone(head,'Mantle',0,.08,-.16)
 if(id===0){
  for(let j=-2;j<=2;j++)shard(head,j%2?trim:glow,j*.067,.173-Math.abs(j)*.022,.199-.01*j*j,.042,.137-.022*Math.abs(j),.034,-j*.27)
  for(let j=-4;j<=4;j++){
   const x=j*.058,l=.77+.17*Math.cos(j*1.7)
   form(tail,j%3?hair:shade,[[x*1.48-.1,-l,-.315,.001,.001],[x*1.33,-l*.76,-.305,.07,.07],[x*.83,-.39,-.239,.093,.089],[x*.72,-.16,-.08,.092,.112],[x*.49,.121,.01,.036,.053]])
  }
 }
 if(id===4){
  oval(head,hair,0,.25,-.139,.146,.143,.139)
  oval(head,trim,0,.273,-.201,.15,.047,.125)
  for(let j=0;j<10;j++)oval(tail,j%2?hair:shade,.082*Math.sin(j*2.5),.262-.098*j,-.15-.15*Math.sin(.35*j),.142-j*.008,.14-j*.006,.137-j*.006)
  shard(tail,glow,0,-.79,-.12,.071,.149,.066)
  for(const s of [-1,1])shard(head,trim,s*.104,.137,.179,.037,.161,.034,-s*.88)
  shard(head,glow,0,.079,.219,.033,.062,.025)
 }
 if(id===2){
  form(head,ink,[[0,-.251,0,.11,.125],[0,-.128,0,.185,.214],[0,-.086,0,.196,.205]],16)
  oval(chest,armor,0,.47,0,.246,.112,.24)
 }
 const cape=bone(chest,'Cloth',0,.4,-.132)
 for(let j=-1;j<=1;j++){
  const len=[1.02,1.15,.76,.66,.96][id]-.12*Math.abs(j)
  form(cape,id===2?0x169878:j===0?armor:deep,[[j*.35,-len,-.38,.002,.002],[j*.21,-len*.7,-.29,.177,.039],[j*.122,-.26,-.125,.136,.038],[j*.11,0,0,.107,.05]],6)
  shard(cape,j===0?glow:trim,j*.207,-len*.69,-.334,.033,.142,.015,j*.28)
 }
 const limbs=[]
 for(const s of [-1,1]){
  const thigh=bone(hip,'Thigh'+s,s*.131,0,0),shin=bone(thigh,'Knee'+s,0,-.49,0),foot=bone(shin,'Ankle'+s,0,-.48,0)
  const arm=bone(chest,'Shoulder'+s,s*width,.325,0),fore=bone(arm,'Elbow'+s,0,-.386,0),hand=bone(fore,'Wrist'+s,0,-.344,0)
  const r=titan?.156:girl?.091:.112
  for(const [b,l,radius,color] of [[thigh,.49,r*1.18,deep],[shin,.48,r,armor],[arm,.386,r*.85,titan?deep:girl?armor:skin],[fore,.344,r*.77,deep]]){
   form(b,color,[[0,-l,0,radius*.63,radius*.66],[0,-l*.69,0,radius*.82,radius*.85],[0,-l*.31,0,radius,radius],[0,0,0,radius*.83,radius*.9]])
   oval(b,color,0,0,0,radius*.89,radius*.89,radius*.89)
  }
  oval(foot,deep,0,-.046,.074,.105,.086,.183)
  oval(foot,trim,0,-.097,.071,.108,.034,.187)
  shard(shin,trim,0,-.15,.089,.078,.238,.047)
  shard(shin,armor,0,.002,.096,.097,.126,.076)
  shard(fore,armor,s*r*.48,-.146,.015,r*.77,.196,r*.84)
  oval(fore,trim,0,-.28,0,r*.76,.033,r*.79)
  oval(hand,deep,0,0,0,.073,.071,.076)
  const shoulder=titan?.241:id===1?.177:.122
  oval(chest,armor,s*width,.347,0,shoulder,shoulder*.91,shoulder)
  for(let j=0;j<3;j++){
   const a=s*(width+.041+j*.044)
   shard(chest,j===1?trim:armor,a,.414-j*.061,0,shoulder*.96,shoulder*.68,shoulder*1.14,-s*.44)
   if(id!==2)shard(chest,j===1?glow:trim,a+s*.046,.463-j*.065,-.04,.045,id===1?.193:.125,.055,-s*.78)
  }
  if(titan)for(let j=0;j<3;j++)shard(fore,j===1?gold:armor,s*.048,-.07-j*.084,0,.183,.116,.18)
  limbs.push({s,thigh,shin,foot,arm,fore,hand})
 }
 const grip=bone(limbs[0].hand,'Grip'),rim=bone(grip,'SweetSpot',0,.85,0)
 line(grip,ink,.028,[0,-.108,0],[0,.19,0])
 for(let j=0;j<4;j++)oval(grip,titan?trim:skin,.013,-.045+j*.031,.016,.039,.014,.028)
 line(grip,trim,.014,[0,.16,0],[0,.637,0])
 const hoop=add(rim, new T.TorusGeometry(.168,.015,6,32),glow);hoop.scale.y=1.31
 for(let j=-3;j<=3;j++){
  const x=j*.042,y=.162*Math.sqrt(1-j*j/16)
  line(rim,0xe7f6ff,.003,[x,-y*1.31,0],[x,y*1.31,0])
  line(rim,0xe7f6ff,.003,[-y,x*1.31,0],[y,x*1.31,0])
 }
 const chibi=dressLegend(id,h,{root,hip,chest,head,limbs,grip,rim,tail,cape,suit,bones,glow})
 const charged=new Map()
 root.traverse(o=>{
  if(!o.isMesh)return
  o.userData.rigPart=true
  if(!o.material.isMeshToonMaterial&&!o.material.isMeshStandardMaterial)return
  if(!charged.has(o.material)){
   const m=o.material.clone()
   m.emissive.setHex(h.color);m.emissiveIntensity=0
   charged.set(o.material,m)
  }
  o.material=charged.get(o.material)
 })
 root.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);suit.bind(skeleton)
 return {root,hip,chest,head,limbs,grip,rim,tail,cape,skeleton,suit,unit,glow,charged,chibi,track:{speed:0,step:0,wind:0}}
}
// Two-bone analytic IK. Targets are in the shoulder/hip parent's space.
function solve(a,b,target,pole,l1,l2){
 const axis=target.clone().sub(a.position),d=Math.min(l1+l2-.0001,Math.max(.09,axis.length()))
 axis.normalize()
 const along=(l1*l1+d*d-l2*l2)/(2*d)
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const upper=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along)))
 const lower=axis.multiplyScalar(d).sub(upper)
 a.quaternion.setFromUnitVectors(down,upper.normalize())
 b.quaternion.copy(a.quaternion).invert().multiply(new T.Quaternion().setFromUnitVectors(down,lower.normalize()))
}
export function animate(r,p,b,phase,time,dt){
 const {hip,chest,head,limbs,track:t}=r
 const delta=Math.hypot(p.x-(t.x??p.x),p.z-(t.z??p.z))
 t.x=p.x;t.z=p.z
 const smooth=dt?1-Math.exp(-dt*19):1
 const moving=delta<1&&dt>0&&['serve','rally'].includes(phase)
 t.speed+=((moving?Math.min(1,delta/dt/5):0)-t.speed)*smooth
 if(moving)t.step+=delta*(p.dash>0?1.95:3.3)
 const run=t.speed,step=Math.sin(t.step),breath=Math.sin(time*3+p.id)
 const incoming=phase==='rally'&&b&&b.from!==p.i
 const ready=incoming&&Math.hypot(b.x-p.x,b.z-p.z)<3.3&&b.y>1.25
 const hit=p.swing>0&&!p.pending&&p.last&&b?.from===p.i
 const low=hit&&(['serve','net','drop','drive'].includes(p.last)||b.sy<1.22)
 const age=hit?.34-p.swing:1
 const strike=hit?1-ease(age/.174):0,follow=hit?ease(age/.14)*(1-ease((age-.145)/.195)):0
 t.wind=idleChargeStance(p,phase)?0:t.wind+((ready?1:0)-t.wind)*smooth
 const wind=hit?0:t.wind,high=low?0:strike,reach=low?strike+.52*follow:0
 const jump=high*(r.chibi?(p.last==='smash'||p.last==='ultimate'?.42:.34):(p.last==='smash'||p.last==='ultimate'?.16:.055))
 const forward=(p.i?1:-1)*(p.dz||0),side=(p.i?1:-1)*(p.dx||0),fwdLean=Math.max(0,forward)
 hip.position.set(.038*step*run,(r.chibi?r.chibi.hipHeight:1.002)+.014*breath+.055*step*step*run-.14*reach-.05*wind+jump,.07*reach)
 chest.rotation.set(.08+.13*run*fwdLean+.4*reach+.22*follow-.19*wind,-.51*wind+.52*follow+.12*step*run,.085*side*run-.13*high)
 head.rotation.set(-.06-chest.rotation.x*.72-(incoming?.13*clamp(b.y-1):0),-.71*chest.rotation.y+.06*side,-chest.rotation.z*.7)
 if(r.chibi&&!hit){const dash=p.dash>0?1:0;chest.rotation.x+=(.08*run+.12*dash)*fwdLean;head.rotation.z+=.035*breath-.055*side*run;head.rotation.x-=.045*dash*fwdLean}
 r.cape.rotation.set(.08+.48*run+.35*(p.dash>0?1:0)+.08*breath+.32*strike,.22*step*run-.38*follow,.08*breath+.24*side)
 r.tail.rotation.set(.10+.34*run+.42*(p.dash>0?1:0)+.45*jump+.06*breath,.14*breath+.42*follow-.25*wind,.12*Math.sin(time*4.2)+.26*side)
 for(const {s,thigh,shin,foot,arm,fore,hand} of limbs){
  const stride=s*step*run,lift=Math.max(0,s*Math.cos(t.step))*run
  const ankle=v(s*(.263-.076*run)+stride*side*.28,.135+.195*lift+jump,s*.087+stride*forward*.33-s*.265*reach).sub(hip.position)
  solve(thigh,shin,ankle,v(.2*s,0,1),r.chibi?.leg1??.49,r.chibi?.leg2??.48)
  foot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(.47*lift,s*.17,0)))
  const dest=v(s*.395,.052+.053*run,.366-.17*stride)
  if(s<0){
   dest.lerp(v(-.51,.771,-.14),wind)
   dest.lerp(low?v(-.56,-.199,.458):v(-.365,.931,.342),strike)
   dest.lerp(low?v(-.065,.25,.595):v(.254,.138,.413),follow)
  }else dest.lerp(v(.42,.46,.51),wind).lerp(v(.56,.002,-.22),clamp(strike+follow))
  if(r.chibi)dest.multiplyScalar(.80)
  // In chest coordinates the wrist lies at the intersection of the reach and racket spheres.
  let direction
  if(s<0&&strike>0&&p.last!=='serve'&&[b.sx,b.sy,b.sz].every(Number.isFinite)){
   const target=chest.worldToLocal(v(b.sx,b.sy,b.sz))
   const axis=target.clone().sub(arm.position),d=axis.length()
   if(d>.29&&axis.z>-.32){
    axis.normalize()
    const reach=r.chibi?r.chibi.arm1+r.chibi.arm2-.035:.69,along=(reach**2+d*d-.85**2)/(2*d)
    const bend=dest.clone().sub(arm.position)
    bend.addScaledVector(axis,-bend.dot(axis)).normalize()
    const wrist=arm.position.clone().addScaledVector(axis,Math.min(reach,along))
      .addScaledVector(bend,Math.sqrt(Math.max(0,reach**2-along**2)))
    dest.lerp(wrist,strike)
    direction=target.sub(wrist).normalize()
   }
  }
  solve(arm,fore,dest,v(s*.8,-.95,-.74),r.chibi?.arm1??.386,r.chibi?.arm2??.344)
  hand.quaternion.copy(arm.quaternion).multiply(fore.quaternion).invert()
  if(s<0){
   const aim=v(-.52,.76,.43).lerp(v(.53,.19,-.85),wind).lerp(low?v(-.42,-.28,.82):v(-.18,.92,.34),strike).lerp(low?v(.43,.56,.62):v(.83,-.44,.27),follow).normalize()
   if(direction)aim.lerp(direction,strike).normalize()
   hand.quaternion.multiply(new T.Quaternion().setFromUnitVectors(up,aim))
   r.grip.rotation.y=.52*wind-.34*follow
  }
 }
 if(r.chibi){const blink=Math.pow(Math.max(0,Math.cos(time*1.75+p.id*1.3+1.0)),125);for(const eye of r.chibi.eyes)eye.scale.y=(1-.91*blink)*(p.id===0?.93:.88)}
 for(const mat of r.charged.values())mat.emissiveIntensity=p.rage>=100?.32+.15*Math.sin(time*7):0
 r.glow.color.setHex(p.h.color).lerp(new T.Color(0xffffff),p.rage>=100?.42+.3*Math.sin(time*7):.05)
 r.root.updateWorldMatrix(true,true);r.skeleton.update()
}
