#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, lstatSync, existsSync } from 'node:fs';
import { resolve, join, dirname, parse } from 'node:path';
import { fileURLToPath } from 'node:url';

const plugins = ['sdd-engineering', 'engineering-paved-path', 'research-tools', 'architecture-review'];
const telemetryFiles = [
  ['vlm-1-spec-plan.jsonl', 'telemetry-1-install-workflow-1.0.0.json'],
  ['vlm-2-run-plan.jsonl', 'telemetry-2-run-plan-1.0.0.json'],
  ['vlm-3-review-110.jsonl', 'telemetry-3-review-1.1.0.json'],
  ['vlm-4-rollback-smoke.jsonl', 'telemetry-4-stable-1.0.0.json'],
];
const forbidden = [
  /\/(?:Users|home)\//i, /[a-z]:[\\/]+Users[\\/]/i,
  /[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+/i,
  /\b(?:sk-[\w-]{20,}|gh[pousr]_[\w]{20,}|github_pat_[\w]{20,}|AKIA[A-Z0-9]{16})\b/,
  /-----BEGIN (?:[A-Z ]+)?PRIVATE KEY-----/,
  /\bBearer\s+[\w.\/-]{16,}/i, /\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/,
  /(?:password|api[_-]?key|secret|token)["']?\s*[:=]\s*["'][A-Za-z0-9+/=_-]{20,}["']/i,
];
export function assertPublicEvidence(text) {
  // Decode JSON escapes too: a home path or credential must not hide behind \u escapes.
  let decoded;
  try { decoded = JSON.parse(text); } catch { decoded = text; }
  const scan = value => {
    if (typeof value === 'string' && forbidden.some(pattern => pattern.test(value))) throw new Error('private data in evidence');
    if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) { scan(key); scan(item); }
  };
  scan(text); scan(decoded);
}
const pick = (value, keys) => Object.fromEntries(keys.filter(key => value[key] !== undefined).map(key => [key, value[key]]));
const namespaced = values => [...new Set((values ?? []).filter(value => typeof value === 'string' && plugins.some(p => value.startsWith(p + ':'))).map(value => identifier(value, /^[a-z0-9-]+:[a-z0-9-]+$/)))].sort();
const number = value => { if (!Number.isFinite(value) || value < 0) throw new Error('missing or invalid evidence metric'); return value; };
const flag = value => { if (typeof value !== 'boolean') throw new Error('missing evidence verdict'); return value; };
const identifier = (value, pattern = /^[a-z0-9][a-z0-9:._-]*$/i) => {
  if (typeof value !== 'string' || !pattern.test(value)) throw new Error('invalid evidence identifier');
  return value;
};
const metrics = (value, keys) => Object.fromEntries(Object.entries(pick(value, keys)).map(([key, value]) => [key, number(value)]));
const json = file => JSON.parse(readFileSync(file, 'utf8'));
function homePath(path) {
  if (typeof path !== 'string' || !/^\/(?:Users|home)\/[^/]+\/\.claude\/plugins\/cache\/[a-z0-9._/-]+$/i.test(path)) throw new Error('unsupported plugin cache path');
  return path.replace(/^\/(?:Users|home)\/[^/]+/, '~');
}
export function telemetry(text) {
  const events = text.split(/\r?\n/).filter(line => line.trim()).map(line => JSON.parse(line));
  const inits = events.filter(e => e.type === 'system' && e.subtype === 'init');
  const results = events.filter(e => e.type === 'result');
  if (!inits.length || !results.length) throw new Error('telemetry requires init and result');
  const first = inits[0];
  if (!first.session_id || !Number.isFinite(Date.parse(first.written_at)) || !first.claude_code_version) throw new Error('missing session provenance');
  if ([...inits, ...results].some(e => e.session_id !== first.session_id)) throw new Error('mixed sessions');
  const inventory = init => plugins.map(name => {
    const matches = init.plugins.filter(p => p.name === name);
    if (matches.length !== 1 || !matches[0].version || !matches[0].source) throw new Error('missing or duplicate plugin provenance');
    const p = matches[0];
    return { name, source: identifier(p.source, new RegExp(`^${name}@[a-z0-9-]+$`)), version: identifier(p.version), path: homePath(p.path) };
  });
  const loaded = inventory(first);
  if (inits.some(init => JSON.stringify(inventory(init)) !== JSON.stringify(loaded) || init.claude_code_version !== first.claude_code_version)) throw new Error('plugin provenance changed within capture');
  const errors = { resultErrors: 0, toolErrors: 0, permissionDenials: 0, pluginErrors: 0 };
  function countErrors(value) {
    if (!value || typeof value !== 'object') return;
    if (value.type === 'tool_result' && value.is_error === true) errors.toolErrors++;
    for (const child of Object.values(value)) {
      if (Array.isArray(child)) child.forEach(countErrors);
      else if (child && typeof child === 'object') countErrors(child);
    }
  }
  for (const event of events) {
    countErrors(event);
    if (event.subtype === 'permission_denied') errors.permissionDenials++;
  }
  for (const init of inits) for (const p of init.plugins) if (plugins.includes(p.name) && p.errors?.length) errors.pluginErrors += p.errors.length;
  errors.resultErrors = results.filter(r => r.is_error === true).length;
  return {
    session_id: identifier(first.session_id), date: new Date(first.written_at).toISOString(), claude_code_version: identifier(first.claude_code_version),
    plugins: loaded, agents: namespaced(inits.flatMap(i => i.agents ?? [])), skills: namespaced(inits.flatMap(i => i.skills ?? [])),
    agents_started: events.filter(e => e.subtype === 'task_started').map(e => e.subagent_type).filter(Boolean).map(value => identifier(value)),
    errors,
    // Result costs are cumulative session totals; do not add resumed-turn costs together.
    cost: number(results.at(-1).total_cost_usd), is_error: results.some(r => flag(r.is_error)),
    results: results.map(r => ({ cost: number(r.total_cost_usd), duration_ms: number(r.duration_ms), is_error: flag(r.is_error) })),
  };
}
function graders(run) {
  return run.graders.map(g => ({ name: identifier(g.name), pass: flag(g.pass), critical: flag(g.critical) }));
}
function runSummary(report, run) {
  if (!/^[a-f0-9]{40}$/.test(report.commit)) throw new Error('full evidence commit required');
  return { case: identifier(run.case), run: number(run.run), pass: flag(run.pass), expectedFailure: flag(run.expectedFailure),
    cost: number(run.cost), commit: report.commit, graders: graders(run) };
}
export function costEvidence(report) {
  return { scenarioFingerprint: identifier(report.scenarioFingerprint, /^[a-f0-9]{64}$/), runs: report.runs.map(run => ({
    ...runSummary(report, run), usage: metrics(run.usage, ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens']),
    resolvedModelIds: Object.keys(run.modelUsage).sort().map(id => identifier(id)),
    modelUsage: Object.fromEntries(Object.entries(run.modelUsage).sort().map(([id, usage]) => [identifier(id), metrics(usage, ['inputTokens', 'outputTokens', 'cacheReadInputTokens', 'cacheCreationInputTokens', 'costUSD'])])),
    apiCalls: number(run.apiCalls), toolCalls: run.toolCalls.length,
    durationMs: number(run.wallClockMs ?? run.durationMs),
    durationBasis: run.wallClockMs === undefined ? 'runner wall clock' : 'reconstructed from file timestamps',
  })) };
}
function safeDestination(path, directory = false) {
  let current = parse(resolve(path)).root;
  for (const part of resolve(path).slice(current.length).split('/')) {
    current = join(current, part);
    let stat; try { stat = lstatSync(current); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
    if (stat.isSymbolicLink() || (current !== resolve(path) && !stat.isDirectory()) ||
      (current === resolve(path) && (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1))) throw new Error('unsafe evidence destination');
  }
}
export function exportEvidence({ telemetryDir, reportsDir, consumerDir, outputDir }) {
  const outputs = new Map();
  const add = (name, value) => outputs.set(name, typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n');
  for (const [source, dest] of telemetryFiles) add(dest, telemetry(readFileSync(join(telemetryDir, source), 'utf8')));
  for (const [source, dest] of [['cost-baseline-wall.json', 'cost-baseline.json'], ['cost-optimized.json', 'cost-optimized.json']]) add(dest, costEvidence(json(join(reportsDir, source))));
  for (const [version, sources] of [
    ['1.0.0', ['behaviour-1.0.0.json', 'refusal-1.0.0.json', 'behaviour-1.0.0b.json']],
    ['1.1.0', ['behaviour-1.1.0.json', 'spec-open-1.1.0.json']],
  ]) add(`behaviour-${version}.json`, { reports: sources.map(source => {
    const report = json(join(reportsDir, source));
    return { source, runs: report.runs.map(run => runSummary(report, run)) };
  }) });
  for (const [source, dest] of [['specs', 'spec'], ['plans', 'plan']]) add(`stable-smoke/${dest}.md`, readFileSync(join(consumerDir, `docs/${source}/smoke-list-tasks.md`), 'utf8'));
  // Validate every output and every destination before making any writes.
  safeDestination(outputDir, true);
  for (const [name, text] of outputs) { assertPublicEvidence(text); safeDestination(join(outputDir, name)); }
  for (const [name, text] of outputs) {
    const path = join(outputDir, name);
    mkdirSync(dirname(path), { recursive: true });
    if (!existsSync(path) || readFileSync(path, 'utf8') !== text) writeFileSync(path, text, { flag: existsSync(path) ? 'w' : 'wx' });
  }
  return [...outputs.keys()];
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [telemetryDir, reportsDir, consumerDir, outputDir = 'docs/evidence', ...extra] = process.argv.slice(2);
    if (!telemetryDir || !reportsDir || !consumerDir || extra.length) throw new Error('usage: export-evidence.mjs <telemetry-dir> <reports-dir> <consumer-dir> [output-dir]');
    console.log(`Exported ${exportEvidence({ telemetryDir, reportsDir, consumerDir, outputDir }).length} evidence files`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
