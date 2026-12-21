// Bootstrap chỉ ghi file cấu hình local; không commit, không push, không deploy.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const map = {'PROD-PC':'main','PROD-MOBILE':'main','STG-PC':'develop','STG-MOBILE':'feature/mobile'};
const branch = 'docs/ai-framework-v3';
try {
  const opt = {}; const args = process.argv.slice(2);
  while (args.length) {const k=args.shift(); if(k==='--apply'){if(opt.apply)throw Error('Trùng tham số'); opt.apply=true;} else if(['--repo','--target'].includes(k)&&args.length&&!Object.hasOwn(opt,k))opt[k]=args.shift(); else throw Error('Dùng --repo PATH --target TARGET [--apply]');}
  if(!opt['--repo']||!Object.hasOwn(map,opt['--target']))throw Error('Cần repo và target xác định rõ');
  const repo=fs.realpathSync(opt['--repo']);
  const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8',maxBuffer:8*1024*1024}).trim();
  if(fs.realpathSync(git('rev-parse','--show-toplevel'))!==repo)throw Error('Chỉ chấp nhận gốc checkout');
  if(git('branch','--show-current')!==map[opt['--target']])throw Error('Sai nhánh target; hỏi Thanh');
  if(git('status','--porcelain').length)throw Error('Checkout không sạch; tạo worktree riêng');
  git('fetch','--no-tags','origin',`refs/heads/${branch}`);
  const sha=git('rev-parse','FETCH_HEAD');
  const all=git('ls-tree','-r','--name-only',sha).split('\n');
  const files=all.filter(p=>p==='AGENTS.md'||/^\.codex\/agents\/[a-zA-Z0-9_-]+\.toml$/.test(p)||/^\.agents\/agents\/[a-zA-Z0-9_-]+\.md$/.test(p)||/^\.agents\/rules\/[a-zA-Z0-9_-]+\.md$/.test(p)||/^ai-development\/v31\/scripts\/(sync|validate-commit|install-bootstrap)\.mjs$/.test(p));
  if(!files.includes('AGENTS.md')||files.filter(p=>p.startsWith('.codex/agents/')).length!==6||files.filter(p=>p.startsWith('.agents/agents/')).length!==6)throw Error('Framework chưa đủ cấu hình');
  const pending=[];
  for(const p of files){
    const dest=path.join(repo,p); let cur=repo;
    for(const part of p.split('/')){cur=path.join(cur,part);try{const st=fs.lstatSync(cur); if(st.isSymbolicLink()|| (cur!==dest&&!st.isDirectory()) || (cur===dest&&!st.isFile()))throw Error('Đường dẫn không an toàn: '+p);}catch(e){if(e.code!=='ENOENT')throw e;}}
    const content=execFileSync('git',['-C',repo,'show',`${sha}:${p}`]);
    if(fs.existsSync(dest)){if(!fs.readFileSync(dest).equals(content))throw Error('File đã khác, cần merge thủ công: '+p);} else pending.push({dest,content,p});
  }
  if(opt.apply)for(const {dest,content} of pending){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content,{flag:'wx'});}
  console.log(JSON.stringify({target:opt['--target'],gameHead:git('rev-parse','HEAD'),frameworkHead:sha,apply:!!opt.apply,files:pending.map(x=>x.p),note:'Không commit/push/deploy. Không stage tự động.'},null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
