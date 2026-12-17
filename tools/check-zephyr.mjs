import {readFile} from 'node:fs/promises'
import * as T from '../dist/three.module.min.js'
import assert from 'node:assert/strict'
import {loadGLB,attachRacket} from '../dist/glb.mjs'
globalThis.fetch=async url=>new Response(await readFile(url))
globalThis.Image=class{set src(url){this.onerror()}}
const g=await loadGLB('dist/models/zephyr.glb',{height:1.68})
const hand=g.bones['mixamorig:RightHand']
const racket=attachRacket(g)
assert.equal(racket.parent,hand)
const world=bone=>bone.getWorldPosition(new T.Vector3())
racket.updateWorldMatrix(true,false)
const axis=new T.Vector3(0,1,0).transformDirection(racket.matrixWorld)
const across=world(g.bones['mixamorig:RightHandIndex1']).sub(world(g.bones['mixamorig:RightHandPinky1'])).normalize()
const forward=world(hand).sub(world(hand.parent)).normalize()
const middle=world(g.bones['mixamorig:RightHandMiddle1'])
assert.ok(axis.dot(across)>.95&&axis.dot(forward)>0)
assert.ok(world(racket).distanceTo(middle)<.035)
console.log('Grip axis',axis.toArray(),'offset from middle knuckle',world(racket).distanceTo(middle))
const bounds=new T.Box3()
for(const mesh of racket.children){
 mesh.geometry.computeBoundingBox()
 mesh.updateMatrix()
 bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix))
}
const length=()=>racket.localToWorld(new T.Vector3(0,bounds.max.y,0))
 .distanceTo(racket.localToWorld(new T.Vector3(0,bounds.min.y,0)))
assert.deepEqual(g.clips.map(c=>c.name).sort(),['complain_01','cry','defeat_03','idle','run','wait','warm_up'])
const mixer=new T.AnimationMixer(g.root),warnings=[],warn=console.warn
console.warn=(...args)=>{warnings.push(args.join(' '))}
try{
 for(const clip of g.clips){
  const action=mixer.clipAction(clip).play()
  mixer.update(clip.duration*.4)
  assert.ok(length()>.65&&length()<.75)
  console.log(clip.name,clip.tracks.length,length().toFixed(3)+' m')
  if(['run','defeat_03'].includes(clip.name)){
   const values=clip.tracks.find(t=>t.name==='mixamorigHips.position').values
   const ranges=[0,1,2].map(i=>{
    const v=values.filter((_,j)=>j%3===i)
    return Math.max(...v)-Math.min(...v)
   })
   console.log('dX, dY, dZ',ranges)
   assert.ok(!ranges[0]&&ranges[1]>0&&!ranges[2])
  }
  action.stop()
 }
}finally{console.warn=warn}
assert.deepEqual(warnings,[])
console.log('PASS: 0 warnings')
