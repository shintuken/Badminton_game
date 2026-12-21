#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const validator = fileURLToPath(new URL('../scripts/validate-commit.mjs', import.meta.url));
const repo = mkdtempSync(join(tmpdir(), 'sl-validate-'));
let count = 0;
function run(command, args) {
  const run = spawnSync(command, args, { cwd: repo, encoding: 'utf8' });
  if (run.error) throw run.error;
  return run;
}
function git(...args) {
  const r = run('git', args);
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}
function write(path, data) {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), data);
}
function check(label, expected, ...args) {
  const r = run(process.execPath, [validator, '--repo', repo, ...args]);
  assert.equal(r.status, expected, label + '\n' + r.stdout + r.stderr);
  console.log('PASS:', label); count++;
}
const handoff = 'Task: BUG-001\nTarget: STG-PC\nTest: PASS - local smoke\nHandoff: Agent 00 review.\n';
const task = ['--task', 'BUG-001', '--target', 'STG-PC'];
try {
  git('init', '-b', 'develop');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'user.name', 'V31 test');
  write('src/game.js', 'const start = 0;\n');
  write('old.md', handoff);
  git('add', '.'); git('commit', '-m', 'seed');
  check('empty index', 0);
  write('manual.md', 'Just documentation.\n');
  git('add', 'manual.md');
  check('Markdown-only commit', 0);
  git('restore', '--staged', 'manual.md');
  write('src/game.js', 'const start = 1;\n');
  git('add', 'src/game.js');
  check('source without task', 1);
  write('report file.md', handoff);
  check('unstaged report does not satisfy gate', 1, ...task);
  git('add', 'report file.md');
  check('staged source + matching staged Markdown', 0, ...task);
  check('wrong task rejected', 1, '--task', 'BUG-002', '--target', 'STG-PC');
  check('wrong branch target rejected', 1, '--task','BUG-001','--target','STG-MOBILE');
  check('DOCS_ONLY source rejected', 1, '--task','BUG-001','--target','DOCS_ONLY');
  write('report file.md', handoff.replace('PASS - local smoke','PASS'));
  git('add', 'report file.md');
  check('empty test evidence rejected', 1, ...task);
  write('report file.md', handoff.replace('Agent 00 review.', ''));
  git('add', 'report file.md');
  check('empty handoff rejected', 1, ...task);
  write('report file.md', handoff); git('add', 'report file.md');
  write('report file.md', 'Working tree now invalid.\n');
  check('reads index, not changed worktree', 0, ...task);
  const base = git('rev-parse','HEAD');
  git('commit', '-m','game handoff');
  const head = git('rev-parse','HEAD');
  check('committed range', 0, '--base',base,'--head',head,...task);
  git('restore', 'report file.md');
  git('mv', 'old.md', 'renamed.md'); write('src/game.js', 'const start = 2;\n');
  git('add', 'src/game.js');
  check('pure rename of previous report rejected', 1, ...task);
  git('reset', '--hard', 'HEAD');
  git('rm', 'report file.md'); write('src/game.js', 'const start = 3;\n'); git('add','src/game.js');
  check('deleted report rejected', 1, ...task);
  git('reset','--hard','HEAD');
  write('.codex/config.toml', 'name = "framework"\n');
  write('framework.md', handoff.replace('STG-PC','DOCS_ONLY'));
  git('add','.codex/config.toml','framework.md');
  check('framework config + docs-only report',0,'--task','BUG-001','--target','DOCS_ONLY');
  git('reset','--hard','HEAD');
  git('switch','-c','conflict-side');write('src/game.js','side\n');git('add','src/game.js');git('commit','-m','side');
  git('switch','develop');write('src/game.js','main-side\n');git('add','src/game.js');git('commit','-m','main side');
  assert.notEqual(run('git',['merge','conflict-side']).status,0);
  check('unmerged index rejected',1,...task);
  console.log('TOTAL:',count,'passed');
} finally { rmSync(repo, {recursive:true,force:true}); }
