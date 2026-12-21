// Loading infrastructure only; no match or gameplay state.
export async function loadInitial(tasks,onProgress){
 let done=0,failed=false
 onProgress(0,tasks.length)
 try{await Promise.all(tasks.map(async task=>{await task();if(!failed)onProgress(++done,tasks.length)}))}catch(err){failed=true;throw err}
}
export const HERO_MODELS=['models/lyra.glb','models/kael.glb','models/zephyr.glb','models/titan.glb','models/volt.glb?v=rig2']
export const SHARED_MODELS=['models/shared_anims.glb','models/dive_save_anims.glb']
export function prefetchPlan(ids,{tutorial=false}={}){
 return [...new Set([HERO_MODELS[ids[0]],SHARED_MODELS[0],HERO_MODELS[ids[1]],SHARED_MODELS[1],...(tutorial?[HERO_MODELS[2],HERO_MODELS[0]]:[])].filter(Boolean))]
}
// A single low-priority background transfer. Actual model consumers promote
// the same in-flight request, and can use its bytes without a second fetch.
export function createModelResources({fetcher=(...a)=>fetch(...a),connection=()=>globalThis.navigator?.connection,maxBytes=12*1024*1024}={}){
 const active=new Map(),stored=new Map()
 let queue=[],paused=true,bytes=0,background=null
 function remember(url,data){
  if(data.byteLength>maxBytes)return
  if(stored.has(url))return
  stored.set(url,data);bytes+=data.byteLength
  while(bytes>maxBytes){const [k,v]=stored.entries().next().value;stored.delete(k);bytes-=v.byteLength}
 }
 function fetchBytes(url,low){
  const existing=active.get(url)
  if(existing&&!existing.controller.signal.aborted){if(!low)existing.low=false;return existing.promise}
  const controller=new AbortController(),entry={low,controller,promise:null}
  entry.promise=Promise.resolve().then(async()=>{
   const res=await fetcher(url,{signal:controller.signal,priority:low?'low':'high'})
   if(!res.ok)throw new Error('Model HTTP '+res.status)
   const data=await res.arrayBuffer()
   if(controller.signal.aborted)throw new Error('Cancelled')
   remember(url,data);return data
  }).finally(()=>{if(active.get(url)===entry)active.delete(url)})
  active.set(url,entry);return entry.promise
 }
 function read(url){
  if(stored.has(url))return Promise.resolve(stored.get(url))
  return fetchBytes(url,false)
 }
 function pump(){
  const c=connection()
  if(paused||background||c?.saveData||['slow-2g','2g','3g'].includes(c?.effectiveType))return
  while(queue.length){
   const url=queue.shift()
   if(stored.has(url)||active.has(url))continue
   background=url
   fetchBytes(url,true).catch(()=>{}).finally(()=>{background=null;pump()})
   break
  }
 }
 function cancelUnneeded(keep=[]){
  for(const [url,entry] of active)if(entry.low&&!keep.includes(url))entry.controller.abort()
 }
 function plan(urls){queue=[...new Set(urls)];cancelUnneeded(queue);paused=false;pump()}
 function pause(){paused=true;queue=[];cancelUnneeded()}
 return {read,plan,pause}
}
export const modelResources=createModelResources()
