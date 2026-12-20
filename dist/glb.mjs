// Lightweight, zero-dependency GLB (glTF 2.0 binary) loader for Three.js r170.
// Supports static meshes AND rigged SkinnedMesh (JOINTS_0, WEIGHTS_0, inverseBindMatrices),
// embedded PBR textures, and TFT-style Fresnel rim-light.
import * as T from './three.module.min.js'

const TYPE_SIZE={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
const COMP_ARR={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}

function readAccessor(gltf,bin,idx){
 const acc=gltf.accessors[idx],bv=gltf.bufferViews[acc.bufferView]
 const Ctor=COMP_ARR[acc.componentType],n=TYPE_SIZE[acc.type]
 const byteOff=(bv.byteOffset||0)+(acc.byteOffset||0)
 const stride=bv.byteStride||0
 const elemBytes=Ctor.BYTES_PER_ELEMENT*n
 if(!stride||stride===elemBytes){
  const slice=bin.slice(byteOff,byteOff+acc.count*elemBytes)
  return new Ctor(slice.buffer,0,acc.count*n)
 }
 const out=new Ctor(acc.count*n),bpe=Ctor.BYTES_PER_ELEMENT
 if((bin.byteOffset+byteOff)%bpe===0&&stride%bpe===0){
  const step=stride/bpe
  const src=new Ctor(bin.buffer,bin.byteOffset+byteOff,(acc.count-1)*step+n)
  for(let i=0,o=0,s=0;i<acc.count;i++,o+=n,s+=step){
   for(let k=0;k<n;k++)out[o+k]=src[s+k]
  }
  return out
 }
 const dv=new DataView(bin.buffer,bin.byteOffset+byteOff)
 for(let i=0;i<acc.count;i++){
  for(let k=0;k<n;k++){
   const p=i*stride+k*bpe
   out[i*n+k]=acc.componentType===5126?dv.getFloat32(p,true):acc.componentType===5123?dv.getUint16(p,true):acc.componentType===5121?dv.getUint8(p):dv.getUint32(p,true)
  }
 }
 return out
}

function loadEmbeddedTexture(gltf,bin,texIdx,isSRGB=false){
 const texDef=gltf.textures?.[texIdx];if(!texDef)return Promise.resolve(null)
 const imgDef=gltf.images?.[texDef.source];if(!imgDef||imgDef.bufferView==null)return Promise.resolve(null)
 const bv=gltf.bufferViews[imgDef.bufferView]
 const slice=bin.subarray(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength)
 const blob=new Blob([slice],{type:imgDef.mimeType||'image/jpeg'})
 const url=URL.createObjectURL(blob)
 return new Promise((resolve)=>{
  const img=new Image()
  img.onload=()=>{
   URL.revokeObjectURL(url)
   const tex=new T.Texture(img)
   tex.flipY=false
   tex.colorSpace=isSRGB?T.SRGBColorSpace:T.NoColorSpace
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   tex.needsUpdate=true
   resolve(tex)
  }
  img.onerror=()=>{URL.revokeObjectURL(url);resolve(null)}
  img.src=url
 })
}

function applyRimLight(mat,rimHex){
 const rc=new T.Color(rimHex)
 mat.onBeforeCompile=(sh)=>{
  sh.uniforms.uRimColor={value:rc}
  sh.fragmentShader='uniform vec3 uRimColor;\n'+sh.fragmentShader
  sh.fragmentShader=sh.fragmentShader.replace(
   '#include <dithering_fragment>',
   `float rimF=pow(1.0-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.0,1.0),2.4);
    gl_FragColor.rgb+=uRimColor*rimF*0.58;
    #include <dithering_fragment>`
  )
 }
}

function animationClips(gltf,bin){
 const paths={translation:'position',rotation:'quaternion',scale:'scale'}
 return (gltf.animations||[]).map((anim,i)=>{
  const tracks=[]
  for(const {target,sampler} of anim.channels){
   const path=paths[target.path]
   if(!path||target.node==null)continue
   const {input,output,interpolation}=anim.samplers[sampler]
   const Track=path==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
   const times=readAccessor(gltf,bin,input)
   let values=readAccessor(gltf,bin,output)
   // For cubic data retain the middle value of each tangent/value/tangent triple.
   if(interpolation==='CUBICSPLINE'){
    const stride=values.length/times.length/3
    values=values.filter((_,j)=>Math.floor(j/stride)%3===1)
   }
   const name=T.PropertyBinding.sanitizeNodeName(gltf.nodes[target.node].name||('Node'+target.node))
   if(name==='mixamorigHips'&&path==='position'){
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
    for(let j=0;j<values.length;j+=3){
     minX=Math.min(minX,values[j]);maxX=Math.max(maxX,values[j])
     minZ=Math.min(minZ,values[j+2]);maxZ=Math.max(maxZ,values[j+2])
    }
    if(Math.hypot(maxX-minX,maxZ-minZ)>.25){
     values=values.slice()
     for(let j=3;j<values.length;j+=3){values[j]=values[0];values[j+2]=values[2]}
    }
   }
   tracks.push(new Track(name+'.'+path,times,values,interpolation==='STEP'?T.InterpolateDiscrete:T.InterpolateLinear))
  }
  return new T.AnimationClip(anim.name||('Clip'+i),-1,tracks)
 })
}

async function parseGLB(url){
 const res=await fetch(url)
 if(!res.ok)throw new Error('GLB HTTP '+res.status)
 const ab=await res.arrayBuffer(),dv=new DataView(ab)
 if(dv.getUint32(0,true)!==0x46546C67)throw new Error('Not a GLB file')
 let off=12,gltf=null,bin=null
 while(off<ab.byteLength){
  const len=dv.getUint32(off,true),type=dv.getUint32(off+4,true)
  if(type===0x4E4F534A)gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,off+8,len)))
  else if(type===0x004E4942)bin=new Uint8Array(ab,off+8,len)
  off+=8+len
 }
 if(!gltf||!bin)throw new Error('Incomplete GLB chunks')
 return {gltf,bin}
}

