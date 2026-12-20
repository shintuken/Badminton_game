// Visual-only ground correction for a baked dive. The hero parent is upright
// and unit-scaled during this branch. Respect the arena's camera-shake offset.
export function groundDive(root,courtY=.074){
 // updateWorldMatrix() alone does NOT run SkinnedMesh.updateMatrixWorld(),
 // which refreshes bindMatrixInverse in attached mode. Using the old inverse
 // measures the previous corrected frame, causing a feedback lift each frame.
 if(root.parent)root.parent.updateWorldMatrix(true,false)
 root.updateMatrixWorld(true)
 const ground=(root.parent?.matrixWorld.elements[13]||0)+courtY
 let minY=Infinity
 root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  o.computeBoundingBox()
  const bounds=o.boundingBox.clone().applyMatrix4(o.matrixWorld)
  minY=Math.min(minY,bounds.min.y)
 })
 const lift=Number.isFinite(minY)?Math.max(0,ground-minY):0
 root.position.y+=lift
 root.updateMatrixWorld(true)
 return lift
}
