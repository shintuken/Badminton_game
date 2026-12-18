// Small MJPEG AVI muxer, fixed simulation frame timestamps (works without WebCodecs).
export function mjpegAVI(frames,w,h,fps){
 const four=s=>Uint8Array.from([...s].map(c=>c.charCodeAt(0)))
 const u=(n)=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,n,true);return a}
 const s16=n=>{const a=new Uint8Array(2);new DataView(a.buffer).setUint16(0,n,true);return a}
 const join=(...parts)=>{const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){a.set(p,at);at+=p.length}return a}
 const chunk=(tag,data)=>join(four(tag),u(data.length),data,new Uint8Array(data.length%2))
 const list=(tag,...parts)=>chunk('LIST',join(four(tag),...parts))
 const max=Math.max(...frames.map(f=>f.length))
 const avih=chunk('avih',join(u(Math.round(1e6/fps)),u(max*fps),u(0),u(16),u(frames.length),u(0),u(1),u(max),u(w),u(h),new Uint8Array(16)))
 const strh=chunk('strh',join(four('vids'),four('MJPG'),u(0),s16(0),s16(0),u(0),u(1),u(fps),u(0),u(frames.length),u(max),u(0xffffffff),u(0),s16(0),s16(0),s16(w),s16(h)))
 const strf=chunk('strf',join(u(40),u(w),u(h),s16(1),s16(24),four('MJPG'),u(w*h*3),new Uint8Array(16)))
 const hdrl=list('hdrl',avih,list('strl',strh,strf))
 let offset=4;const idx=[],movi=[]
 for(const frame of frames){const data=chunk('00dc',frame);idx.push(join(four('00dc'),u(16),u(offset),u(frame.length)));movi.push(data);offset+=data.length}
 const body=join(four('AVI '),hdrl,list('movi',...movi),chunk('idx1',join(...idx)))
 return new Blob([four('RIFF'),u(body.length),body],{type:'video/x-msvideo'})
}