// Read source bind transforms for rig-specific retargeting (same semantic joints,
// different local axes/limb lengths). Cache the small shared animation asset.
const companionRigCache=new Map()
export async function loadRigCompanion(url){
 if(!companionRigCache.has(url))companionRigCache.set(url,(async()=>{
  const {gltf,bin}=await parseGLB(url),rest={}
  const visit=(i,parent=new T.Quaternion())=>{
   const n=gltf.nodes[i],q=new T.Quaternion().fromArray(n.rotation||[0,0,0,1]),bindQ=parent.clone().multiply(q)
   rest[T.PropertyBinding.sanitizeNodeName(n.name||('Node'+i))]={q,bindQ,p:new T.Vector3().fromArray(n.translation||[0,0,0])}
   for(const child of n.children||[])visit(child,bindQ)
  }
  for(const i of gltf.scenes[gltf.scene??0].nodes)visit(i)
  return {clips:animationClips(gltf,bin),rest}
 })())
 return companionRigCache.get(url)
}
// Transfer animated world-bind deltas into target bone-local coordinates.
// Constant target translations/scales preserve the target's bind proportions.
export function retargetDiveClip(clip,sourceRest,glb){
 const target=Object.fromEntries(Object.entries(glb.rest).map(([n,r])=>[T.PropertyBinding.sanitizeNodeName(n),r]))
 const hip=target.mixamorigHips,srcHip=sourceRest.mixamorigHips
 const scale=hip.p.y/srcHip.p.y
 const tracks=clip.tracks.flatMap(tr=>{
  const [name,path]=tr.name.split('.'),src=sourceRest[name],dst=target[name]
  if(!src||!dst)return []
  if(path==='quaternion'){
   const tp=dst.bindQ.clone().multiply(dst.q.clone().invert()),sp=src.bindQ.clone().multiply(src.q.clone().invert())
   const left=tp.invert().multiply(sp),right=src.bindQ.clone().invert().multiply(dst.bindQ)
   const v=tr.values.slice(),q=new T.Quaternion()
   for(let k=0;k<v.length;k+=4){q.fromArray(v,k).premultiply(left).multiply(right).normalize().toArray(v,k)}
   return [new tr.constructor(tr.name,tr.times.slice(),v,tr.getInterpolation())]
  }
  if(path==='position'&&name==='mixamorigHips'){
   const v=tr.values.slice()
   for(let k=0;k<v.length;k+=3){v[k]=dst.p.x;v[k+1]=dst.p.y+(v[k+1]-src.p.y)*scale;v[k+2]=dst.p.z}
   return [new tr.constructor(tr.name,tr.times.slice(),v,tr.getInterpolation())]
  }
  const v=path==='position'?dst.p:path==='scale'?dst.s:null
  return v?[new tr.constructor(tr.name,[0,clip.duration],[...v.toArray(),...v.toArray()])]:[]
 })
 return new T.AnimationClip(clip.name,clip.duration,tracks)
}
// Companion animation files do not need meshes, skeletons or textures.
export async function loadGLBClips(url){
 const {gltf,bin}=await parseGLB(url)
 return animationClips(gltf,bin)
}

