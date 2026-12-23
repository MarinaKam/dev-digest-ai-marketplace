import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const templatePath = new URL('../docs/stable-marketplace.template.json', import.meta.url);
const script = fileURLToPath(new URL('./build-stable-catalog.mjs', import.meta.url));
test('stable catalog resolves lightweight and annotated tags; missing tags emit no catalog', t => {
  const root = mkdtempSync(join(tmpdir(), 'stable-catalog-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  Object.assign(env, { GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' });
  const git = (...args) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '--template=', '--object-format=sha1');
  const template = readFileSync(templatePath, 'utf8');
  const catalog = JSON.parse(template);
  assert.equal(catalog.name, 'dev-digest-ai-marketplace-stable');
  assert.deepEqual(catalog.plugins.map(p => p.name), ['engineering-paved-path', 'research-tools', 'architecture-review', 'sdd-engineering']);
  const commits = [];
  for (const [i, { name, source }] of catalog.plugins.entries()) {
    assert.deepEqual(source, { source: 'git-subdir', url: 'https://github.com/MarinaKam/dev-digest-ai-marketplace.git', path: `plugins/${name}`, ref: `${name}--v1.0.0`, sha: 'FULL_COMMIT_SHA' });
    git('-c', 'user.name=Catalog Test', '-c', 'user.email=catalog@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--allow-empty', '-m', name);
    commits.push(git('rev-parse', 'HEAD'));
    if (i % 2) git('-c', 'user.name=Catalog Test', '-c', 'user.email=catalog@example.invalid', 'tag', '-a', source.ref, '-m', name);
    else git('tag', source.ref);
  }
  const run = () => spawnSync(process.execPath, [script], { cwd: root, env, encoding: 'utf8' });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const built = JSON.parse(result.stdout);
  assert.deepEqual(built, { ...catalog, plugins: catalog.plugins.map((p, i) => ({ ...p, source: { ...p.source, sha: commits[i] } })) });
  assert.equal(run().stdout, result.stdout);
  const ref = catalog.plugins[3].source.ref;
  git('tag', '-d', ref);
  git('branch', ref); // A similarly named branch must not substitute for a release tag.
  const missing = run();
  assert.notEqual(missing.status, 0);
  assert.equal(missing.stdout, '');
  assert.equal(readFileSync(templatePath, 'utf8'), template);
});
