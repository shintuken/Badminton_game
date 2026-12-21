import * as T from './three.module.min.js'
import {batchStaticMeshes} from './mobile-optimize.mjs'

const sides = [-1, 1]
const blockCenters = [4.6, -4.6]
const blockLength = 6.1
const rowDepth = 1.04
const apronGap = .58
const firstRow = .63
const tierRise = .36
const firstTier = .37
const cushionHeight = .12
const seatsPerBlock = [[4, 3], [3, 4]]
export const courtHalfExtent = width => 3.725 * 1.45 * width
export const PORO_SEATS = sides.flatMap(side => seatsPerBlock.flatMap((rows,block) =>
 rows.flatMap((count,row)=>Array.from({length:count},(_,col)=>({side,block,row,col})))
))

const themes = [
 {stone:0x517687, trim:0xd5ac69, fabric:0x285e91, glow:0x83eaff, bright:0xd8fdff, roof:0x335776},
 {stone:0x392b31, trim:0xb86b38, fabric:0x811f34, glow:0xff6f27, bright:0xffd476, roof:0x291e27},
 {stone:0x416a5e, trim:0xb28a48, fabric:0x17695f, glow:0x40e5cc, bright:0xffce7b, roof:0x234f49},
 {stone:0x303252, trim:0x7772af, fabric:0x583589, glow:0xba65ff, bright:0x61edff, roof:0x201e3f},
]

function surfaceTextures() {
 if (typeof document === 'undefined') return {}
 function draw(paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  paint(ctx)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
 }
 const stone = draw(ctx => {
  ctx.fillStyle = '#777'
  ctx.fillRect(0, 0, 128, 128)
  for (let row = 0; row < 4; row++) for (let col = -1; col < 4; col++) {
   const x = col * 32 + row % 2 * 16, y = row * 32
   const tone = 190 + ((row * 37 + (col + 1) * 19) % 48)
   const bevel = ctx.createLinearGradient(x, y, x, y + 30)
   for (const [stop, value] of [[0, tone + 16], [.1, tone], [.9, tone - 8], [1, tone - 46]]) {
    bevel.addColorStop(stop, 'rgb(' + [value, value, value].join(',') + ')')
   }
   ctx.fillStyle = bevel
   ctx.fillRect(x + 1, y + 1, 30, 30)
  }
  for (let i = 0; i < 1400; i++) {
   ctx.fillStyle = i % 2 ? '#ffffff22' : '#00000018'
   ctx.fillRect((i * 53) % 128, (i * 29 + (i >> 7) * 11) % 128, 2, 1)
  }
 })
 const trim = draw(ctx => {
  ctx.fillStyle = '#ddd'
  ctx.fillRect(0, 0, 128, 128)
  for (let y = 0; y < 128; y += 16) {
   ctx.fillStyle = '#898989'
   ctx.fillRect(0, y, 128, 2)
   ctx.fillStyle = '#fff'
   ctx.fillRect(0, y + 2, 128, 2)
   ctx.strokeStyle = '#ababab'
   ctx.beginPath()
   for (let x = 0; x <= 128; x += 8) ctx.lineTo(x, y + 8 + (x % 16 ? 4 : 0))
   ctx.stroke()
  }
 })
 const fabric = draw(ctx => {
  ctx.fillStyle = '#dedede'
  ctx.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 128; i += 4) {
   ctx.fillStyle = '#ffffff80'
   ctx.fillRect(i, 0, 1, 128)
   ctx.fillStyle = '#44444440'
   ctx.fillRect(0, i, 128, 1)
  }
 })
 return {stone, trim, fabric}
}

