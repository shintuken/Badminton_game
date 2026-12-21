import assert from 'node:assert/strict'
import {loadInitial,createModelResources,prefetchPlan,HERO_MODELS,SHARED_MODELS} from './dist/resource-loading.mjs'
import {existsSync,readFileSync} from 'node:fs'
const tick=()=>new Promise(r=>setTimeout(r,0))
let report=[],release
const slow=new Promise(r=>release=r)
const initial=loadInitial([()=>slow,async()=>{}],(n,t)=>report.push([n,t]))
await tick();assert.deepEqual(report,[[0,2],[1,2]]);release();await initial
assert.deepEqual(report.at(-1),[2,2])
await assert.rejects(loadInitial([async()=>{throw new Error('network')}],()=>{}),/network/)
let calls=[]
const fetcher=(url,opts)=>new Promise((resolve,reject)=>{
 calls.push({url,opts,finish:()=>resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})})
 opts.signal.addEventListener('abort',()=>reject(new Error('aborted')))
})
const r=createModelResources({fetcher})
r.plan(['a','b','c']);await tick();assert.equal(calls.length,1)
const a=r.read('a');r.pause();assert.equal(calls[0].opts.signal.aborted,false)
calls[0].finish();await a;await tick();assert.equal(calls.length,1);await r.read('a');assert.equal(calls.length,1)
r.plan(['b','c']);await tick();r.pause();assert.equal(calls[1].opts.signal.aborted,true)
const b=r.read('b');await tick();assert.equal(calls.length,3);calls[2].finish();await b
r.plan(['c']);await tick();calls[3].finish();await tick();assert.equal(calls.length,4)
const weak=createModelResources({fetcher,connection:()=>({effectiveType:'3g'})});weak.plan(['d']);await tick();assert.equal(calls.length,4)
assert.equal(prefetchPlan([4,1])[0],HERO_MODELS[4]);assert.equal(prefetchPlan([4,1])[1],SHARED_MODELS[0])
for(const f of [...HERO_MODELS,...SHARED_MODELS,'art/initial-loading.webp'])assert(existsSync('dist/'+f.split('?')[0]),f)
const html=readFileSync('dist/index.html','utf8');assert(html.includes('initial-loading.mjs?v=4.11.3'));assert(html.includes('id="loadingVs"'))
console.log('PASS initial progress, network failure, same-request promotion/cache, single background transfer, cancellation/restart, slow network policy, assets')
