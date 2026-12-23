import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIndex } from './build-index.mjs';
const fixture = fileURLToPath(new URL('../site/test-fixtures/catalog', import.meta.url));
function run(fn) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-index-')); try { fs.cpSync(fixture, dir, { recursive: true }); fn(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); } }
test('indexes the authoritative files and parses dated releases', () => run(dir => {
  fs.writeFileSync(path.join(dir, 'plugins/architecture-review/skills/architecture/reference.md'), 'Supporting file');
  const { index, stats, releases } = buildIndex(dir);
  assert.deepEqual(stats, { plugin: 1, skill: 1, agent: 1, hook: 0, total: 3 });
  assert.equal(releases[0].date, '2026-12-22');
  assert.equal(index.entries.find(e => e.kind === 'plugin').components.length, 2);
  for (const e of index.entries) { assert.equal(e.installCommand, '/plugin install architecture-review@dev-digest-ai-marketplace --scope project'); assert.ok(fs.existsSync(path.join(dir, 'site/public/bodies', `${e.id}.json`))); }
}));
test('empty main catalog produces empty generated data', () => run(dir => { fs.writeFileSync(path.join(dir, '.claude-plugin/marketplace.json'), '{"plugins":[]}'); assert.equal(buildIndex(dir).stats.total, 0); }));
test('malformed manifests and frontmatter name their source file', () => {
  for (const [file, contents] of [['.claude-plugin/plugin.json','{'], ['agents/architecture-reviewer.md','---\nname: [bad\n---\nbody'], ['skills/architecture/SKILL.md','---\nname: architecture\nname: duplicate\ndescription: bad\n---\nbody']]) run(dir => { const target = path.join(dir, 'plugins/architecture-review', file); fs.writeFileSync(target, contents); assert.throws(() => buildIndex(dir), e => e.message.includes(target)); });
});
test('missing dates sort last, then by name', () => run(dir => {
  fs.appendFileSync(path.join(dir, 'plugins/architecture-review/CHANGELOG.md'), '\n## 0.9.0\nUndated\n');
  assert.deepEqual(buildIndex(dir).releases.map(r => r.date), ['2026-12-22', null]);
}));
