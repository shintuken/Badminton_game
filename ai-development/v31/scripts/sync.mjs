#!/usr/bin/env node
// Shuttle Legends V3.1: an opt-in cooperative docs-only Git synchronization CLI.
// Never modifies source checkout, game refs, Render or deploy configuration.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

const DOCS = 'refs/heads/docs/ai-framework-v3';
const ROOT = 'ai-development/v31';
const LOCK = ROOT + '/state/LOCK.json';
const MIRROR = ROOT + '/state/LOCK.md';
const AUDIT = ROOT + '/state/SESSION_LOG.md';
const TARGETS = Object.freeze({
  'STG-PC': 'refs/heads/develop',
  'STG-MOBILE': 'refs/heads/feature/mobile',
  'PROD-PC': 'refs/heads/main',
  'PROD-MOBILE': 'refs/heads/main',
});
const PERMS = ['READ_ONLY','PATCH_LOCAL'];
const STATUSES = ['IN_PROGRESS','REVIEW','BLOCKED','DONE'];
const fail = s => { throw new Error(s); };
const SHA = /^[a-f0-9]{40}$/;
const TASK = /^[A-Z][A-Z0-9-]{1,79}$/;
const OWNER = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const now = () => new Date().toISOString();

function git(cwd, args, {allowEmpty=false, label=args[0]}={}) {
  const p = spawnSync('git', args, {cwd, encoding:'utf8', stdio:['ignore','pipe','pipe'], env:{...process.env,GIT_TERMINAL_PROMPT:'0'}, maxBuffer:32*1024*1024,timeout:240000});
  if (p.error || p.status !== 0) fail('Git '+label+' không thành công; không tiếp tục, không force-push. Kiểm tra quyền, remote/ref hoặc kết nối. Không in stderr có thể chứa credential.');
  const data = p.stdout?.trim() ?? '';
  if (!allowEmpty && !data && ['rev-parse','ls-remote','remote'].includes(label)) fail('Git '+label+' không trả kết quả.');
  return data;
}
function args(raw){
  const cmd=raw[0]; if(!['sync-framework','sync-task','sync-report'].includes(cmd)) fail('Dùng sync-framework, sync-task hoặc sync-report; xem GUIDE.md.');
  const allowed={
    'sync-framework':['repo','out'],
    'sync-task':['repo','expect','task','owner','target','base','permission','approval'],
    'sync-report':['repo','expect','task','owner','target','status','report','release','candidate'],
  }[cmd], p={};
  for(let i=1;i<raw.length;i++){
    const k=raw[i]; if(!k.startsWith('--')||!allowed.includes(k.slice(2))||Object.hasOwn(p,k.slice(2))) fail('Cờ sai, không hỗ trợ hoặc bị lặp.');
    const name=k.slice(2);
    if(name==='release'){p[name]=true;continue;}
    const v=raw[++i]; if(!v||v.startsWith('--')||v.startsWith('-'))fail('Thiếu giá trị cho --'+name);
    p[name]=v;
  }
  return {cmd,p};
}
function req(p,k,re){if(typeof p[k]!=='string'||!re.test(p[k]))fail('Thiếu hoặc sai --'+k);return p[k];}
function denySecrets(t){
  if(/(?:-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16}|https?:\/\/[^\s/@]+:[^\s/@]+@|\b(?:authorization|password|api[_ -]?key|secret|access[_ -]?token)\s*[:=]\s*["']?[^\s"']{8,})/i.test(t)) fail('Nội dung giống credential/secret; loại bỏ trước khi đồng bộ.');
}
function readReport(file){
  const s=fs.lstatSync(file);if(!s.isFile()||s.isSymbolicLink()||s.size>128*1024)fail('Report phải là file thường <=128 KiB.');
  const text=fs.readFileSync(file,'utf8').trim();
  if(text.length<10||text.includes('\0'))fail('Report quá ngắn hoặc dữ liệu không hợp lệ.');
  const match=text.match(/^Test:[ \t]*(PASS|FAIL|NOT RUN|N\/A)[ \t]+[^\s][^\r\n]*$/m);
  if(!match||!/^Handoff:[ \t]*\S/m.test(text))fail('Report cần dòng Test: PASS|FAIL|NOT RUN|N/A + bằng chứng và Handoff: ...');
  denySecrets(text);
  return {text,test:match[1]};
}
function resolveRemote(repo){
  const root=git(repo,['rev-parse','--show-toplevel']);
  const raw=git(root,['remote','get-url','origin']);
  // Refuse Git remote helpers that can execute arbitrary commands. No credential printed.
  if(raw.startsWith('-')||raw.includes('\n')||raw.includes('\r')||raw.includes('\0')||raw.includes('::'))fail('Origin không an toàn.');
  if(/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(raw)&&! /^(https|ssh|file):\/\//.test(raw))fail('Chỉ hỗ trợ HTTPS, SSH, file hoặc đường dẫn local.');
  const remote=/^(https|ssh|file):\/\//.test(raw)||/^[^\s@]+@[^\s:]+:/.test(raw)?raw:path.resolve(root,raw);
  return {root,remote};
}
function remoteTargets(tmp,remote){
  const out=git(tmp,['ls-remote','--heads',remote,...new Set(Object.values(TARGETS))],{label:'ls-remote'});
  const rows=new Map(out.split('\n').filter(Boolean).map(s=>s.split('\t').reverse()));
  const entries=Object.entries(TARGETS).map(([id,ref])=>[id,{ref,sha:rows.get(ref)||null}]);
  return Object.fromEntries(entries);
}
function checkedState(tmp){
  const file=path.join(tmp,LOCK);
  if(!fs.existsSync(file)) fail('Thiếu LOCK.json; dừng và yêu cầu PM kiểm tra lịch sử docs.');
  const st=fs.lstatSync(file); if(st.isSymbolicLink()||!st.isFile())fail('LOCK.json không hợp lệ.');
  const state=JSON.parse(fs.readFileSync(file,'utf8')); if(state?.schema!==1||!Object.hasOwn(state,'lock')||!Object.hasOwn(state,'last'))fail('Schema state không hợp lệ; PM kiểm tra thủ công.');
  if(state.lock!==null){
    const x=state.lock;
    if(typeof x?.task!=='string'||typeof x?.owner!=='string'||!TASK.test(x.task)||!OWNER.test(x.owner)||!Object.hasOwn(TARGETS,x.target)||!SHA.test(x.base)||!PERMS.includes(x.permission)||typeof x.approval!=='string'||typeof x.acquiredAt!=='string'||!(Number.isInteger(x.reportCount)&&x.reportCount>=0))fail('Lock không hợp lệ; PM không tự cấp lại.');
  }
  return state;
}
function safeWrite(tmp, rel, body, {append=false}={}){
  // All relative paths are generated from fixed prefixes and validated IDs.
  const dest=path.resolve(tmp,rel);
  if(!dest.startsWith(tmp+path.sep))fail('Từ chối đường dẫn ngoài checkout tạm.');
  let cursor=tmp;
  for(const part of path.relative(tmp,path.dirname(dest)).split(path.sep)){
    if(!part)continue;
    cursor=path.join(cursor,part);
    if(fs.existsSync(cursor)){const st=fs.lstatSync(cursor);if(st.isSymbolicLink()||!st.isDirectory())fail('Từ chối symlink/thư mục bất thường trong docs.');}
    else fs.mkdirSync(cursor);
  }
  try{const st=fs.lstatSync(dest);if(st.isSymbolicLink()||!st.isFile())fail('Từ chối symlink/file bất thường trong docs.');}catch(e){if(e.code!=='ENOENT')throw e;}
  if(append)fs.appendFileSync(dest,body,'utf8');else fs.writeFileSync(dest,body,'utf8');
}
function updateState(tmp,state,event,files=[]){
  const l=state.lock;
  const text='# Lock V3.1 — nguồn chuẩn machine state\n\nState: '+(l?'HELD':'FREE')+'\n\n'+(l?
    ['Task: '+l.task,'Owner: '+l.owner,'Target: '+l.target,'Baseline: '+l.base,'Permission: '+l.permission,'Acquired: '+l.acquiredAt,'Report count: '+l.reportCount].join('\n\n')+'\n\n':'Chưa có phiên giữ lock trong giao thức này. Không chứng minh không có thay đổi ngoài luồng.\n\n')+'Không tự hết hạn. Lock hợp tác trên nhánh docs; không cấp quyền push/deploy game.\n';
  safeWrite(tmp,LOCK,JSON.stringify(state,null,2)+'\n');
  safeWrite(tmp,MIRROR,text);
  safeWrite(tmp,AUDIT,'\n- '+event+'\n',{append:true});
  return [LOCK,MIRROR,AUDIT,...files];
}
function commitPush(tmp, remote, changed, message){
  git(tmp,['add','--',...changed],{label:'add'});
  // The explicit whitelist is also checked against the index to avoid touching unrelated paths.
  const staged=git(tmp,['diff','--cached','--name-only'],{allowEmpty:true,label:'diff'});
  if(!staged||staged.split('\n').some(f=>!changed.includes(f)||!f.startsWith(ROOT+'/')))fail('Index có thay đổi ngoài phạm vi đồng bộ.');
  git(tmp,['-c','user.name=Shuttle Legends Framework','-c','user.email=framework-sync@users.noreply.github.com','-c','commit.gpgsign=false','commit','-m',message],{label:'commit'});
  const newHead=git(tmp,['rev-parse','HEAD']);
  const parent=git(tmp,['rev-parse','HEAD^']);
  const refHead=git(tmp,['ls-remote','--heads',remote,DOCS],{label:'ls-remote'}).split('\t')[0];
  if(refHead!==parent)fail('Docs HEAD đã đổi trước push; đồng bộ và kiểm tra conflict.');
  // No force, no wildcard: the commit descends from the expected fetched parent.
  // If another writer advanced the ref since fetch, Git rejects non-fast-forward.
  git(tmp,['push','--porcelain',remote,'HEAD:'+DOCS],{label:'push CAS (docs branch only)'});
  return newHead;
}
function exportSnapshot(tmp,p){
  if(!p.out)return undefined;
  const out=path.resolve(p.out);
  if(fs.existsSync(out))fail('--out phải là thư mục mới; không ghi đè.');
  fs.mkdirSync(out,{recursive:true});
  try{
    for(const file of ['AGENTS.md','ai-development','.codex','.agent','.agents']){
      const src=path.join(tmp,file);
      if(!fs.existsSync(src))continue;
      fs.cpSync(src,path.join(out,file),{recursive:true,errorOnExist:true,force:false,filter:f=>!fs.lstatSync(f).isSymbolicLink()});
    }
  }catch{fail('Snapshot có lỗi; kiểm tra thư mục mới đã tạo. Không có remote write.');}
  return out;
}
function main(){
  const {cmd,p}=args(process.argv.slice(2));
  let report=null;
  if(cmd!=='sync-framework'){
    req(p,'expect',SHA);req(p,'task',TASK);req(p,'owner',OWNER);
    if(!Object.hasOwn(TARGETS,p.target))fail('Chọn chính xác một TARGET: STG-PC, STG-MOBILE, PROD-PC, PROD-MOBILE; nếu chưa rõ phải hỏi chủ dự án.');
    if(cmd==='sync-task'){
      req(p,'base',SHA);
      if(!PERMS.includes(p.permission))fail('Chỉ READ_ONLY hoặc PATCH_LOCAL; không cấp quyền push/deploy.');
      if(typeof p.approval!=='string'||p.approval.length<3||p.approval.length>500||/[\x00-\x1f\x7f]/.test(p.approval))fail('--approval cần tham chiếu phê duyệt thực tế, một dòng <=500 ký tự.');
      denySecrets(p.approval);
    }else{
      if(!STATUSES.includes(p.status))fail('--status: IN_PROGRESS/REVIEW/BLOCKED/DONE.');
      if(p.release&&p.status==='IN_PROGRESS')fail('Không release khi IN_PROGRESS.');
      if(p.candidate)req(p,'candidate',SHA);
      if(!p.report)fail('Thiếu --report.');
      report=readReport(path.resolve(p.report));
      if(report.test==='FAIL'&&p.status==='DONE')fail('Test FAIL không được đánh dấu DONE.');
    }
  }
  const {root,remote}=resolveRemote(path.resolve(p.repo||'.'));
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sl-sync-'));
  try{
    git(tmp,['init','--quiet'],{label:'init'});
    // Isolated temporary checkout; fetch only docs branch, then read target heads.
    git(tmp,['fetch','--quiet','--depth=1','--no-tags',remote,DOCS],{label:'fetch docs'});
    git(tmp,['checkout','--quiet','--detach','FETCH_HEAD'],{label:'checkout docs'});
    const head=git(tmp,['rev-parse','HEAD']);
    const targets=remoteTargets(tmp,remote);
    const state=checkedState(tmp);
    if(cmd==='sync-framework'){
      const snapshot=exportSnapshot(tmp,p);
      console.log(JSON.stringify({head,lock:state.lock,last:state.last,targets,...(snapshot?{snapshot}:{})},null,2));return;
    }
    if(p.expect!==head)fail('Docs HEAD đã đổi; chạy sync-framework lại, kiểm tra conflict. Không ghi gì.');
    const actual=targets[p.target]?.sha;
    if(!actual||!SHA.test(actual))fail('Không xác minh được SHA target; dừng.');
    if(cmd==='sync-task'){
      if(state.lock!==null)fail('Lock đang HELD; PM cần bàn giao thật. Không tự reclaim.');
      if(p.base!==actual)fail('Target HEAD đã đổi; đọc lại trước khi nhận việc.');
      state.lock={task:p.task,owner:p.owner,target:p.target,base:p.base,permission:p.permission,approval:p.approval,acquiredAt:now(),reportCount:0};
      const files=updateState(tmp,state,now()+' ACQUIRE '+p.task+' '+p.owner+' '+p.target+' '+p.base+' '+p.permission);
      const newHead=commitPush(tmp,remote,files,'Framework lock: '+p.task+' '+p.target);
      console.log(JSON.stringify({head:newHead,lock:state.lock,targets},null,2));return;
    }
    const l=state.lock;
    if(!l||l.task!==p.task||l.owner!==p.owner||l.target!==p.target)fail('Không đúng owner/task/target của lock đang giữ.');
    if(l.permission==='PATCH_LOCAL'&&p.status==='DONE'&&report.test!=='PASS')fail('PATCH_LOCAL chỉ được DONE khi có Test: PASS kèm bằng chứng.');
    const drift=actual!==l.base;
    if(drift&&p.status!=='BLOCKED'&&p.status!=='REVIEW')fail('Target HEAD đã đổi; report trạng thái BLOCKED/REVIEW, không đánh dấu DONE.');
    const reportId=crypto.randomUUID();
    const rel=ROOT+'/reports/synced/'+p.task+'/'+reportId+'.md';
    const text=['# Sync Report V3.1','Task: '+p.task,'Owner: '+p.owner,'Target: '+p.target,'Status: '+p.status,'Baseline: '+l.base,'Observed target HEAD: '+actual,'Docs parent: '+head,'Candidate (reported, not verified): '+(p.candidate||'N/A'),'Created (UTC): '+now(),'Lock release: '+(p.release?'requested, atomic with report':'no'),'Target drift: '+(drift?'YES — PM review required':'NO'),'','## Agent report',report.text,''].join('\n\n');
    denySecrets(text);
    safeWrite(tmp,rel,text);
    l.reportCount+=1;
    state.last={task:p.task,owner:p.owner,target:p.target,status:p.status,report:rel,reportId,at:now(),observedTarget:actual,released:!!p.release};
    if(p.release)state.lock=null;
    const files=updateState(tmp,state,now()+' REPORT '+p.task+' '+p.owner+' '+p.target+' '+p.status+' '+(p.release?'RELEASE':'HELD')+' '+rel,[rel]);
    const newHead=commitPush(tmp,remote,files,'Framework report: '+p.task+' '+p.target+' '+p.status);
    console.log(JSON.stringify({head:newHead,lock:state.lock,last:state.last,targets},null,2));
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
try{main();}catch(e){console.error('BLOCKED: '+(e?.message||'unexpected error'));process.exitCode=1;}
