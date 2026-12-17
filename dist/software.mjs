import {actorFrame} from './raster.mjs'
import * as T from './three.module.min.js';
// Lightweight perspective fallback for systems without a WebGL context.
export class SoftwareRenderer{
constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');this.shadowMap={enabled:false};this.ratio=1;this.isSoftware=true;this.geo=new T.IcosahedronGeometry(1,0);this.last=0}
setPixelRatio(r){this.ratio=Math.min(r,1.2)}
setSize(w,h,css=true){this.domElement.width=w*this.ratio;this.domElement.height=h*this.ratio;if(css){this.domElement.style.width=w+'px';this.domElement.style.height=h+'px'}this.last=0}
render(scene,camera){
 const now=performance.now()
 if(now-this.last<25&&this.domElement.width>400)return
 this.last=now
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
 const w=this.domElement.width,h=this.domElement.height
 const key=[w,h,...camera.matrixWorld.elements,...camera.projectionMatrix.elements,...scene.children.filter(o=>o.userData.scenery&&o.visible).map(o=>o.id),this.venue].join(',')
 if(this.cacheKey!==key){
  this.cacheKey=key
  this.backdrop??=document.createElement('canvas')
  this.backdrop.width=w;this.backdrop.height=h
  this.draw(scene,camera,this.backdrop.getContext('2d'),true)
 }
 this.ctx.drawImage(this.backdrop,0,0)
 this.draw(scene,camera,this.ctx,false)
}
draw(scene,camera,ctx,background){
 let w=this.domElement.width,h=this.domElement.height
 if(background){ctx.fillStyle=scene.background?.getStyle()||'#18263d';ctx.fillRect(0,0,w,h)}
 const list=[],pv=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 let v=new T.Vector3(),p=new T.Vector3(),normal=new T.Vector3()
function project(x,y,z,m){v.set(x,y,z).applyMatrix4(m);return [v.x*w/2+w/2,-v.y*h/2+h/2,v.z]}
scene.traverseVisible(o=>{
if(!!o.userData.scenery!==background)return
if(o.userData.rigPart)return
if(o.userData.actor){list.push(actorFrame(o,camera,pv,w,h));return}
if(o.isSprite){
 const image=o.material?.map?.image
 if(!image||!(image.naturalWidth||image.width)||image.complete===false)return
 const world=o.getWorldPosition(new T.Vector3()),cameraPoint=world.clone().applyMatrix4(camera.matrixWorldInverse)
 if(cameraPoint.z>=-.05)return
 const center=world.project(camera),px=(center.x+1)*w/2,py=(1-center.y)*h/2
 if(center.z>1||center.z< -1)return
 const size=o.getWorldScale(new T.Vector3()),pixels=h*camera.projectionMatrix.elements[5]/(-2*cameraPoint.z)
 list.push({layer:100,d:center.z+(o.material.map?.isCanvasTexture ? .0001 : 0),texture:image,px,py,width:size.x*pixels,height:size.y*pixels,cx:o.center.x,cy:o.center.y,rotation:o.material.rotation||0,alpha:o.material.opacity??1})
 return
}
if(!o.isMesh||!o.material?.color)return;let m=new T.Matrix4().multiplyMatrices(pv,o.matrixWorld);let layer=(o.geometry.type==='BoxGeometry'&&o.position.y<.11 && Math.max(o.scale.x,o.scale.z)>1)?o.position.y+10:100;let col=o.material.color;let alpha=o.material.opacity??1;
const mid=project(0,0,0,m);if(mid[2]>1.2||mid[2]<-1.2)return;
if(o.geometry.type==='SphereGeometry'||o.geometry.type==='TorusGeometry'){let r=o.geometry.type==='TorusGeometry'?o.geometry.parameters.radius:1;let px=project(r,0,0,m),py=project(0,r,0,m),pz=project(0,0,r,m);let rx=Math.max(1,Math.abs(px[0]-mid[0]),Math.abs(py[0]-mid[0]),Math.abs(pz[0]-mid[0])),ry=Math.max(1,Math.abs(px[1]-mid[1]),Math.abs(py[1]-mid[1]),Math.abs(pz[1]-mid[1]));list.push({layer,d:mid[2],ellipse:[mid[0],mid[1],rx,ry],stroke:o.geometry.type==='TorusGeometry',color:col.getStyle(),alpha});return}
let geo=o.geometry.type==='IcosahedronGeometry'?this.geo:o.geometry,at=geo.attributes.position,idx=geo.index;let n=idx?idx.count:at.count;let cache=[];for(let i=0;i<at.count;i++)cache.push(project(at.getX(i),at.getY(i),at.getZ(i),m));
for(let i=0;i<n;i+=3){let ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2,a=cache[ia],b=cache[ib],c=cache[ic];if(!a||!b||!c)continue;if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)continue;let shade=.75;const norms=geo.attributes.normal;if(norms){normal.set(norms.getX(ia),norms.getY(ia),norms.getZ(ia)).transformDirection(o.matrixWorld);shade=.61+.35*Math.max(0,normal.dot(p.set(-.3,.8,.5).normalize()))}let color=col.clone().multiplyScalar(shade).getStyle();list.push({layer,d:(a[2]+b[2]+c[2])/3,pts:[a,b,c],color,alpha})}});
list.sort((a,b)=>a.layer-b.layer||b.d-a.d);for(let f of list){ctx.globalAlpha=f.alpha;if(f.texture){ctx.save();if(f.glow){ctx.shadowBlur=9;ctx.shadowColor=f.glow}ctx.translate(f.px,f.py);ctx.rotate(-f.rotation);ctx.drawImage(f.texture,-f.width*f.cx,-f.height*(1-f.cy),f.width,f.height);ctx.restore();continue}ctx.fillStyle=ctx.strokeStyle=f.color;ctx.beginPath();if(f.ellipse){ctx.ellipse(...f.ellipse,0,0,Math.PI*2);if(f.stroke){ctx.lineWidth=2;ctx.stroke()}else ctx.fill()}else{ctx.moveTo(f.pts[0][0],f.pts[0][1]);ctx.lineTo(f.pts[1][0],f.pts[1][1]);ctx.lineTo(f.pts[2][0],f.pts[2][1]);ctx.closePath();ctx.fill();ctx.lineWidth=.4;ctx.stroke()}}ctx.globalAlpha=1
}}
