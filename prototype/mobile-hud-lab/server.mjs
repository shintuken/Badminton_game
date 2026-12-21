import http from 'node:http';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {join} from 'node:path';
import {BASE,normalize} from './config.mjs';
const PORT=Number(process.env.PORT||10000),ORIGIN=process.env.HUD_ORIGIN||'https://shuttle-legends-mobile-hud-lab.onrender.com',KEY=process.env.HUD_SYNC_KEY||'',DATA_DIR=process.env.HUD_DATA_DIR||'/tmp/sl-hud-config';
const limit=16000;
function authorized(req){const k=Buffer.from(req.headers['x-hud-key']||''),v=Buffer.from(KEY);return v.length>=24&&k.length===v.length&&timingSafeEqual(k,v)}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))}
export function validate(raw){if(!raw||typeof raw!=='object'||raw.camera!=='Focus Hero'||!Number.isFinite(raw.cameraScale)||raw.cameraScale<1||raw.cameraScale>1.45||!Array.isArray(raw.controls)||raw.controls.length!==8)throw Error('Config không hợp lệ');
const range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
for(const c of BASE.controls){const matches=raw.controls.filter(x=>x?.name===c.name);if(matches.length!==1)throw Error('Thiếu hoặc trùng nút');const v=matches[0];if(!range(v.x,0,100)||!range(v.y,0,100)||!range(v.s,50,160)||!range(v.o,10,100))throw Error('Thông số ngoài giới hạn')}
if(raw.joystick&&(!['fixed','floating'].includes(raw.joystick.type)||!range(raw.joystick.sensitivity,50,150)||!range(raw.joystick.deadzone,5,20)||!range(raw.joystick.range,70,130)))throw Error('Joystick không hợp lệ');
return normalize(raw)}
async function body(req){let n=0,chunks=[];for await(const c of req){n+=c.length;if(n>limit)throw Error('Payload quá lớn');chunks.push(c)}return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
let tail=Promise.resolve();
function enqueue(fn){const p=tail.then(fn);tail=p.catch(()=>{});return p}
const handler=async(req,res)=>{const origin=req.headers.origin;if(origin===ORIGIN){res.setHeader('Access-Control-Allow-Origin',ORIGIN);res.setHeader('Vary','Origin')}if(origin&&origin!==ORIGIN)return send(res,403,{error:'Origin không được phép'});
if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type,X-HUD-Key');return send(res,204,{})}
const path=new URL(req.url,'http://localhost').pathname;if(req.method==='GET'&&path==='/health')return send(res,200,{ok:true,service:'hud-config-sync',version:'5.0.7-sync.1'});
if(!['/api/config/latest','/api/config','/api/config/test'].includes(path))return send(res,404,{error:'Not found'});
if(!authorized(req))return send(res,401,{error:'Thiếu mã đồng bộ'});
if(req.method==='GET'&&path==='/api/config/latest'){try{return send(res,200,JSON.parse(await readFile(join(DATA_DIR,'latest.json'),'utf8')))}catch(e){return send(res,404,{error:'Chưa có cấu hình trong phiên server hiện tại'})}}
if(req.method!=='POST'||path==='/api/config/latest')return send(res,405,{error:'Method not allowed'});
let cfg;try{cfg=validate(await body(req))}catch(e){return send(res,400,{error:e.message})}
const test=path.endsWith('/test'),receipt={id:randomUUID(),savedAt:new Date().toISOString(),config:cfg};
try{await enqueue(async()=>{await mkdir(DATA_DIR,{recursive:true,mode:0o700});const name=test?'test.json':'latest.json',tmp=join(DATA_DIR,name+'.'+receipt.id+'.tmp');await writeFile(tmp,JSON.stringify(receipt),{mode:0o600});await rename(tmp,join(DATA_DIR,name));console.log((test?'HUD_CONFIG_TEST ':'HUD_CONFIG_SAVED ')+JSON.stringify(receipt))});return send(res,201,receipt)}catch(e){console.error('HUD_SAVE_FAILED',e.message);return send(res,503,{error:'Server chưa lưu được, thử lại'})}};
export function start(){return http.createServer((req,res)=>handler(req,res).catch(e=>{if(!res.headersSent)send(res,500,{error:'Server error'});else res.end()})).listen(PORT,'0.0.0.0')}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1])start().on('listening',()=>console.log('HUD sync API ready'));