const cache=new Map()

export async function loadGLB(url,{height=1.68,rimColor=0xd088ff,yaw=0,shareMaterials=false}={}){
 if(!cache.has(url)){
  cache.set(url,(async()=>{
   const {gltf,bin}=await parseGLB(url)
   const mats=await Promise.all((gltf.materials||[{}]).map(async(md)=>{
    const pbr=md.pbrMetallicRoughness||{}
    const baseCol=pbr.baseColorFactor?new T.Color(pbr.baseColorFactor[0],pbr.baseColorFactor[1],pbr.baseColorFactor[2]):new T.Color(0xffffff)
    const [map,mrMap,normMap]=await Promise.all([
     pbr.baseColorTexture!=null?loadEmbeddedTexture(gltf,bin,pbr.baseColorTexture.index,true):null,
     pbr.metallicRoughnessTexture!=null?loadEmbeddedTexture(gltf,bin,pbr.metallicRoughnessTexture.index,false):null,
     md.normalTexture!=null?loadEmbeddedTexture(gltf,bin,md.normalTexture.index,false):null
    ])
    if(md.extensions?.KHR_materials_unlit)return new T.MeshBasicMaterial({color:baseCol,map,side:T.DoubleSide,toneMapped:false,fog:false})
    return new T.MeshStandardMaterial({
     color:baseCol,map,roughnessMap:mrMap,metalnessMap:mrMap,normalMap:normMap,
     roughness:pbr.roughnessFactor??.68,metalness:Math.min(.25,pbr.metallicFactor??.08),
     side:T.DoubleSide,fog:false
    })
   }))

   return {gltf,bin,mats,geometries:new Map(),shared:new Map(),clips:animationClips(gltf,bin)}
  })())
 }

 const {gltf,bin,mats,geometries,shared,clips}=await cache.get(url)
 const jointSet=new Set()
 for(const sk of gltf.skins||[])for(const j of sk.joints)jointSet.add(j)

 // Build Three.js node/bone hierarchy
 const nodes=(gltf.nodes||[]).map((nd,idx)=>{
  const obj=jointSet.has(idx)?new T.Bone():new T.Group()
  obj.name=T.PropertyBinding.sanitizeNodeName(nd.name||('Node'+idx))
  if(nd.translation)obj.position.fromArray(nd.translation)
  if(nd.rotation)obj.quaternion.fromArray(nd.rotation)
  if(nd.scale)obj.scale.fromArray(nd.scale)
  return obj
 })
 ;(gltf.nodes||[]).forEach((nd,idx)=>{
  for(const c of nd.children||[])nodes[idx].add(nodes[c])
 })

 const model=new T.Group()
 const sceneDef=gltf.scenes?.[gltf.scene??0]
 for(const r of sceneDef?.nodes||[])model.add(nodes[r])

 const materials=[],skinned=[]
 const attachMesh=(nd,obj)=>{
  if(nd.mesh==null)return
  const meshDef=gltf.meshes[nd.mesh]
  const skinDef=nd.skin!=null?gltf.skins[nd.skin]:null
  for(const prim of meshDef.primitives||[]){
   let g=geometries.get(prim)
   if(!g){
    g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(readAccessor(gltf,bin,prim.attributes.POSITION),3))
    if(prim.attributes.NORMAL!=null)g.setAttribute('normal',new T.BufferAttribute(readAccessor(gltf,bin,prim.attributes.NORMAL),3))
    if(prim.attributes.TEXCOORD_0!=null)g.setAttribute('uv',new T.BufferAttribute(readAccessor(gltf,bin,prim.attributes.TEXCOORD_0),2))
    if(prim.attributes.JOINTS_0!=null)g.setAttribute('skinIndex',new T.BufferAttribute(readAccessor(gltf,bin,prim.attributes.JOINTS_0),4))
    if(prim.attributes.WEIGHTS_0!=null)g.setAttribute('skinWeight',new T.BufferAttribute(readAccessor(gltf,bin,prim.attributes.WEIGHTS_0),4))
    if(prim.indices!=null)g.setIndex(new T.BufferAttribute(readAccessor(gltf,bin,prim.indices),1))
    if(!g.attributes.normal)g.computeVertexNormals()
    geometries.set(prim,g)
   }
   const base=mats[prim.material??0]||mats[0]
   let mat=shareMaterials&&shared.get(rimColor)?.get(base)
   if(!mat){
    mat=base.clone()
    if(!mat.isMeshBasicMaterial)applyRimLight(mat,rimColor)
    if(shareMaterials){
     if(!shared.has(rimColor))shared.set(rimColor,new Map())
     shared.get(rimColor).set(base,mat)
    }
   }
   materials.push(mat)

   if(skinDef&&g.attributes.skinIndex){
    const sm=new T.SkinnedMesh(g,mat)
    sm.frustumCulled=false
    const skelBones=skinDef.joints.map(j=>nodes[j])
    let ibms=[]
    if(skinDef.inverseBindMatrices!=null){
     const arr=readAccessor(gltf,bin,skinDef.inverseBindMatrices)
     for(let i=0;i<skelBones.length;i++){
      ibms.push(new T.Matrix4().fromArray(arr,i*16))
     }
    }
    const skel=new T.Skeleton(skelBones,ibms)
    obj.add(sm)
    skinned.push({sm,skel})
   }else{
    obj.add(new T.Mesh(g,mat))
   }
  }
 }
 ;(gltf.nodes||[]).forEach((nd,idx)=>attachMesh(nd,nodes[idx]))

 // Update world matrices FIRST so SkinnedMesh.bind() captures the exact bindMatrix
 model.updateMatrixWorld(true)
 const bones={},rest={}
 for(const idx of jointSet){
  const b=nodes[idx]
  const rawName=gltf.nodes[idx].name||('Node'+idx)
  bones[rawName]=b
  const bindQ=b.getWorldQuaternion(new T.Quaternion())
  rest[rawName]={bindQ,invBindQ:bindQ.clone().invert(),q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()}
 }

 for(const {sm,skel} of skinned)sm.bind(skel,sm.matrixWorld)
 const box=new T.Box3().setFromObject(model)
 const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
 const s=size.y>1e-4?height/size.y:1
 model.scale.setScalar(s)
 model.position.set(-center.x*s,-box.min.y*s,-center.z*s)
 model.rotation.y=yaw

 const root=new T.Group()
 root.add(model)
 return {root,materials,bones,rest,clips}
}

