// V4.8 – arcade physics in world units. The actual court remains fixed in online.
export const PHYSICS_FIELDS={
 global:[
 ['netHeight','Chiều cao lưới',1.55,1,2.5,.01],
 ['gravity','Trọng lực',9.81,4,20,.01],
 ['backline','Biên cuối sân',7.37,5,9,.01],
 ['sideLine','Biên ngang × độ rộng',4.35,3,5,.01],
 ['drag','Giảm quãng đường do lực cản',.08,0,.4,.01]],
 clear:[
 ['clearMinSpeed','Tốc độ ngang nhẹ',2.7,1,8,.1],
 ['clearMaxSpeed','Tốc độ ngang mạnh',6.5,4,16,.1],
 ['clearMinLift','Vận tốc nâng nhẹ',3.4,0,7,.1],
 ['clearMaxLift','Vận tốc nâng mạnh',5.9,3,12,.1],
 ['netLift','Lực nâng bỏ nhỏ sát lưới',5,1,8,.1],
 ['dropThreshold','Ngưỡng bỏ nhỏ (0–1)',.25,0,.6,.01]],
 smash:[
 ['smashMinSpeed','Tốc độ ngang nhẹ',17.5,5,25,.1],
 ['smashMaxSpeed','Tốc độ ngang mạnh',22,10,35,.1],
 ['smashMinDown','Vận tốc xuống nhẹ',.15,0,3,.05],
 ['smashMaxDown','Vận tốc xuống mạnh',1.2,0,6,.05],
 ['smashNearAngle','Góc dốc bổ sung khi gần lưới',4.5,0,8,.1],
 ['smashStamina','Stamina tiêu hao',15,0,40,1]],
 timing:[
 ['chargeTime','Tích lực tối đa (giây)',.8,.2,2,.05],
 ['perfectRadius','Tỷ lệ vùng Perfect',.62,.2,.95,.01],
 ['perfectMinHeight','Độ cao Perfect tối thiểu',.5,.1,1.3,.05],
 ['perfectMaxHeight','Độ cao Perfect tối đa',2.65,1.5,3.25,.05]],
 contact:[
 ['reachMultiplier','Hệ số tầm đánh',1,.7,1.5,.01],
 ['maxContactHeight','Trần tiếp xúc',3.25,2,4,.05],
 ['minContactHeight','Sàn tiếp xúc',.08,.03,.4,.01],
 ['accuracyError','Hệ số sai số thường',1,0,3,.05]],
 hero:[
 ['heroPower','Ảnh hưởng chỉ số lực',.012,0,.08,.002],
 ['fatiguePower','Lực khi mệt (0–1)',.82,.4,1,.01],
 ['ultimateArc','Độ cong Ultimate',1.9,.6,4,.05]],
 ai:[
 ['aiMinClear','Lực phông tối thiểu của bot',.62,0,1,.01],
 ['aiSafety','Tỷ lệ bot chọn phương án hợp lệ',.92,0,1,.01],
 ['aiMinSmash','Lực Smash tối thiểu của bot',.7,0,1,.01]]
}
export const PHYSICS_DEFAULT=Object.freeze(Object.fromEntries(Object.values(PHYSICS_FIELDS).flat().map(([k,l,v])=>[k,v])))
export function sanitizePhysics(input={}){
 const c=Object.fromEntries(Object.values(PHYSICS_FIELDS).flat().map(([k,l,d,min,max])=>[k,typeof input?.[k]==='number'&&Number.isFinite(input[k])?Math.max(min,Math.min(max,input[k])):d]))
 for(const [a,b] of [['clearMinSpeed','clearMaxSpeed'],['clearMinLift','clearMaxLift'],['smashMinSpeed','smashMaxSpeed'],['smashMinDown','smashMaxDown'],['perfectMinHeight','perfectMaxHeight'],['minContactHeight','maxContactHeight']])if(c[a]>c[b])c[b]=c[a]
 return c
}
const mix=(a,b,t)=>a+(b-a)*t
// Ballistic shape converted into existing normalized flight representation; duration
// can be retimed by arcade presentation/hero skills without forcing clearance.
export function physicalShot(c,{type,charge,sx,sz,sy,tx,side,power=5,stamina=100,toward=0}){
 const smash=type==='smash'||type==='drive', strength=Math.max(0,Math.min(1,charge))
 const mult=(1+(power-5)*c.heroPower)*(stamina<8?c.fatiguePower:1)
 const vx=(type==='net'?0.78:1)*mix(smash?c.smashMinSpeed:c.clearMinSpeed,smash?c.smashMaxSpeed:c.clearMaxSpeed,strength)*mult
 const vy=type==='net'?c.netLift:smash?-(mix(c.smashMinDown,c.smashMaxDown,strength)+c.smashNearAngle*Math.max(0,Math.min(1,(3.5-Math.abs(sz))/2))*Math.max(0,Math.min(1,(sy-1)/1.1))):mix(c.clearMinLift,c.clearMaxLift,strength)
 const seconds=(vy+Math.sqrt(vy*vy+2*c.gravity*Math.max(.03,sy)))/c.gravity
 const depth=Math.max(.05,vx*seconds*(1-c.drag))*(toward>.4?.90:toward<-.4?1.06:1)
 // Aim remains arcade-style: lateral target is scaled by available range.
 const tz=sz+side*depth
 const x=sx+(tx-sx)*Math.min(1,depth/(Math.abs(sz)+2))
 return {tx:x,tz,arc:c.gravity*seconds*seconds/8,seconds}
}
export function classifyTrajectory(ball,c,width,position){
 const side=ball.from?1:-1
 const end=position(ball,1)
 let netT=null,netHeight=null
 if(ball.sz*side<0&&end.z*side>=0){
  let lo=0,hi=1
  for(let n=0;n<30;n++){const mid=(lo+hi)/2;if(position(ball,mid).z*side<0)lo=mid;else hi=mid}
  netT=hi;const p=position(ball,hi);netHeight=p.y
  if(Math.abs(p.x)<=c.sideLine*width*1.10&&p.y<c.netHeight)return {fault:'NET',netT,netHeight,endT:netT,x:p.x,z:0}
 }
 const fault=end.z*side<=0?'SHORT':Math.abs(end.z)>c.backline+1e-6||Math.abs(end.x)>c.sideLine*width+1e-6?'OUT':null
 return {fault,netT,netHeight,endT:1,x:end.x,z:end.z}
}
