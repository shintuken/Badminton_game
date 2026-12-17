// Depth-buffered software rendering of the same skeletal geometry when WebGL is unavailable.
import * as T from './three.module.min.js'
const caches=new WeakMap(),project=new T.Matrix4(),point=new T.Vector3(),normal=new T.Vector3(),light=new T.Vector3(-.36,.78,.52).normalize(),normalMatrix=new T.Matrix3()
export function actorFrame(root,camera,pv,w,h){
 const center=point.set(0,1.43,0).applyMatrix4(root.matrixWorld).applyMatrix4(pv)
 const d=center.z,px=(center.x+1)*w*.5,py=(1-center.y)*h*.5
 const size=Math.min(880,Math.max(128,Math.ceil(h*camera.projectionMatrix.elements[5]*3.95/(-new T.Vector3(0,1.4,0).applyMatrix4(root.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z)/32)*32))
 let cache=caches.get(root)
 if(!cache||cache.size!==size){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size)
  cache={size,ctx,canvas,img,depth:new Float32Array(size*size),pixels:new Uint32Array(img.data.buffer)}
  caches.set(root,cache)
 }
 const {ctx,canvas,img,depth,pixels}=cache
 depth.fill(2);pixels.fill(0)
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const geom=o.geometry,pos=geom.attributes.position,norm=geom.attributes.normal,idx=geom.index?.array
  const q=o.userData.projected??=new Float64Array(pos.count*4)
  const polished=!!root.userData.chibi
  project.multiplyMatrices(pv,o.matrixWorld);normalMatrix.getNormalMatrix(o.matrixWorld)
  for(let i=0,k=0;i<pos.count;i++,k+=4){
   point.fromBufferAttribute(pos,i)
   if(o.isSkinnedMesh)o.applyBoneTransform(i,point)
   point.applyMatrix4(project)
   q[k]=(point.x+1)*w*.5-px+size*.5;q[k+1]=(1-point.y)*h*.5-py+size*.5;q[k+2]=point.z
   q[k+3]=normal.fromBufferAttribute(norm,i).applyMatrix3(normalMatrix).normalize().dot(light)
  }
  const col=o.material.color.getHex(),n=idx?idx.length:pos.count
  const lut=polished?new Uint32Array(101):null
  if(lut){for(let j=0;j<=100;j++){
    const l=j/50-1,a=o.material.isMeshBasicMaterial?1:.68+.43*Math.max(0,l)+.12*Math.max(0,-l)
    const spec=o.material.isMeshBasicMaterial?0:Math.pow(Math.max(0,l),9)*(o.material.metalness>.2?43:13)
    const glow=o.material.emissiveIntensity||0,em=o.material.emissive?.getHex()||0
    const r=Math.min(255,(col>>16)*a+spec+(em>>16)*glow*.3),g=Math.min(255,((col>>8)&255)*a+spec+((em>>8)&255)*glow*.3),b=Math.min(255,(col&255)*a+spec+(em&255)*glow*.3)
    lut[j]=0xff000000|r|(g<<8)|(b<<16)
   }}
  for(let i=0;i<n;i+=3){
   const a=4*(idx?idx[i]:i),b=4*(idx?idx[i+1]:i+1),c=4*(idx?idx[i+2]:i+2)
   const ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],cx=q[c],cy=q[c+1],u=bx-ax,v=by-ay,r=cx-ax,s=cy-ay,D=u*s-v*r
   if(Math.abs(D)<.001)continue
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)))
   const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(size-1,Math.floor(Math.max(ay,by,cy)))
   const L=(q[a+3]+q[b+3]+q[c+3])/3,shade=o.material.isMeshBasicMaterial?1:L>.6?1.12:L>.02?.98:.72
   const color=0xff000000|Math.min(255,(col>>16)*shade)|(Math.min(255,((col>>8)&255)*shade)<<8)|(Math.min(255,(col&255)*shade)<<16)
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const m=((x-ax)*s-(y-ay)*r)/D,l=((y-ay)*u-(x-ax)*v)/D
    if(m<0||l<0||m+l>1)continue
    const z=q[a+2]*(1-m-l)+m*q[b+2]+l*q[c+2],offset=y*size+x
    if(z<depth[offset]){depth[offset]=z;pixels[offset]=lut?lut[Math.max(0,Math.min(100,Math.round(50+50*(q[a+3]*(1-m-l)+q[b+3]*m+q[c+3]*l))))]:color}
   }
  }
 })
 ctx.putImageData(img,0,0)
 return {layer:100,d,glow:root.userData.rageTint,texture:canvas,px,py,width:size,height:size,cx:.5,cy:.5,rotation:0,alpha:1}
}
