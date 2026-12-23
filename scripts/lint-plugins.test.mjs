import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { lint } from './lint-plugins.mjs';
const bad = JSON.parse(readFileSync(new URL('./fixtures/lint-negative.json', import.meta.url), 'utf8'));
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'lint-plugins-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (p, v) => { mkdirSync(join(root, p, '..'), { recursive: true }); writeFileSync(join(root, p), typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v)); };
  const manifest = { name: 'demo-plugin', version: '1.0.0', description: 'Demo', author: { name: 'AI Engineering' }, license: 'MIT', keywords: ['demo'] };
  put('.claude-plugin/marketplace.json', { plugins: [{ name: 'demo-plugin', source: './plugins/demo-plugin' }] });
  put('plugins/demo-plugin/.claude-plugin/plugin.json', manifest);
  put('plugins/demo-plugin/README.md', '# Demo'); put('plugins/demo-plugin/COMPATIBILITY.md', 'Node 22');
  put('plugins/demo-plugin/CHANGELOG.md', '## 1.0.0 - 2026-12-22');
  return { root, put, manifest };
}
test('minimal portable plugin and new plugin pass', t => {
  const f = fixture(t); assert.deepEqual(lint(f.root), []);
  assert.deepEqual(lint(f.root, { changed: new Set(['plugins/demo-plugin/README.md']), baseRead: () => null }), []);
});
for (const [name, mutate, expected] of [
  ['name mismatch', f => f.put('plugins/demo-plugin/.claude-plugin/plugin.json', { ...f.manifest, name: 'different' }), /name mismatch/],
  ['missing required file', f => rmSync(join(f.root, 'plugins/demo-plugin/README.md')), /missing required file/],
  ['dependency', f => f.put('plugins/demo-plugin/.claude-plugin/plugin.json', { ...f.manifest, dependencies: ['missing'] }), /unresolved dependency/],
  ['namespace', f => f.put('plugins/demo-plugin/README.md', bad.namespace), /unresolved namespaced/],
  ['product string', f => f.put('plugins/demo-plugin/README.md', bad.product), /project-specific/],
  ['home path', f => f.put('plugins/demo-plugin/README.md', bad.home), /absolute home/],
  ['secret', f => f.put('plugins/demo-plugin/README.md', 'sk-' + 'X'.repeat(30)), /secret-looking/],
  ['link escape', f => f.put('plugins/demo-plugin/README.md', bad.escape), /link out/],
  ['Cyrillic', f => f.put('plugins/demo-plugin/README.md', bad.language), /Cyrillic/],
  ['changelog', f => f.put('plugins/demo-plugin/CHANGELOG.md', 'No entry'), /no dated changelog/],
]) test(`R17 rejects ${name}`, t => { const f = fixture(t); mutate(f); assert.match(lint(f.root).join('\n'), expected); });
test('changed version must advance; unchanged code reuses evidence', t => {
  const f = fixture(t); const options = { changed: new Set(['plugins/demo-plugin/README.md']), baseRead: () => JSON.stringify(f.manifest) };
  assert.match(lint(f.root, options).join('\n'), /version bump/);
  assert.deepEqual(lint(f.root, { ...options, changed: new Set() }), []);
  f.put('plugins/demo-plugin/.claude-plugin/plugin.json', { ...f.manifest, version: '1.1.1' });
  f.put('plugins/demo-plugin/CHANGELOG.md', '## 1.1.1 - 2026-12-22');
  assert.deepEqual(lint(f.root, options), []);
});
test('shared guard copies cannot drift', t => {
  const f = fixture(t);
  const catalog = { plugins: [{ name: 'demo-plugin', source: './plugins/demo-plugin' }, { name: 'other-plugin', source: './plugins/other-plugin' }] };
  f.put('.claude-plugin/marketplace.json', catalog);
  for (const name of ['README.md', 'COMPATIBILITY.md', 'CHANGELOG.md']) f.put(`plugins/other-plugin/${name}`, readFileSync(join(f.root, 'plugins/demo-plugin', name)));
  f.put('plugins/other-plugin/.claude-plugin/plugin.json', { ...f.manifest, name: 'other-plugin' });
  f.put('plugins/demo-plugin/hooks/agent-guard.mjs', 'one'); f.put('plugins/other-plugin/hooks/agent-guard.mjs', 'two');
  assert.match(lint(f.root).join('\n'), /guard copies differ/);
});

test('component YAML uses standard lists, quotes and comments with schema validation', t => {
  const f = fixture(t);
  const path = 'plugins/demo-plugin/agents/example.md';
  f.put(path, '---\nname: "example" # name\ndescription: \'A # description\'\ntools:\n  - Read\n  - Grep\n---\nInstructions');
  assert.deepEqual(lint(f.root), []);
  for (const fields of ['name: example\nname: example', 'name: [example]', 'name: example\ntools: {Read: true}', 'name: example\nunknown: yes']) {
    f.put(path, `---\n${fields}\ndescription: Example\n---\nInstructions`);
    assert.match(lint(f.root).join('\n'), /frontmatter/);
  }
});

test('SemVer range expressions and boundaries resolve through the library', t => {
  const f = fixture(t);
  for (const [range, succeeds] of [['>=1.0.0 <2', true], ['^0.1.0 || ~1.0.0', true], ['1.x', true], ['>1.0.0', false], ['not-a-range', false], [3, false], [null, false]]) {
    // Missing references would fail independently; use a distinct dependency to avoid a self-cycle.
    f.put('.claude-plugin/marketplace.json', { plugins: [{ name: 'demo-plugin', source: './plugins/demo-plugin' }, { name: 'consumer-plugin', source: './plugins/consumer-plugin' }] });
    for (const file of ['README.md', 'CHANGELOG.md', 'COMPATIBILITY.md']) f.put(`plugins/consumer-plugin/${file}`, readFileSync(join(f.root, 'plugins/demo-plugin', file)));
    f.put('plugins/consumer-plugin/.claude-plugin/plugin.json', { ...f.manifest, name: 'consumer-plugin', dependencies: [{ name: 'demo-plugin', version: range }] });
    const errors = lint(f.root);
    if (succeeds) assert.deepEqual(errors, []);
    else assert.match(errors.join('\n'), /unresolved dependency/);
  }
});

test('public evidence is scanned as well as plugins', t => {
  const f = fixture(t);
  for (const value of ['/home/example/private', 'test@example.org', 'sk-' + 'a'.repeat(30)]) {
    f.put('docs/evidence/example.json', { value });
    assert.match(lint(f.root).join('\n'), /docs\/evidence\/example.json: private data/);
  }
});