export function attachRacket(glb,{color=0x6df6c3,rimColor=0x66ffd8,reverseGrip=false}={}){
 const hand=glb.bones['mixamorig:RightHand']
 if(!hand)return null
 const racket=new T.Group()
 racket.name='ElementalRacket'
 const scale=hand.getWorldScale(new T.Vector3()).x
 const joint=name=>glb.bones['mixamorig:RightHand'+name+'1'].position
 // Grip crosses the palm toward the index finger, tilted along the forearm.
 const wrist=hand.worldToLocal(hand.parent.getWorldPosition(new T.Vector3())).negate().normalize()
 const fingers=joint('Middle').clone().normalize().add(wrist).normalize()
 const axis=joint('Index').clone().sub(joint('Pinky')).normalize().addScaledVector(fingers,.22).normalize()
 const palm=axis.clone().cross(fingers).normalize()
 racket.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis.clone().cross(palm),axis,palm))
 // Lyra has the opposite local hand axis; keep the grip center and rotate the shaft.
 if(reverseGrip)racket.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI))
 racket.position.copy(joint('Middle')).multiplyScalar(.88).addScaledVector(palm,.021/scale)
 if(reverseGrip){
  racket.position.set(0,0,0)
  for(const name of ['Index','Middle','Ring','Pinky'])racket.position.add(joint(name))
  racket.position.multiplyScalar(.25).addScaledVector(fingers,.006/scale).addScaledVector(palm,.003/scale)
 }
 racket.scale.setScalar(1/scale)
 hand.add(racket)
 const dark=new T.MeshStandardMaterial({color:0x17243c,metalness:.55,roughness:.32})
 const glow=new T.MeshStandardMaterial({color,emissive:rimColor,emissiveIntensity:.62})
 const light=new T.MeshBasicMaterial({color:rimColor})
 function part(geo,mat,y){
  const mesh=new T.Mesh(geo,mat)
  mesh.position.y=y;racket.add(mesh);return mesh
 }
 part(new T.CylinderGeometry(.014,.017,.16,16),dark,0)
 part(new T.CylinderGeometry(.005,.007,.28,12),dark,.22)
 for(const y of [-.075,.074,.315])part(new T.CylinderGeometry(y>.1?.008:.017,y>.1?.008:.017,.009,16),glow,y)
 const hoop=part(new T.TorusGeometry(.1,.006,10,64),glow,.475)
 hoop.scale.y=1.18
 part(new T.OctahedronGeometry(.019),light,.35).scale.y=1.55
 const lines=[]
 for(let i=-9;i<=9;i++){
  const t=i/10,h=Math.sqrt(1-t*t)
  lines.push(.1*t,-.118*h,0,.1*t,.118*h,0,-.1*h,.118*t,0,.1*h,.118*t,0)
 }
 const net=new T.BufferGeometry()
 net.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 const strings=new T.LineSegments(net,new T.LineBasicMaterial({color:rimColor,transparent:true,opacity:.52}))
 strings.position.y=.475;racket.add(strings)
 // Curl toward the palm in each knuckle's own bind frame.
 glb.grip=['Index','Middle','Ring','Pinky'].map(name=>{
  const bone=glb.bones['mixamorig:RightHand'+name+'1']
  const bend=fingers.clone().cross(palm).applyQuaternion(bone.quaternion.clone().invert()).normalize()
  return {bone,delta:new T.Quaternion().setFromAxisAngle(bend,.56)}
 })
 return racket
}

