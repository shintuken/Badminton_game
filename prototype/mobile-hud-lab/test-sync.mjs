import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {BASE} from './config.mjs';
const dir=await mkdtemp(join(tmpdir(),'hud-sync-'));
process.env.PORT='0';process.env.HUD_DATA_DIR=dir;process.env.HUD_SYNC_KEY='local-test-key-no-production-secret';process.env.HUD_ORIGIN='https://example.test';
const {start,validate}=await import('./server.mjs');const s=start();await new Promise(r=>s.once('listening',r));const url='http://127.0.0.1:'+s.address().port;
const h={'X-HUD-Key':process.env.HUD_SYNC_KEY,'Content-Type':'application/json',Origin:process.env.HUD_ORIGIN};
try{assert.throws(()=>validate({...BASE,cameraScale:99}));assert.equal((await fetch(url+'/api/config',{method:'POST',body:JSON.stringify(BASE)})).status,401);assert.equal((await fetch(url+'/api/config',{method:'POST',headers:{...h,Origin:'https://wrong.test'},body:JSON.stringify(BASE)})).status,403);assert.equal((await fetch(url+'/api/config/latest',{headers:h})).status,404);const c=structuredClone(BASE);c.controls[0].x=18.5;const post=await fetch(url+'/api/config',{method:'POST',headers:h,body:JSON.stringify(c)});assert.equal(post.status,201);const r=await post.json();assert.equal(r.config.controls[0].x,18.5);assert.equal(post.headers.get('Access-Control-Allow-Origin'),process.env.HUD_ORIGIN);const get=await fetch(url+'/api/config/latest',{headers:h});assert.deepEqual(await get.json(),r);const t=await fetch(url+'/api/config/test',{method:'POST',headers:h,body:JSON.stringify(BASE)});assert.equal(t.status,201);assert.deepEqual(await (await fetch(url+'/api/config/latest',{headers:h})).json(),r);assert.equal((await fetch(url+'/api/config',{method:'POST',headers:h,body:'{"bad":true}'})).status,400);console.log('PASS authorized save, receipt, read latest, validation, CORS, isolated test channel')}finally{await new Promise(r=>s.close(r));await rm(dir,{recursive:true,force:true})}
