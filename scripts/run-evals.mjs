#!/usr/bin/env node
import { readFileSync, writeFileSync, readdirSync, mkdirSync, mkdtempSync, lstatSync, cpSync, existsSync, realpathSync } from 'node:fs';
import { resolve, join, relative, isAbsolute, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync, execFileSync } from 'node:child_process';

export const PLUGINS = ['engineering-paved-path', 'research-tools', 'architecture-review', 'sdd-engineering'];
// Cases use the native Markdown/frontmatter format with JSON flow values (a YAML subset).
export function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error('missing frontmatter');
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const pair = line.match(/^([a-z_]+):\s*(.*?)\s*$/);
    if (!pair || Object.hasOwn(meta, pair[1])) throw new Error(`unsupported or duplicate frontmatter: ${line}`);
    const value = pair[2];
    if (/^[\[{"]|^(true|false|null|-?\d)/.test(value)) meta[pair[1]] = JSON.parse(value);
    else if (value.startsWith("'")) meta[pair[1]] = value.slice(1, -1).replaceAll("''", "'");
    else meta[pair[1]] = value;
  }
  return { meta, body: m[2].trim() };
}
function safePath(root, path) {
  if (typeof path !== 'string' || isAbsolute(path)) throw new Error('relative file path required');
  const target = resolve(root, path), rel = relative(root, target);
  if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) throw new Error('path escapes workspace');
  let current = root;
  for (const part of rel.split(sep).filter(Boolean)) {
    current = join(current, part);
    try { if (lstatSync(current).isSymbolicLink()) throw new Error('symlink refused'); }
    catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  return target;
}
export function listFiles(root, prefix = '') {
  return readdirSync(join(root, prefix), { withFileTypes: true }).flatMap(e => {
    const path = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isSymbolicLink()) throw new Error(`symlink refused: ${path}`);
    if (!e.isDirectory() && !e.isFile()) throw new Error(`non-regular file refused: ${path}`);
    return e.isDirectory() ? listFiles(root, path) : [path];
  });
}
export function loadCases(root) {
  const base = join(root, 'plugins/sdd-engineering/evals');
  return readdirSync(base, { withFileTypes: true }).filter(e => e.isDirectory() && existsSync(join(base, e.name, 'prompt.md'))).map(e => {
    const dir = join(base, e.name), prompt = frontmatter(readFileSync(join(dir, 'prompt.md'), 'utf8'));
    const graders = readdirSync(join(dir, 'graders')).filter(n => n.endsWith('.md')).sort().map(n => ({ name: n, ...frontmatter(readFileSync(join(dir, 'graders', n), 'utf8')) }));
    if (!graders.length) throw new Error(`no graders: ${e.name}`);
    for (const g of graders) {
      if (!['regex', 'tool_used', 'file_exists', 'file_regex', 'fixture_unchanged'].includes(g.meta.type)) throw new Error(`unsupported grader: ${g.meta.type}`);
      if (g.meta.pattern ?? (g.meta.type === 'regex' ? g.body : null)) new RegExp(g.meta.pattern ?? g.body, g.meta.flags ?? '');
      if (g.meta.type === 'fixture_unchanged') {
        if (!Array.isArray(g.meta.allowed_new_paths) || g.meta.allowed_new_paths.some(p => typeof p !== 'string' || !p || p.split('/').some(part => !part || part === '.' || part === '..') || /[\\*?]/.test(p))) throw new Error('allowed_new_paths must list exact relative file paths');
      }
      if (g.meta.input_match) new RegExp(g.meta.input_match);
    }
    return { name: e.name, dir, prompt, graders };
  }).sort((a, b) => a.name.localeCompare(b.name));
}
export function expectedFailure(c, version) {
  const tags = c.prompt.meta.tags ?? [];
  return tags.some(tag => {
    const m = tag.match(/^since-(\d+)\.(\d+)\.(\d+)$/); if (!m) return false;
    const v = version.split('.').map(Number);
    return (v[0] - +m[1] || v[1] - +m[2] || v[2] - +m[3]) < 0;
  });
}
export function parseTrace(text) {
  const events = [], parseErrors = [];
  for (const [i, line] of text.split('\n').entries()) {
    if (!line.trim()) continue;
    try { events.push(JSON.parse(line)); }
    catch { parseErrors.push(`invalid trace JSON at line ${i + 1}`); }
  }
  const calls = [], ids = new Set(), responses = new Map();
  function walk(value) {
    if (!value || typeof value !== 'object') return;
    if (value.type === 'tool_use' && value.name) {
      const id = value.id ?? JSON.stringify(value);
      if (!ids.has(id)) { ids.add(id); calls.push({ id, name: value.name, input: value.input }); }
    }
    if ((value.role === 'assistant' || value.type === 'message') && value.usage && value.id) {
      // Streaming messages repeat the response ID; later usage replaces partial usage.
      const previous = responses.get(value.id);
      responses.set(value.id, { model: value.model ?? previous?.model, usage: { ...previous?.usage, ...value.usage } });
    }
    for (const child of Object.values(value)) if (typeof child === 'object') {
      if (Array.isArray(child)) child.forEach(walk); else walk(child);
    }
  }
  events.forEach(walk);
  const result = events.findLast(e => e.type === 'result' && !e.parent_tool_use_id);
  const init = events.find(e => e.type === 'system' && e.subtype === 'init' && !e.parent_tool_use_id);
  const childParents = new Set(events.filter(e => e.type === 'assistant' && e.parent_tool_use_id).map(e => e.parent_tool_use_id));
  const countsComplete = responses.size > 0 && calls.filter(c => ['Agent', 'Task'].includes(c.name)).every(c => childParents.has(c.id));
  const loaded = init ? { plugins: init.plugins, agents: init.agents ?? [], skills: init.skills ?? [] } : null;
  const usage = { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
  const modelUsage = result?.modelUsage ?? null;
  const fields = { input_tokens: 'inputTokens', output_tokens: 'outputTokens', cache_creation_input_tokens: 'cacheCreationInputTokens', cache_read_input_tokens: 'cacheReadInputTokens' };
  if (modelUsage && Object.keys(modelUsage).length) {
    for (const model of Object.values(modelUsage)) for (const [key, field] of Object.entries(fields)) usage[key] += model[field] ?? 0;
  } else {
    for (const response of responses.values()) for (const key of Object.keys(usage)) usage[key] += response.usage[key] ?? 0;
    if (!responses.size && result?.usage) Object.assign(usage, result.usage);
  }
  const modelCosts = modelUsage ? Object.values(modelUsage).map(m => m.costUSD) : [];
  const modelCost = modelCosts.length && modelCosts.every(Number.isFinite) ? modelCosts.reduce((a, b) => a + b, 0) : null;
  return { events, calls, result, loaded, parseErrors, usage, modelUsage, countsComplete,
    apiCalls: responses.size, apiCallsByModel: Object.fromEntries([...new Set([...responses.values()].map(r => r.model ?? 'unknown'))].map(model => [model, [...responses.values()].filter(r => (r.model ?? 'unknown') === model).length])),
    lastMessage: result?.result ?? '', cost: result?.total_cost_usd ?? modelCost,
    lastTurnMs: result?.duration_ms ?? null };
}
export function pluginError(loaded) {
  if (!loaded || !Array.isArray(loaded.plugins)) return 'missing init plugin inventory';
  const names = loaded.plugins.filter(p => !isBuiltinPlugin(p)).map(p => typeof p === 'string' ? p : p?.name);
  const extra = names.filter(p => !PLUGINS.includes(p));
  const missing = PLUGINS.filter(p => !names.includes(p));
  const duplicate = names.filter((p, i) => names.indexOf(p) !== i);
  return extra.length || missing.length || duplicate.length
    ? `plugin inventory mismatch: unexpected=${extra.join(',') || 'none'}; missing=${missing.join(',') || 'none'}; duplicate=${duplicate.join(',') || 'none'}` : null;
}
function isBuiltinPlugin(plugin) {
  return typeof plugin?.name === 'string' && plugin.path === 'builtin' && plugin.source === `${plugin.name}@builtin`;
}
export function timeoutFor(c) { return (c.prompt.meta.timeout_seconds ?? (c.name === 'cost-spec-and-plan' ? 1800 : 900)) * 1000; }

function glob(pattern, value) {
  let escaped = '';
  for (let i = 0; i < pattern.length; i++) {
    if (pattern.slice(i, i + 3) === '**/') { escaped += '(?:.*/)?'; i += 2; }
    else if (pattern.slice(i, i + 2) === '**') { escaped += '.*'; i++; }
    else if (pattern[i] === '*') escaped += '[^/]*';
    else if (pattern[i] === '?') escaped += '[^/]';
    else escaped += pattern[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${escaped}$`).test(value);
}
export function snapshotFiles(workspace) {
  return new Map(listFiles(workspace).map(path => [path, readFileSync(safePath(workspace, path))]));
}
export function grade(g, trace, workspace, before = [], contents) {
  const m = g.meta; let pass = false, actual;
  if (m.type === 'fixture_unchanged') {
    if (!(contents instanceof Map)) throw new Error('fixture content snapshot required');
    const after = snapshotFiles(workspace);
    actual = [...contents.keys()].filter(path => !after.has(path) || !contents.get(path).equals(after.get(path)));
    actual.push(...[...after.keys()].filter(path => !contents.has(path) && !m.allowed_new_paths.includes(path)));
    pass = actual.length === 0;
  } else if (m.type === 'tool_used') {
    actual = trace.calls.filter(c => c.name === m.tool && (!m.input_match || new RegExp(m.input_match).test(JSON.stringify(c.input)))).length;
    pass = actual >= (m.min ?? 1) && actual <= (m.max ?? Infinity);
  } else if (m.type === 'file_exists') {
    actual = listFiles(workspace).filter(p => !before.includes(p) && glob(m.path, p));
    pass = m.exists === false ? actual.length === 0 : actual.length > 0;
  } else {
    let target = m.type === 'file_regex' ? { source: 'file', path: m.path } : m.target ?? 'last_message';
    let text;
    if (typeof target === 'object' && target.source === 'file') {
      const path = safePath(workspace, target.path);
      if (!existsSync(path)) return { name: g.name, pass: false, critical: true, actual: 'file missing' };
      text = readFileSync(path, 'utf8');
    } else if (target === 'last_message') text = trace.lastMessage;
    else if (target === 'trace') text = trace.events.map(e => JSON.stringify(e)).join('\n');
    else if (target === 'files') text = listFiles(workspace).filter(p => !before.includes(p)).join('\n');
    else throw new Error(`unsupported target ${target}`);
    const regex = new RegExp(m.pattern ?? g.body, m.flags ?? '');
    actual = [...text.matchAll(new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g'))].length;
    pass = m.match === 'not_contains' ? actual === 0 : typeof m.match === 'string' && m.match.startsWith('count:') ? actual === Number(m.match.slice(6)) : actual > 0;
  }
  return { name: g.name, pass, critical: true, actual };
}
export function argsFor(root, c, { model, maxCost }) {
  return ['-p', c.prompt.body, '--output-format', 'stream-json', '--verbose', '--forward-subagent-text', '--model', model,
    '--setting-sources', '', '--settings', '{"enabledPlugins":{}}', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
    '--permission-mode', 'dontAsk', '--allowedTools', (c.prompt.meta.allowed_tools ?? ['Read', 'Glob', 'Grep', 'Write', 'Edit', 'Agent', 'Skill']).join(','),
    '--no-session-persistence', '--max-turns', String(c.prompt.meta.max_turns ?? 100), '--max-budget-usd', String(maxCost),
    ...PLUGINS.flatMap(p => ['--plugin-dir', resolve(root, 'plugins', p)])];
}
export function options(args) {
  const out = { model: 'sonnet', runs: 3, maxCost: 5, dryRun: false, includeExpectedFailures: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--dry-run') out.dryRun = true;
    else if (arg === '--include-expected-failures') out.includeExpectedFailures = true;
    else if (['--model', '--runs', '--max-cost', '--case', '--cases', '--label', '--output'].includes(arg)) {
      const value = args[++i]; if (!value || value.startsWith('--')) throw new Error(`missing ${arg} value`);
      out[{ '--model': 'model', '--runs': 'runs', '--max-cost': 'maxCost', '--case': 'case', '--cases': 'cases', '--label': 'label', '--output': 'output' }[arg]] = ['--runs', '--max-cost'].includes(arg) ? Number(value) : value;
    } else throw new Error(`unknown option ${arg}`);
  }
  if (!Number.isInteger(out.runs) || out.runs < 1 || !Number.isFinite(out.maxCost) || out.maxCost <= 0) throw new Error('runs and max-cost must be positive');
  if (out.case && out.cases) throw new Error('use --case or --cases, not both');
  if (out.cases) { out.cases = out.cases.split(','); if (out.cases.some(c => !c.trim()) || new Set(out.cases).size !== out.cases.length) throw new Error('cases must be distinct nonempty names'); }
  return out;
}
export function prepare(c) {
  // Only create under a fresh private directory; never reuse caller config or a working verify dir.
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'marketplace-eval-')));
  const workspace = join(base, 'workspace'); mkdirSync(workspace);
  const fixture = join(c.dir, 'fixture');
  if (existsSync(fixture)) {
    const paths = listFiles(fixture);
    if (paths.some(p => p.split('/').some(part => part === '.env' || part.startsWith('.env.') || ['.git', '.claude'].includes(part)))) throw new Error('fixture contains configuration or credentials');
    for (const path of paths) { const dest = safePath(workspace, path); mkdirSync(resolve(dest, '..'), { recursive: true }); cpSync(safePath(fixture, path), dest, { errorOnExist: true, force: false }); }
  }
  return { base, workspace, before: listFiles(workspace), contents: snapshotFiles(workspace) };
}
function scenarioFingerprint(cases) {
  const hash = createHash('sha256');
  for (const c of cases) for (const file of listFiles(c.dir).sort()) {
    hash.update(JSON.stringify([c.name, file])); hash.update(readFileSync(join(c.dir, file)));
  }
  return hash.digest('hex');
}
function sha(root) { try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } }
export function main(argv = process.argv.slice(2), { spawn = spawnSync, log = console.log } = {}) {
  const opt = options(argv), root = resolve(fileURLToPath(new URL('..', import.meta.url)));
  if (opt.output) {
    const path = resolve(opt.output);
    for (const candidate of [path, resolve(path, '..')]) {
      try { if (lstatSync(candidate).isSymbolicLink()) throw new Error('output symlink refused'); }
      catch (e) { if (e.code !== 'ENOENT') throw e; }
    }
    if (existsSync(path)) throw new Error('EEXIST: output already exists');
  }
  const version = JSON.parse(readFileSync(join(root, 'plugins/sdd-engineering/.claude-plugin/plugin.json'))).version;
  const all = loadCases(root);
  const selected = opt.cases ?? (opt.case ? [opt.case] : null);
  if (selected?.some(name => !all.some(c => c.name === name))) throw new Error('unknown case name');
  const cases = all.filter(c => !selected || selected.includes(c.name));
  if (!cases.length) throw new Error('no matching cases');
  let dirty = null;
  try { dirty = Boolean(execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim()); } catch {}
  const pluginVersions = Object.fromEntries(PLUGINS.map(p => [p, JSON.parse(readFileSync(join(root, 'plugins', p, '.claude-plugin/plugin.json'))).version]));
  const report = { label: opt.label ?? '', schemaVersion: 2, scenarioFingerprint: scenarioFingerprint(cases), dryRun: opt.dryRun, commit: sha(root), dirty, version, pluginVersions, model: opt.model, maxCost: opt.maxCost, runs: [], skipped: [] };
  let spent = 0, reserved = 0, startFailures = 0, unknownCost = false;
  suite: for (const c of cases) {
    const expected = expectedFailure(c, version);
    if (expected && !opt.includeExpectedFailures) { report.skipped.push({ case: c.name, reason: 'expected failure before 1.1.0' }); continue; }
    for (let run = 1; run <= opt.runs; run++) {
      if (spent + reserved >= opt.maxCost) { report.stopped = 'total budget exhausted'; break suite; }
      const args = argsFor(root, c, { ...opt, maxCost: opt.maxCost - spent - reserved });
      if (opt.dryRun) {
        // Validate fixture structure without creating a workspace or invoking Claude.
        if (existsSync(join(c.dir, 'fixture'))) listFiles(join(c.dir, 'fixture'));
        report.runs.push({ case: c.name, run, expectedFailure: expected, command: ['claude', ...args], graders: c.graders.map(g => g.name) }); continue;
      }
      const box = prepare(c); const started = Date.now();
      const child = spawn('claude', args, { cwd: box.workspace, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
        timeout: timeoutFor(c), env: { ...process.env } });
      const durationMs = Date.now() - started;
      let trace, error;
      try { trace = parseTrace(child.stdout ?? ''); error = pluginError(trace.loaded) ?? (trace.parseErrors.join('; ') || undefined); } catch (e) { error = e.message; }
      const graders = trace ? c.graders.map(g => {
        try { return grade(g, trace, box.workspace, box.before, box.contents); }
        catch (e) { return { name: g.name, pass: false, critical: true, error: e.message }; }
      }) : [];
      const complete = !error && !child.error && child.status === 0 && trace?.result && !trace.result.is_error && Number.isFinite(trace.cost) && trace.cost >= 0;
      const pass = Boolean(complete && graders.every(g => g.pass));
      if (Number.isFinite(trace?.cost) && trace.cost >= 0) spent += trace.cost;
      else if (trace?.loaded) {
        // A killed session has no authoritative price. Reserve its entire cap so
        // the next launch cannot overspend; never report that reservation as cost.
        reserved += opt.maxCost - spent - reserved; unknownCost = true;
      }
      startFailures = trace?.loaded ? 0 : startFailures + 1;
      report.runs.push({ case: c.name, run, expectedFailure: expected, pass, criticalErrors: graders.filter(g => !g.pass).map(g => g.name),
        error: error ?? child.error?.message ?? (!complete ? 'session failed or telemetry incomplete' : null), exitCode: child.status,
        workspace: box.workspace, usage: trace?.usage, modelUsage: trace?.modelUsage, countsComplete: trace?.countsComplete, loaded: trace?.loaded, apiCalls: trace?.apiCalls, apiCallsByModel: trace?.apiCallsByModel,
        pluginVersions: Object.fromEntries(PLUGINS.map(name => [name, Array.isArray(trace?.loaded?.plugins)
          ? trace.loaded.plugins.find(p => p?.name === name && !isBuiltinPlugin(p))?.version ?? null : null])),
        toolCalls: trace?.calls.map(c => ({ name: c.name, id: c.id })), cost: trace?.cost, durationMs, lastTurnMs: trace?.lastTurnMs, graders });
      // Retain only this run's private workspace for inspection; no destructive cleanup and no raw prompts in results.
      if (startFailures >= 2) { report.stopped = 'two consecutive sessions failed to start'; break; }
    }
    if (report.stopped) break;
  }
  report.totalCost = unknownCost ? null : spent;
  report.knownCost = spent; report.budgetReserved = reserved;
  const successes = report.runs.filter(r => r.pass).length;
  report.costPerSuccessfulWorkflow = successes && !unknownCost ? spent / successes : null;
  const requested = opt.output ? resolve(opt.output) : null;
  const output = requested ? resolve(requested, '..') : join(root, 'evals-results');
  if (existsSync(output) && lstatSync(output).isSymbolicLink()) throw new Error('results directory is a symlink');
  mkdirSync(output, { recursive: true });
  const path = requested ?? join(output, `${opt.dryRun ? 'dry-run' : 'run'}-${Date.now()}-${process.pid}.json`);
  writeFileSync(path, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  log(`${opt.dryRun ? 'Dry run' : 'Eval run'}: ${report.runs.length} runs; ${report.skipped.length} skipped; ${relative(root, path)}`);
  if (!opt.dryRun && (report.stopped || report.runs.some(r => r.error || (!r.pass && !r.expectedFailure)))) process.exitCode = 1;
  return report;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