export function buildArena3D({software = false, mobileBatch = false} = {}) {
 const group = new T.Group()
 group.name = 'Modular stadium'
 const textures = surfaceTextures()
 const cube = new T.BoxGeometry()
 const shaft = new T.CylinderGeometry(1, 1, 1, 8)
 const taper = new T.CylinderGeometry(.66, 1, 1, 8)
 const cone = new T.ConeGeometry(1, 1, 7)
 const crystal = new T.OctahedronGeometry()
 const bevels = new Map()
 const dragonOutline = new T.Shape()
 dragonOutline.moveTo(-.44,-.48)
 for (const [x,y] of [[-.14,-.38],[.14,-.02],[-.16,.04],[-.31,.28],[-.19,.59],
  [.08,.71],[.28,.58],[.43,.74],[.40,.48],[.58,.36],[.50,.23],[.19,.27],
  [.06,.19],[.38,.02],[.38,-.25],[.12,-.49],[-.20,-.58]]) dragonOutline.lineTo(x,y)
 dragonOutline.closePath()
 const dragon = new T.ShapeGeometry(dragonOutline)


 function solid(color, roughness, metalness = 0, map = null, bumpScale = 0) {
  return new T.MeshStandardMaterial({color, roughness, metalness, map, bumpMap:map, bumpScale})
 }
 function glow(color) {
  return new T.MeshStandardMaterial({color, emissive:color, emissiveIntensity:1.2, roughness:.42})
 }
 function place(parent, geometry, material, x, y, z, w=1, h=1, d=1, animated=false) {
  const part = new T.Mesh(geometry, material)
  part.position.set(x,y,z)
  part.scale.set(w,h,d)
  part.receiveShadow = !software && !animated
  if (software && !animated) part.userData.scenery = true
  parent.add(part)
  return part
 }
 const box = (p,m,x,y,z,w,h,d) => place(p,cube,m,x,y,z,w,h,d)
 function bevel(p,m,x,y,z,w,h,d,r=.035) {
  const key = [w,h,d,r].join(',')
  if (!bevels.has(key)) {
   const shape = new T.Shape(), a = w/2-r, b = h/2-r
   shape.moveTo(-a,-b); shape.lineTo(a,-b); shape.lineTo(a,b); shape.lineTo(-a,b); shape.closePath()
   const geo = new T.ExtrudeGeometry(shape,{depth:d-2*r,bevelSize:r,bevelThickness:r,bevelSegments:1,steps:1})
   geo.translate(0,0,-d/2+r)
   bevels.set(key,geo)
  }
  return place(p,bevels.get(key),m,x,y,z)
 }
 function bar(p,m,a,b,r) {
  const delta = b.clone().sub(a)
  const center = a.clone().addScaledVector(delta,.5)
  const part = place(p,shaft,m,...center.toArray(),r,delta.length(),r)
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
  return part
 }
 function rail(p,m,x,y,z,length,across=false) {
  const point = offset => across ? [x+offset,y,z] : [x,y,z+offset]
  box(p,m,...point(0).map((v,i)=>i===1?v+.3:v),across?length:.09,.075,across?.09:length)
  const spans = Math.ceil(length/.45)
  for (let j=0;j<=spans;j++) {
   const [px,py,pz] = point((j/spans-.5)*length)
   const end = j===0 || j===spans
   const radius = end?.078:.036
   place(p,taper,m,px,py+.15,pz,radius,.30,radius)
   if (end) place(p,crystal,m,px,py+.36,pz,.089,.085,.089)
  }
 }
 function seat(block,row,col) {
  const count = seatsPerBlock[block][row] ?? 4
  return {
   x: apronGap+firstRow+row*rowDepth,
   y: firstTier+row*tierRise+cushionHeight,
   z: blockCenters[block]+(col-(count-1)/2)*1.28,
  }
 }
 function getSeatPosition(side,block,row,col,courtWidth) {
  const {x,y,z} = seat(block,row,col)
  return {x:side*(courtHalfExtent(courtWidth)+x),y,z}
 }

 function buildSide(p,side,id,m,animations) {
  const {stone,trim,fabric,edge,bright,roof} = m
  for (const [block,z] of blockCenters.entries()) {
   for (let row=0;row<3;row++) {
    const {x,y} = seat(block,row,0)
    const top = y-cushionHeight
    bevel(p,stone,side*x,top/2,z,rowDepth+.015,top,blockLength)
    bevel(p,trim,side*x,top-.04,z,rowDepth+.055,.08,blockLength+.035)
    box(p,edge,side*(x-rowDepth/2-.012),top-.13,z,.032,.043,blockLength-.22)
    for (let col=0;col<(seatsPerBlock[block][row] ?? 4);col++) {
     const position = seat(block,row,col)
     bevel(p,fabric,side*x,top+cushionHeight/2,position.z,.72,cushionHeight,1.13,.046)
     box(p,trim,side*(x-.335),top+.037,position.z,.045,.025,1.04)
    }
    rail(p,trim,side*x,top,z-Math.sign(z)*(blockLength/2-.05),rowDepth-.08,true)
   }
   rail(p,trim,side*(apronGap+.075),firstTier-.11,z,blockLength-.26)
   if (id!==0) {
    const channelX = apronGap-.12
    bevel(p,roof,side*channelX,.072,z,.29,.10,blockLength)
    box(p,edge,side*channelX,.13,z,.15,.036,blockLength-.09)
    for (let i=0;i<4;i++) {
     const streak = place(p,cube,bright,side*channelX,.152,z,.07,.018,.46,true)
     animations.shimmer.push({streak,z,phase:i*.24+side*.08})
    }
   }
  }
  const tread = .54
  for (let i=0;i<6;i++) {
   const x = apronGap+.10+i*tread, height = .17+i*.19
   bevel(p,stone,side*x,height/2,0,tread+.016,height,2.9)
   bevel(p,trim,side*x,height-.025,0,tread+.038,.052,2.93,.018)
   box(p,edge,side*(x-.23),height+.003,0,.064,.034,2.75)
  }

  for (const z of [-7,0,7]) {
   const x = side*(apronGap+3.66)
   bevel(p,stone,x,.19,z,.81,.38,.88)
   bevel(p,trim,x,.41,z,.68,.14,.73)
   place(p,taper,stone,x,2.13,z,.28,3.36,.28)
   for (let i=0;i<6;i++) {
    const a=i*Math.PI/3
    place(p,shaft,roof,x+.208*Math.cos(a),2.12,z+.208*Math.sin(a),.052,3.28,.052)
   }
   bevel(p,trim,x,3.77,z,.65,.18,.72)
   bevel(p,roof,x,3.96,z,.79,.21,.85)
   place(p,crystal,bright,x,4.18,z,.16,.26,.16)
   const face = x-side*.36
   if (id===3) {
    bevel(p,roof,face,2.95,z,.15,1.44,.77)
    box(p,edge,face-side*.091,2.95,z-.34,.042,1.40,.044)
    box(p,edge,face-side*.091,2.95,z+.34,.042,1.40,.044)
    const points = [[3.5,-.25],[2.88,.12],[2.88,-.12],[2.26,.25]].map(([y,dz])=>new T.Vector3(face-side*.11,y,z+dz))
    for (let i=1;i<points.length;i++) bar(p,bright,points[i-1],points[i],.033)
   }
   bar(p,trim,new T.Vector3(face,3.52,z-.62),new T.Vector3(face,3.52,z+.62),.046)
   const flag = new T.PlaneGeometry(1.04,1.64,6,8)
   const pos = flag.attributes.position
   for (let i=0;i<pos.count;i++) {
    const u=pos.getX(i)/.52, v=pos.getY(i)
    pos.setY(i,v+Math.abs(u)*.30*Math.pow((.82-v)/1.64,5))
   }
   const banner = place(p,flag,m.banner,face,2.68,z,1,1,1,true)
   banner.rotation.y=-side*Math.PI/2
   const emblem = place(banner,id===1?dragon:crystal,trim,0,.26,.048,.33,.40,.024,true)
   animations.banners.push({banner,emblem,phase:z+side})
  }

  for (const z of [-8.25,8.25]) {
   const x = side*(apronGap+.3)
   bevel(p,stone,x,.15,z,.78,.30,.78)
   place(p,taper,trim,x,.43,z,.29,.34,.29)
   place(p,shaft,stone,x,.62,z,.37,.16,.37)
   place(p,taper,trim,x,.73,z,.32,.13,.32)
   let y = 1.02
   if (id===2) {
    const points = [[0,.63],[side*.25,1.06],[side*.32,1.57],[side*.07,1.99],[-side*.22,1.96]]
     .map(([dx,py])=>new T.Vector3(x+dx,py,z))
    for (let i=1;i<points.length;i++) bar(p,trim,points[i-1],points[i],.12)
    place(p,crystal,stone,x-side*.26,1.97,z,.29,.19,.19)
    box(p,edge,x-side*.33,2.01,z+.1,.085,.048,.075)
    const hookX = x-side*.36
    box(p,trim,hookX,1.76,z,.035,.30,.035)
    place(p,shaft,trim,hookX,1.62,z,.19,.055,.19)
    place(p,shaft,trim,hookX,1.26,z,.19,.055,.19)
    for (const dx of [-.145,.145]) for (const dz of [-.145,.145]) {
     box(p,trim,hookX+dx,1.44,z+dz,.029,.35,.029)
    }
    const paper = place(p,shaft,bright,hookX,1.44,z,.16,.31,.16, true)
    animations.cores.push({core:paper,phase:z+side,pulse:.045,height:paper.scale.y})
    y=.86
   }
   const core = place(p,id===1?cone:crystal,edge,x,y,z,.23,id===2?.17:.38,.23,true)
   animations.cores.push({core,phase:z+side,pulse:id===1?.22:.11,height:core.scale.y,spin:true})
   for (const offset of [-1,1]) {
    place(p,crystal,bright,x+offset*.19,.88,z+.08,.102,.22,.10).rotation.z=-offset*.29
   }
  }
 }

 function gate(p,id,m) {
  const {stone,trim,edge,bright,roof} = m
  const z = -10.8
  if (id===0) {
   for (const [x,r] of [[-3.75,1.15],[0,2.05],[3.75,1.15]]) {
    const y = x===0?2.65:2.15
    for (const side of sides) {
     bevel(p,stone,x+side*r,y/2,z,.52,y,1.06)
     bevel(p,trim,x+side*r,y-.09,z,.67,.18,1.17)
     box(p,edge,x+side*r,y/2,z+.57,.09,y-.43,.052)
    }
    for (let j=0;j<12;j++) {
     const angle=(j+.5)*Math.PI/12
     const ax=x+r*Math.cos(angle), ay=y+r*Math.sin(angle)
     bevel(p,stone,ax,ay,z,r*Math.PI/12+.016,.49,1.02).rotation.z=angle-Math.PI/2
     box(p,trim,ax,ay,z+.54,r*Math.PI/12-.012,.10,.058).rotation.z=angle-Math.PI/2
    }
    place(p,crystal,bright,x,y+r+.22,z+.35,.19,.32,.19)
   }
   for (const x of [-8,-6.1,6.1,8]) {
    const h = Math.abs(x)>7?1.25:1
    place(p,shaft,roof,x,.46,z,.12,.92,.12)
    for (let i=0;i<3;i++) {
     const r=(.9-i*.22)*h, y=(1+i*.78)*h
     place(p,cone,roof,x,y,z,r,1.55*h,r)
     place(p,cone,stone,x,y+.28*h,z,r*.76,1.22*h,r*.76)
    }
   }
  } else if (id===1) {
   for (const side of sides) {
    const x=side*3.34
    bevel(p,stone,x,1.71,z,2.50,3.42,1.54)
    bevel(p,trim,x,3.47,z,2.67,.17,1.68)
    for (let i=-1;i<=1;i++) bevel(p,roof,x+i*.82,3.89,z,.50,.71,1.32)
    for (let i=0;i<3;i++) box(p,edge,x+(i-1)*.58,2.43,z+.79,.115,1.28,.06)
   }
   bevel(p,roof,0,3.03,z,4.61,.67,1.23)
   for (let i=-3;i<=3;i++) box(p,stone,i*.59,3.56,z,.34,.48,1)
  } else if (id===2) {
   for (const side of sides) {
    bevel(p,stone,side*3.21,.29,z,1.12,.58,1.18)
    bevel(p,trim,side*3.21,1.81,z,.60,2.65,.71)
    box(p,bright,side*3.21,2.49,z+.39,.19,.44,.083)
   }
   for (let row=0;row<3;row++) {
    const width=8.6-row*1.92, y=3.16+row*.63
    bevel(p,stone,0,y,z,width-.43,.54,1.15)
    for (let j=0;j<4;j++) {
     const w=width-j*.4, d=2.02-j*.32
     bevel(p,roof,0,y+.25+j*.09,z,w,.14,d,.04)
     box(p,trim,0,y+.25+j*.09,z+d/2,w,.038,.045)
    }
    for (const side of sides) bar(p,trim,new T.Vector3(side*(width/2-.42),y+.26,z+.98),new T.Vector3(side*(width/2+.20),y+.49,z+.98),.061)
   }
   place(p,crystal,edge,0,5.13,z,.2,.32,.2)
  } else {
   const outline=[[-4.39,0],[-4.39,2.87],[-3.1,4.32],[3.1,4.32],[4.39,2.87],[4.39,0]]
   for (let i=1;i<outline.length;i++) {
    const [ax,ay]=outline[i-1], [bx,by]=outline[i], length=Math.hypot(bx-ax,by-ay)
    const angle=Math.atan2(by-ay,bx-ax), x=(ax+bx)/2,y=(ay+by)/2
    bevel(p,roof,x,y,z,length+.18,.57,1.07).rotation.z=angle
    box(p,edge,x,y+.14,z+.55,length,.063,.062).rotation.z=angle
    box(p,bright,x,y-.10,z+.55,length,.054,.062).rotation.z=angle
   }
   for (const side of sides) {
    bevel(p,stone,side*4.39,.29,z,1.11,.58,1.37)
    place(p,crystal,bright,side*4.39,3.2,z+.62,.25,.39,.13)
   }
   place(p,crystal,edge,0,4.28,z+.60,.37,.43,.15)
  }
 }

 const venues = themes.map((theme,id) => {
  const node = new T.Group()
  node.name = ['Băng Cung','Hỏa Ngục','Long Thác','Lôi Đô'][id]
  if (software) node.userData.scenery = true
  group.add(node)
  const banner = solid(theme.fabric,.92,0,textures.fabric,.027)
  banner.side = T.DoubleSide
  const m = {
   stone:solid(theme.stone,.84,.04,textures.stone,.055),
   trim:solid(theme.trim,.47,id===2?.26:.58,textures.trim,.024),
   fabric:solid(theme.fabric,.9,0,textures.fabric,.025),
   roof:solid(theme.roof,.67,.18), edge:glow(theme.glow), bright:glow(theme.bright), banner,
  }
  const animations = {banners:[],cores:[],shimmer:[]}
  const stands = sides.map(side => {
   const stand = new T.Group()
   node.add(stand)
   buildSide(stand,side,id,m,animations)
   return stand
  })
  const rearGate=new T.Group();rearGate.name="Far court gate";node.add(rearGate);gate(rearGate,id,m)
  const excluded=new Set([...animations.banners.flatMap(b=>[b.banner,b.emblem]),...animations.cores.map(c=>c.core),...animations.shimmer.map(s=>s.streak)])
  const batch=mobileBatch&&!software?batchStaticMeshes(node,excluded):null
  return {node,stands,animations,m,rearGate,batch}
 })

 let active
 function layout(venueId,courtWidth,guest=false) {
  active=venues[venueId]
  for (const venue of venues){venue.node.visible=venue===active;venue.rearGate.visible=!guest}
  for (const [i,stand] of active.stands.entries()) stand.position.x=sides[i]*courtHalfExtent(courtWidth)
 }
 function update(time,dt) {
  if (!group.visible) return
  const {animations,m} = active
  m.edge.emissiveIntensity=1.14+.24*Math.sin(time*2.6)
  for (const {banner,emblem,phase} of animations.banners) {
   const pos=banner.geometry.attributes.position
   for (let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i)
    pos.setZ(i,(.82-y)*.095*Math.sin(time*2.1+phase+x*5+y*2))
   }
   pos.needsUpdate=true
   banner.geometry.computeVertexNormals()
   emblem.position.z=.048+.56*.095*Math.sin(time*2.1+phase+.52)
  }
  for (const {core,phase,pulse,height,spin} of animations.cores) {
   const wave=Math.sin(time*(pulse>.2?10:3.2)+phase)
   core.scale.y=height*(1+pulse*wave)
   if (spin) core.rotation.y+=dt*.65
  }
  for (const {streak,z,phase} of animations.shimmer) {
   const t=((time*.42+phase)%1+1)%1
   streak.position.z=z+(t-.5)*5.4
   streak.scale.z=.12+.50*Math.sin(Math.PI*t)
  }
 }
 if (software) group.userData.scenery=true
 layout(0,1.45)
 return {group,layout,update,getSeatPosition,batchStats:venues.map(v=>v.batch)}
}
