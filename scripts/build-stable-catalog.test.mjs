import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildStableCatalog, checkStableCatalog, run, stablePath } from './build-stable-catalog.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const script = fileURLToPath(new URL('./build-stable-catalog.mjs', import.meta.url));
const sha = '75a8f24ebedc26dd946bc29cd5350f41cb992c43';
const names = ['engineering-paved-path', 'research-tools', 'architecture-review', 'sdd-engineering'];
const tagCommit = (_root, ref) => {
  assert.ok(names.some(name => ref === `${name}--v1.0.0`));
  return sha;
};
function box(t) {
  const dir = mkdtempSync(join(tmpdir(), 'stable-catalog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  run(['--write'], dir, tagCommit);
  return dir;
}

test('reviewed catalog resolves real release tags to full commits and passes CLI check', () => {
  const catalog = buildStableCatalog(root);
  assert.equal(catalog.name, 'dev-digest-ai-marketplace-stable');
  assert.deepEqual(catalog.plugins.map(p => p.name), names);
  for (const { name, source } of catalog.plugins) {
    assert.deepEqual(source, { source: 'git-subdir', url: 'https://github.com/MarinaKam/dev-digest-ai-marketplace.git', path: `plugins/${name}`, ref: `${name}--v1.0.0`, sha });
  }
  const result = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'Stable catalog: OK\n');
});

test('write, read-back, repeat and check preserve deterministic output without check writes', t => {
  const dir = box(t), path = join(dir, stablePath);
  const before = readFileSync(path, 'utf8');
  assert.equal(run([], dir, tagCommit), before);
  assert.equal(run(['--check'], dir, tagCommit), 'Stable catalog: OK\n');
  run(['--write'], dir, tagCommit);
  assert.equal(readFileSync(path, 'utf8'), before);
  assert.throws(() => run(['--write', '--check'], dir, tagCommit), /usage/);
  assert.throws(() => run(['--unknown'], dir, tagCommit), /usage/);
});

test('every source field, identity, omissions, duplicates and coordinated substitutions fail', t => {
  const dir = box(t), path = join(dir, stablePath);
  const original = JSON.parse(readFileSync(path, 'utf8'));
  const mutations = [
    c => { c.name = 'other'; }, c => { c.plugins = []; },
    c => { c.plugins.pop(); }, c => { c.plugins.push(c.plugins[0]); },
    c => { c.plugins[0].source = './plugins/engineering-paved-path'; },
    c => { c.plugins[0] = structuredClone(c.plugins[1]); },
    c => { c.plugins[0].source.ref = 'HEAD'; c.plugins[0].source.sha = sha; },
    c => { c.plugins[0].dependencies = []; },
  ];
  for (let i = 0; i < names.length; i++) {
    for (const key of ['source', 'url', 'path', 'ref', 'sha']) {
      mutations.push(c => { c.plugins[i].source[key] = key === 'sha' ? 'a'.repeat(40) : 'other'; });
      mutations.push(c => { delete c.plugins[i].source[key]; });
    }
    mutations.push(c => { c.plugins[i].name = 'other'; });
  }
  for (const mutate of mutations) {
    const catalog = structuredClone(original); mutate(catalog);
    const text = JSON.stringify(catalog); writeFileSync(path, text);
    assert.throws(() => checkStableCatalog(dir, tagCommit), /differs/);
    assert.equal(readFileSync(path, 'utf8'), text);
  }
  writeFileSync(path, '{');
  assert.throws(() => checkStableCatalog(dir, tagCommit), SyntaxError);
});

test('missing or invalid tag and moved tag fail without overwriting the retained catalog', t => {
  const dir = box(t), path = join(dir, stablePath), before = readFileSync(path, 'utf8');
  for (const resolve of [() => { throw new Error('missing release tag'); }, () => 'short-sha']) {
    assert.throws(() => run(['--write'], dir, resolve), /missing|Invalid/);
    assert.throws(() => run(['--check'], dir, resolve), /missing|Invalid/);
    assert.equal(readFileSync(path, 'utf8'), before);
  }
  assert.throws(() => checkStableCatalog(dir, () => 'b'.repeat(40)), /differs/);
});
