#!/usr/bin/env node
// All pushes target an isolated temporary local bare Git repository. Never GitHub.
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const cli = fileURLToPath(new URL('../scripts/sync.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'sl-sync-test-'));
const bare = join(dir, 'origin.git'), seed = join(dir, 'seed'), a = join(dir, 'chatgpt'), b = join(dir, 'codex');
const doc = 'docs/ai-framework-v3';
let count = 0;
function git(cwd,...args) {
  const r = spawnSync('git',args,{cwd,encoding:'utf8'});
  assert.equal(r.status,0,r.error?.message || r.stderr);
  return r.stdout.trim();
}
const ref = name => git(dir,'--git-dir',bare,'rev-parse','refs/heads/'+name);
function write(root,path,data) {
  const p=join(root,path);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,data);
}
function invoke(repo,command,args=[]) {
  return new Promise((resolve,reject)=>{
    const p=spawn(process.execPath,[cli,command,'--repo',repo,...args],{cwd:dir});
    let out='',err='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);
    p.on('error',reject);p.on('close',status=>resolve({status,out,err}));
  });
}
async function check(label, repo, cmd, args, expected) {
  const r=await invoke(repo,cmd,args);
  assert.equal(Boolean(r.status),Boolean(expected),label+'\n'+r.out+r.err);
  console.log('PASS:',label);count++;
  return r.status===0?JSON.parse(r.out):r.err;
}
const taskArgs=(expect,task,owner,target,base,permission='PATCH_LOCAL')=>
 ['--expect',expect,'--task',task,'--owner',owner,'--target',target,'--base',base,'--permission',permission,'--approval','SIMULATION-ONLY human approved test'];
const reportArgs=(expect,task,owner,target,status,file,release=false)=>
 ['--expect',expect,'--task',task,'--owner',owner,'--target',target,'--status',status,'--report',file,...(release?['--release']:[])];
try{
  git(dir,'init','--bare',bare);
  git(dir,'init','-b','main',seed);
  git(seed,'config','user.email','test@example.invalid');git(seed,'config','user.name','V31 test');
  write(seed,'src/game.js','original game bytes\n');git(seed,'add','.');git(seed,'commit','-m','game');
  git(seed,'branch','develop');git(seed,'branch','feature/mobile');
  git(seed,'switch','-c',doc);write(seed,'AGENTS.md','# V3.1 simulation');
  write(seed,'ai-development/v31/state/LOCK.json','{"schema":1,"lock":null,"last":null}\n');
  git(seed,'add','.');git(seed,'commit','-m','docs');git(seed,'remote','add','origin',bare);
  git(seed,'push','origin','main','develop','feature/mobile',doc);
  git(dir,'--git-dir',bare,'symbolic-ref','HEAD','refs/heads/main');
  git(dir,'clone',bare,a);git(dir,'clone',bare,b);
  const gameRefs=Object.fromEntries(['main','develop','feature/mobile'].map(x=>[x,ref(x)]));
  const first=await check('fetch baseline across four targets',a,'sync-framework',[],0);
  assert.equal(first.head,ref(doc));assert.equal(first.lock,null);
  assert.equal(first.targets['PROD-PC'].sha,gameRefs.main);
  assert.equal(first.targets['PROD-MOBILE'].sha,gameRefs.main);
  assert.equal(first.targets['STG-PC'].sha,gameRefs.develop);
  assert.equal(first.targets['STG-MOBILE'].sha,gameRefs['feature/mobile']);
  const base=gameRefs.develop;
  await check('unknown target refused',a,'sync-task',taskArgs(first.head,'BUG-001','agent01','MOBILE',base),1);
  await check('production/deploy permission refused',a,'sync-task',taskArgs(first.head,'BUG-001','agent01','PROD-PC',gameRefs.main,'DEPLOY_STAGING'),1);
  await check('direct staging push refused',a,'sync-task',taskArgs(first.head,'BUG-001','agent01','STG-PC',base,'PUSH_STAGING'),1);
  await check('incorrect target base refused',a,'sync-task',taskArgs(first.head,'BUG-001','agent01','STG-PC','1'.repeat(40)),1);
  assert.equal(ref(doc),first.head);
  const [ra,rb]=await Promise.all([
    invoke(a,'sync-task',taskArgs(first.head,'BUG-001','agent01','STG-PC',base)),
    invoke(b,'sync-task',taskArgs(first.head,'BUG-002','agent02','STG-PC',base))]);
  assert.equal([ra,rb].filter(r=>r.status===0).length,1,JSON.stringify({ra,rb}));
  console.log('PASS: concurrent acquisition; exactly one winner');count++;
  const winner=JSON.parse((ra.status===0?ra:rb).out), l=winner.lock;
  assert.equal(ref(doc),winner.head);
  const winnerRepo=ra.status===0?a:b, loserRepo=ra.status===0?b:a;
  const f=join(dir,'handoff.md');writeFileSync(f,'Test: PASS - local fixture\nHandoff: Agent 05 review evidence.\n');
  await check('stale expected docs SHA rejected',loserRepo,'sync-task',taskArgs(first.head,'BUG-003','agent03','STG-PC',base),1);
  await check('held lock prevents second task',loserRepo,'sync-task',taskArgs(winner.head,'BUG-003','agent03','STG-PC',base),1);
  await check('wrong task/owner cannot report',loserRepo,'sync-report',reportArgs(winner.head,l.task,'agentWrong',l.target,'REVIEW',f,true),1);
  await check('wrong target cannot report',winnerRepo,'sync-report',reportArgs(winner.head,l.task,l.owner,'STG-MOBILE','REVIEW',f,true),1);
  await check('IN_PROGRESS cannot release',winnerRepo,'sync-report',reportArgs(winner.head,l.task,l.owner,l.target,'IN_PROGRESS',f,true),1);
  writeFileSync(f,'Test: PASS\nHandoff: no evidence.\n');
  await check('empty test evidence refused',winnerRepo,'sync-report',reportArgs(winner.head,l.task,l.owner,l.target,'REVIEW',f,true),1);
  writeFileSync(f,'Test: FAIL - regression\nHandoff: fix before passing.\n');
  await check('test FAIL cannot claim DONE',winnerRepo,'sync-report',reportArgs(winner.head,l.task,l.owner,l.target,'DONE',f,true),1);
  writeFileSync(f,'Test: PASS - verified fixture\nHandoff: Agent 05 reads next.\n');
  const mid=await check('report retain lock',winnerRepo,'sync-report',reportArgs(winner.head,l.task,l.owner,l.target,'REVIEW',f),0);
  assert.equal(mid.lock.reportCount,1);assert.equal(ref(doc),mid.head);
  await check('report stale SHA rejected',winnerRepo,'sync-report',reportArgs(winner.head,l.task,l.owner,l.target,'REVIEW',f,true),1);
  const released=await check('report and release atomically',winnerRepo,'sync-report',reportArgs(mid.head,l.task,l.owner,l.target,'REVIEW',f,true),0);
  assert.equal(released.lock,null);assert.equal(released.last.released,true);
  const next=await check('other clone reads handoff state',loserRepo,'sync-framework',[],0);
  assert.equal(next.head,released.head);assert.equal(next.last.owner,l.owner);
  const md=git(dir,'--git-dir',bare,'show',doc+':'+next.last.report);
  assert.ok(md.includes('Agent 05 reads next.')&&md.includes('Task: '+l.task));
  const follow=await check('next agent can acquire after release',loserRepo,'sync-task',taskArgs(next.head,'DOC-005','agent05','STG-MOBILE',gameRefs['feature/mobile'],'READ_ONLY'),0);
  assert.equal(follow.lock.owner,'agent05');
  for(const [name,sha] of Object.entries(gameRefs)) assert.equal(ref(name),sha);
  assert.equal(git(a,'status','--porcelain'),'');assert.equal(git(b,'status','--porcelain'),'');
  console.log('PASS: all game refs and both working trees unchanged');count++;
  // A separate authorized fixture-only actor advances the staging ref; the tool
  // must report drift but never change the target itself.
  git(seed,'switch','feature/mobile');
  write(seed,'src/game.js','fixture target drift\n');git(seed,'add','src/game.js');
  git(seed,'commit','-m','fixture-only target change');
  git(seed,'push','origin','feature/mobile');
  const advanced=ref('feature/mobile');
  await check('target drift rejects DONE',loserRepo,'sync-report',reportArgs(follow.head,'DOC-005','agent05','STG-MOBILE','DONE',f,true),1);
  const drift=await check('target drift allowed BLOCKED handoff',loserRepo,'sync-report',reportArgs(follow.head,'DOC-005','agent05','STG-MOBILE','BLOCKED',f,true),0);
  assert.equal(drift.last.observedTarget,advanced);
  assert.equal(ref('feature/mobile'),advanced);
  assert.equal(ref('main'),gameRefs.main);assert.equal(ref('develop'),gameRefs.develop);
  const out=join(dir,'snapshot');
  const snapshot=await check('framework snapshot exported',a,'sync-framework',['--out',out],0);
  assert.equal(snapshot.snapshot,out);
  assert.equal(readFileSync(join(out,'AGENTS.md'),'utf8'),'# V3.1 simulation');
  await check('snapshot refuses overwrite',a,'sync-framework',['--out',out],1);
  console.log('TOTAL:',count,'passed (local bare remote only)');
}finally{rmSync(dir,{recursive:true,force:true});}
