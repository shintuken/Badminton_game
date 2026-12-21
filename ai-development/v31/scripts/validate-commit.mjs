#!/usr/bin/env node
/**
 * V3.1 commit gate. Reads the index or a committed Git range; never edits Git.
 * Gate checks documentation linkage/evidence presence, not authorization or truth.
 */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const targets = new Set(['STG-PC', 'STG-MOBILE', 'PROD-PC', 'PROD-MOBILE', 'DOCS_ONLY']);
const taskPattern = /^[A-Z][A-Z0-9-]{1,79}$/;
const options = new Map();
const allowed = new Set(['--repo', '--base', '--head', '--task', '--target']);
function fail(message) { console.error('FAIL: ' + message); process.exit(1); }

for (let i = 2; i < process.argv.length; i += 2) {
  const key = process.argv[i], value = process.argv[i + 1];
  if (!allowed.has(key) || options.has(key) || !value || value.startsWith('--'))
    fail('Tham số không hợp lệ. Dùng --repo PATH --task ID --target TARGET [--base SHA [--head SHA]]');
  options.set(key, value);
}
const repo = resolve(options.get('--repo') || '.');
const task = options.get('--task');
const target = options.get('--target');
const baseInput = options.get('--base'), headInput = options.get('--head');
if (headInput && !baseInput) fail('--head cần --base');

function git(args, { optional = false } = {}) {
  const result = spawnSync('git', ['-C', repo, ...args], {
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  });
  if (result.status !== 0) {
    if (optional) return null;
    fail('Git: ' + ((result.stderr || result.error?.message || '').trim()));
  }
  return result.stdout;
}
function commit(ref) {
  if (!ref || ref.startsWith('-')) fail('Ref không hợp lệ');
  const sha = git(['rev-parse', '--verify', ref + '^{commit}']).trim();
  if (!/^[0-9a-f]{40,64}$/.test(sha)) fail('SHA không hợp lệ');
  return sha;
}
git(['rev-parse', '--is-inside-work-tree']);
const base = baseInput && commit(baseInput);
const head = baseInput && commit(headInput || 'HEAD');
if (!base && git(['ls-files', '-u', '-z'])) fail('Index đang có conflict');
const diffArgs = base
  ? ['diff', '--name-status', '-z', '--find-renames', base, head, '--']
  : ['diff', '--cached', '--name-status', '-z', '--find-renames', '--'];
const tokens = git(diffArgs).split('\0');
if (tokens.at(-1) === '') tokens.pop();
const changes = [];
for (let i = 0; i < tokens.length;) {
  const status = tokens[i++], oldPath = tokens[i++];
  if (!status || !oldPath) fail('Git diff malformed');
  const path = /^[RC]/.test(status) ? tokens[i++] : oldPath;
  if (!path) fail('Git diff malformed (rename/copy)');
  changes.push({ status, oldPath, path });
}
const markdown = (p) => /\.md$/i.test(p);
const gameSource = (p) => !markdown(p) && !/^ai-development\/(?:v31)\//.test(p)
  && p !== '.codex/config.toml' && !/^\.codex\/agents\//.test(p) && !/^\.agents\/(?:agents|rules)\//.test(p);
const changedSource = changes.filter(c => !markdown(c.path) || !markdown(c.oldPath));
const changedGame = changes.filter(c => gameSource(c.path) || gameSource(c.oldPath));
if (!changes.length) {
  console.log('PASS: không có thay đổi trong phạm vi kiểm tra.');
  process.exit(0);
}
if (!changedSource.length) {
  console.log('PASS: chỉ Markdown; không cần handoff code.');
  process.exit(0);
}
if (!taskPattern.test(task || '')) fail('Thay đổi non-Markdown cần --task ID đúng định dạng.');
if (!targets.has(target)) fail('Cần --target STG-PC / STG-MOBILE / PROD-PC / PROD-MOBILE / DOCS_ONLY.');
if (target === 'DOCS_ONLY' && changedGame.length)
  fail('DOCS_ONLY không được thay đổi source/config ngoài vùng Framework.');
if (!base) {
  const branch = git(['symbolic-ref', '--quiet', '--short', 'HEAD'], { optional: true })?.trim();
  const allowedOnBranch = { 'docs/ai-framework-v3': new Set(), main: new Set(['PROD-PC', 'PROD-MOBILE']), develop: new Set(['STG-PC']), 'feature/mobile': new Set(['STG-MOBILE']) };
  if (changedGame.length && allowedOnBranch[branch] && !allowedOnBranch[branch].has(target))
    fail('Target không khớp nhánh triển khai hiện tại: ' + branch);
}

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (label, val) => new RegExp('^[ \\t]*(?:-[ \\t]*)?(?:\\*\\*)?' + label + '(?:\\*\\*)?[ \\t]*:[ \\t]*' + val + '[ \\t]*\\r?$', 'im');
const evidence = /^[ \t]*(?:-[ \t]*)?(?:\*\*)?Test(?:\*\*)?[ \t]*:[ \t]*(?:PASS|FAIL|NOT RUN|N\/A)(?:[ \t]+|[ \t]*[—–:-][ \t]*)\S[^\r\n]*$/im;
const handoff = /^[ \t]*(?:-[ \t]*)?(?:\*\*)?Handoff(?:\*\*)?[ \t]*:[ \t]*\S[^\r\n]*$/im;
const priorCommit = base || git(['rev-parse', '--verify', 'HEAD^{commit}'], { optional: true })?.trim();
const good = [];
for (const change of changes) {
  if (!markdown(change.path) || change.status.startsWith('D')) continue;
  // A rename without content change is not an updated handoff. Read staged blobs,
  // not the working tree, so an unstaged note cannot sneak through a commit.
  const now = git(['show', base ? head + ':' + change.path : ':' + change.path], { optional: true });
  if (now === null) continue;
  const before = priorCommit && git(['show', priorCommit + ':' + change.oldPath], { optional: true });
  if (before !== null && now === before) continue;
  if (field('Task', escape(task)).test(now) && field('Target', escape(target)).test(now)
      && evidence.test(now) && handoff.test(now)) good.push(change.path);
}
if (!good.length) {
  fail('Thiếu Markdown handoff đã stage hoặc commit, khớp Task: ' + task
    + ', Target: ' + target + ', Test: PASS/FAIL/NOT RUN/N/A kèm bằng chứng, Handoff: bước tiếp theo.'
    + ' File nguồn/config thay đổi: ' + changedSource.map(c => c.path).join(', '));
}
console.log('PASS: ' + changedSource.length + ' file non-Markdown; handoff phù hợp: ' + good.join(', '));
