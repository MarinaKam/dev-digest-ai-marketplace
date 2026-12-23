import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, mkdirSync, readFileSync, writeFileSync, readdirSync, symlinkSync, linkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertPublicEvidence, telemetry, costEvidence, exportEvidence } from './export-evidence.mjs';

const names = ['sdd-engineering', 'engineering-paved-path', 'research-tools', 'architecture-review'];
const privateText = 'private transcript sentinel';
const init = { type: 'system', subtype: 'init', session_id: 'session-1', written_at: '2026-12-23T01:00:00Z', claude_code_version: '2.1.347',
  plugins: names.map(name => ({ name, source: `${name}@marketplace`, version: '1.0.0', path: `/home/example/.claude/plugins/cache/marketplace/${name}/1.0.0` })),
  agents: ['sdd-engineering:spec-creator', 'builtin'], skills: ['sdd-engineering:run-plan'], cwd: '/home/example/private', prompt: privateText };
const result = { type: 'result', session_id: 'session-1', total_cost_usd: 1, duration_ms: 100, is_error: false, result: privateText };
const capture = (...events) => events.map(e => JSON.stringify(e)).join('\n');
const report = { commit: 'a'.repeat(40), scenarioFingerprint: 'b'.repeat(64), runs: [{
  case: 'example', run: 1, pass: true, expectedFailure: false, cost: 0.5, workspace: '/home/example/private',
  graders: [{ name: 'check.md', pass: true, critical: true, actual: privateText }],
  usage: { input_tokens: 1, output_tokens: 2 }, modelUsage: { 'claude-sonnet-5-5': { inputTokens: 1, costUSD: 0.5, private: privateText } },
  apiCalls: 1, toolCalls: [{ input: privateText }], durationMs: 100,
}] };

test('private-data mutations cannot hide in JSON values, keys or escaped encodings', () => {
  for (const value of ['/home/example/x', '/Users/example/x', 'C:\\Users\\example\\x', 'test@example.org', 'sk-' + 'x'.repeat(30), 'github_pat_' + 'x'.repeat(30), 'Bearer ' + 'x'.repeat(30)]) {
    for (const representation of [value, JSON.stringify({ value }), JSON.stringify({ [value]: true }), JSON.stringify(value).replaceAll('/', '\\u002f')]) {
      assert.throws(() => assertPublicEvidence(representation), /private data/);
    }
  }
  assertPublicEvidence(JSON.stringify({ source: 'sdd-engineering@marketplace', path: '~/.claude/plugins/cache/x', commit: 'a'.repeat(40) }));
});

test('allowlist drops transcripts; repeated results retain cumulative costs without double counting', () => {
  const data = telemetry(capture(init, { subtype: 'task_started', subagent_type: 'sdd-engineering:spec-creator', prompt: privateText }, result, { ...result, total_cost_usd: 1.5 }));
  assert.equal(data.cost, 1.5);
  assert.equal(data.results.length, 2);
  assert.deepEqual(data.agents_started, ['sdd-engineering:spec-creator']);
  assert.equal(data.plugins[0].path.startsWith('~/'), true);
  for (const extract of [data, costEvidence(report)]) {
    const text = JSON.stringify(extract);
    assertPublicEvidence(text);
    assert.ok(!text.includes(privateText));
    assert.ok(!text.includes('workspace'));
  }
  for (const mutation of [{ ...init, plugins: init.plugins.slice(1) }, { ...init, plugins: [...init.plugins, init.plugins[0]] }, { ...init, session_id: 'other' }]) {
    assert.throws(() => telemetry(capture(mutation, result)), /provenance|sessions/);
  }
  assert.throws(() => telemetry(capture(init, { ...init, plugins: init.plugins.map(p => ({ ...p, version: '2.0.0' })) }, result)), /changed/);
  assert.throws(() => telemetry(capture(init)), /init and result/);
  assert.throws(() => costEvidence({ ...report, commit: 'short' }), /full evidence commit/);
  for (const mutate of [
    r => { r.runs[0].usage.input_tokens = { transcript: privateText }; },
    r => { r.runs[0].modelUsage['claude-sonnet-5-5'].costUSD = privateText; },
    r => { r.runs[0].graders[0].name = '/private/tmp/workspace/check.md'; },
  ]) { const changed = structuredClone(report); mutate(changed); assert.throws(() => costEvidence(changed), /evidence metric|evidence identifier/); }
});

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'evidence-test-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dirs = { telemetryDir: join(root, 'captures'), reportsDir: join(root, 'reports'), consumerDir: join(root, 'consumer'), outputDir: join(root, 'output') };
  for (const dir of Object.values(dirs)) mkdirSync(dir);
  for (const name of ['vlm-1-spec-plan', 'vlm-2-run-plan', 'vlm-3-review-110', 'vlm-4-rollback-smoke']) writeFileSync(join(dirs.telemetryDir, name + '.jsonl'), capture(init, result));
  for (const name of ['cost-baseline-wall', 'cost-optimized', 'behaviour-1.0.0', 'refusal-1.0.0', 'behaviour-1.0.0b', 'behaviour-1.1.0', 'spec-open-1.1.0']) writeFileSync(join(dirs.reportsDir, name + '.json'), JSON.stringify(report));
  for (const kind of ['specs', 'plans']) { mkdirSync(join(dirs.consumerDir, 'docs', kind), { recursive: true }); writeFileSync(join(dirs.consumerDir, 'docs', kind, 'smoke-list-tasks.md'), '# Smoke\n'); }
  return { root, ...dirs };
}

test('export through final public files is deterministic and preserves source data', t => {
  const box = fixture(t);
  const files = exportEvidence(box);
  const first = files.map(name => readFileSync(join(box.outputDir, name), 'utf8'));
  assert.equal(files.length, 10);
  exportEvidence(box);
  assert.deepEqual(files.map(name => readFileSync(join(box.outputDir, name), 'utf8')), first);
  first.forEach(assertPublicEvidence);
  assert.ok(first.every(text => !text.includes(privateText)));
  assert.ok(readFileSync(join(box.telemetryDir, 'vlm-1-spec-plan.jsonl'), 'utf8').includes(privateText));
});

test('unsafe copied evidence fails before any public file is written', t => {
  const box = fixture(t);
  writeFileSync(join(box.consumerDir, 'docs/specs/smoke-list-tasks.md'), 'test@example.org');
  assert.throws(() => exportEvidence(box), /private data/);
  assert.deepEqual(readdirSync(box.outputDir), []);
});

for (const kind of ['symlink', 'hardlink', 'directory-symlink']) test(`export refuses ${kind} collisions and preserves sentinel`, t => {
  const box = fixture(t);
  const sentinel = join(box.root, 'sentinel'); writeFileSync(sentinel, 'unchanged');
  if (kind === 'directory-symlink') symlinkSync(box.consumerDir, join(box.outputDir, 'stable-smoke'));
  else (kind === 'symlink' ? symlinkSync : linkSync)(sentinel, join(box.outputDir, 'cost-baseline.json'));
  assert.throws(() => exportEvidence(box), /unsafe evidence destination/);
  assert.equal(readFileSync(sentinel, 'utf8'), 'unchanged');
  assert.equal(readdirSync(box.outputDir).length, 1);
});
