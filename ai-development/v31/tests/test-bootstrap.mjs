import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const script=path.join(root,'ai-development/v31/scripts/install-bootstrap.mjs');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sl-bootstrap-'));
const git=(d,...a)=>execFileSync('git',['-C',d,...a],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const run=(d,target,apply=false)=>spawnSync(process.execPath,[script,'--repo',d,'--target',target,...(apply?['--apply']:[])],{encoding:'utf8'});
try{
  const remote=path.join(tmp,'remote.git');fs.mkdirSync(remote);git(remote,'init','--bare');
  const d=path.join(tmp,'seed');fs.mkdirSync(d);git(d,'init','-b','main');git(d,'config','user.name','Fixture');git(d,'config','user.email','fixture@example.invalid');
  fs.writeFileSync(path.join(d,'game.mjs'),'sentinel code\n');git(d,'add','.');git(d,'commit','-m','game');const sha=git(d,'rev-parse','HEAD');
  git(d,'branch','develop');git(d,'branch','feature/mobile');git(d,'checkout','--orphan','docs/ai-framework-v3');git(d,'rm','-rf','.');
  for(const f of ['AGENTS.md','.agents','.codex','ai-development/v31/scripts'])fs.cpSync(path.join(root,f),path.join(d,f),{recursive:true});
  git(d,'add','.');git(d,'commit','-m','framework');git(d,'remote','add','origin',remote);git(d,'push','--all','origin');
  for(const [i,target,branch] of [[1,'PROD-PC','main'],[2,'PROD-MOBILE','main'],[3,'STG-PC','develop'],[4,'STG-MOBILE','feature/mobile']]){
    const checkout=path.join(tmp,'clone'+i);git(tmp,'clone','-b',branch,remote,checkout);
    const dry=run(checkout,target);assert.equal(dry.status,0,dry.stderr);assert.equal(git(checkout,'status','--porcelain'),'');
    const applied=run(checkout,target,true);assert.equal(applied.status,0,applied.stderr);
    assert.equal(git(checkout,'rev-parse','HEAD'),sha);assert.equal(fs.readFileSync(path.join(checkout,'game.mjs'),'utf8'),'sentinel code\n');assert(fs.existsSync(path.join(checkout,'AGENTS.md')));
    assert.equal(git(checkout,'diff','HEAD','--','game.mjs'),'');assert.equal(git(remote,'rev-parse','refs/heads/'+branch),sha);
    assert.notEqual(run(checkout,'not-a-target').status,0);
    console.log('PASS dry run, local install, source/ref unchanged, invalid target denied: '+target);
  }
  const other=path.join(tmp,'conflict');git(tmp,'clone','-b','develop',remote,other);fs.writeFileSync(path.join(other,'AGENTS.md'),'own instructions');git(other,'add','AGENTS.md');git(other,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-m','existing instructions');
  assert.notEqual(run(other,'STG-PC',true).status,0);assert.equal(fs.readFileSync(path.join(other,'AGENTS.md'),'utf8'),'own instructions');assert.notEqual(run(other,'STG-MOBILE',true).status,0);
  console.log('PASS existing different instructions preserved; wrong branch denied');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
