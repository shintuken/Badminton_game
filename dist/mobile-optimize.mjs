// Quality-neutral batching: identical geometry, materials, transforms and shadows.
// Parent-local batches preserve venue selection and guest-side gate visibility.
import * as T from './three.module.min.js'
export function batchStaticMeshes(root,excluded=new Set()){
 let original=0,batches=0
 function visit(parent){
  const groups=new Map()
  for(const child of [...parent.children]){
   if(child.children.length)visit(child)
   if(!child.isMesh||child.isInstancedMesh||child.isSkinnedMesh||child.children.length||
      excluded.has(child)||!child.visible||Array.isArray(child.material)||child.material.transparent||
      child.morphTargetInfluences?.length)continue
   child.updateMatrix()
   if(child.matrix.determinant()<=0)continue
   const key=[child.geometry.uuid,child.material.uuid,child.castShadow,child.receiveShadow,child.renderOrder,child.layers.mask,child.frustumCulled].join('/')
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(child)
  }
  for(const parts of groups.values()){
   if(parts.length<2)continue
   const first=parts[0],mesh=new T.InstancedMesh(first.geometry,first.material,parts.length)
   mesh.name='Static arena batch'
   for(const prop of ['castShadow','receiveShadow','renderOrder','frustumCulled'])mesh[prop]=first[prop]
   mesh.layers.mask=first.layers.mask
   parts.forEach((part,i)=>{mesh.setMatrixAt(i,part.matrix);parent.remove(part)})
   mesh.instanceMatrix.needsUpdate=true
   mesh.computeBoundingBox();mesh.computeBoundingSphere()
   parent.add(mesh);original+=parts.length;batches++
  }
 }
 visit(root)
 return {original,batches,saved:original-batches}
}
// Mobile joystick traffic: never defer neutral/start or discrete combat actions.
// Continuous directions are capped at ~40Hz, retaining exact vector values.
export function shouldSendDirection(previous,next,elapsed,action){
 if(action)return true
 if(previous===next)return false
 if(!previous||previous==='0,0'||next==='0,0')return true
 return elapsed>=25
}
