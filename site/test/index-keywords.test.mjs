import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildIndex } from '../../scripts/build-index.mjs';
test('indexes unique component keywords before plugin keywords, using name parts only without frontmatter keywords', () => {
  const root = mkdtempSync(join(tmpdir(), 'catalog-keywords-'));
  try {
    cpSync(new URL('../test-fixtures/catalog', import.meta.url), root, { recursive: true });
    const plugin = join(root, 'plugins/architecture-review');
    const manifestPath = join(plugin, '.claude-plugin/plugin.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    manifest.keywords = ['engineering', 'engineering', 'testing'];
    writeFileSync(manifestPath, JSON.stringify(manifest));
    writeFileSync(join(plugin, 'skills/architecture/SKILL.md'), '---\nname: react-testing\ndescription: Test React\nkeywords: [zod, testing, zod]\n---\nDocs');
    const entries = buildIndex(root).index.entries;
    assert.deepEqual(entries.find((e) => e.kind === 'skill').keywords, ['zod', 'testing', 'engineering']);
    assert.deepEqual(entries.find((e) => e.kind === 'agent').keywords, ['architecture', 'reviewer', 'engineering', 'testing']);
    assert.deepEqual(entries.find((e) => e.kind === 'plugin').keywords, ['engineering', 'testing']);
    writeFileSync(join(plugin, 'skills/architecture/SKILL.md'), '---\nname: react-testing-zod\ndescription: Test React\n---\nDocs');
    assert.deepEqual(buildIndex(root).index.entries.find((e) => e.kind === 'skill').keywords, ['react', 'testing', 'zod', 'engineering']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