/**
 * Slice a sub-clip from [start, end] seconds and re-zero timestamps to 0.
 */
export function trimClip(clip,name,start,end){
 const span=Math.max(.05,end-start)
 const tracks=clip.tracks.map(tr=>{
  const s=tr.getValueSize(),t=tr.times,v=tr.values
  const sample=tr.createInterpolant()
  const outT=[],outV=[]
  const pushAt=sec=>{
   const res=sample.evaluate(sec)
   outT.push(Math.max(0,sec-start))
   for(let j=0;j<s;j++)outV.push(res[j])
  }
  pushAt(start)
  for(let i=0;i<t.length;i++){
   if(t[i]>start+1e-4&&t[i]<end-1e-4){
    outT.push(t[i]-start)
    for(let j=0;j<s;j++)outV.push(v[i*s+j])
   }
  }
  pushAt(end)
  return new tr.constructor(tr.name,outT,outV,tr.getInterpolation())
 })
 return new T.AnimationClip(name,span,tracks)
}

/**
 * Clone a clip with Hips translation scaled to match a different rig's rest hip height.
 */
export function cloneCompanionClip(clip,hipScale=1){
 const tracks=clip.tracks.map(tr=>{
  if(tr.name==='mixamorigHips.position'&&hipScale!==1){
   const v=tr.values.slice()
   for(let i=0;i<v.length;i++)v[i]*=hipScale
   return new tr.constructor(tr.name,tr.times.slice(),v,tr.getInterpolation())
  }
  return tr.clone()
 })
 return new T.AnimationClip(clip.name,clip.duration,tracks)
}
