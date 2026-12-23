#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const metrics = {
  'Cost (USD)': r => r.cost,
  'Latency (ms)': r => r.wallClockMs ?? r.durationMs,
  'Input tokens': r => r.usage?.input_tokens,
  'Output tokens': r => r.usage?.output_tokens,
  'Cache write tokens': r => r.usage?.cache_creation_input_tokens,
  'Cache read tokens': r => r.usage?.cache_read_input_tokens,
  'API calls': r => r.apiCalls,
  'Tool calls': r => Array.isArray(r.toolCalls) ? r.toolCalls.length : r.toolCalls,
};
export function stats(values) {
  if (!values.length || values.some(v => !Number.isFinite(v) || v < 0)) return null;
  const sorted = [...values].sort((a, b) => a - b), mid = Math.floor(sorted.length / 2);
  return { median: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2, min: sorted[0], max: sorted.at(-1) };
}
export function summarize(report) {
  if (!Array.isArray(report.runs) || report.dryRun) throw new Error('comparison requires measured run reports');
  const runs = report.runs.filter(r => !r.expectedFailure);
  if (!runs.length) throw new Error('no measured shared runs');
  if (runs.some(r => typeof r.pass !== 'boolean')) throw new Error('run is missing its pass/fail outcome');
  const successful = runs.filter(r => r.pass).length;
  const metricStats = Object.fromEntries(Object.entries(metrics).map(([name, get]) => [name, stats(runs.map(get))]));
  const critical = runs.flatMap(r => (r.criticalErrors ?? r.graders?.filter(g => g.critical !== false && !g.pass).map(g => g.name) ?? []).map(name => `${r.case}:${name}`));
  const byCase = Object.fromEntries([...new Set(runs.map(r => r.case))].sort().map(name => {
    const subset = runs.filter(r => r.case === name);
    return [name, { count: subset.length, passRate: subset.filter(r => r.pass).length / subset.length }];
  }));
  return { runs: runs.length, successful, passRate: successful / runs.length, critical, byCase, metrics: metricStats,
    costPerSuccess: successful && metricStats['Cost (USD)'] ? runs.reduce((sum, r) => sum + r.cost, 0) / successful : null };
}
export function compare(before, after) {
  const a = summarize(before), b = summarize(after);
  let verdict;
  const comparable = before.model === after.model && before.model &&
    JSON.stringify(Object.keys(a.byCase)) === JSON.stringify(Object.keys(b.byCase)) &&
    before.scenarioFingerprint && before.scenarioFingerprint === after.scenarioFingerprint;
  const enough = Object.values(a.byCase).every(c => c.count >= 3) && Object.values(b.byCase).every(c => c.count >= 3);
  const newCritical = b.critical.filter(c => !a.critical.includes(c));
  if (!comparable) verdict = 'INCONCLUSIVE — model, cases or fixture/graders differ or are unrecorded.';
  else if (b.passRate < a.passRate || Object.keys(a.byCase).some(c => b.byCase[c].passRate < a.byCase[c].passRate) || newCritical.length) verdict = 'DO NOT SHIP — pass rate dropped or a new critical miss appeared.';
  else if (!enough || before.runs.some(r => !r.expectedFailure && r.countsComplete === false) || after.runs.some(r => !r.expectedFailure && r.countsComplete === false) || Object.values(a.metrics).some(v => !v) || Object.values(b.metrics).some(v => !v)) verdict = 'INCONCLUSIVE — need at least three runs per case and complete telemetry.';
  else if (['Cost (USD)', 'Latency (ms)'].some(k => b.metrics[k].max < a.metrics[k].min)) verdict = 'SHIP — quality gate holds and cost or latency improved beyond the observed range.';
  else verdict = 'INCONCLUSIVE — no measurable saving; overlapping ranges do not justify shipping for cost.';
  return { before: a, after: b, verdict };
}
const number = n => n == null ? 'unknown' : Number(n.toFixed(6)).toString();
const cell = s => s ? `${number(s.median)} [${number(s.min)}, ${number(s.max)}]` : 'unknown';
const escape = s => String(s ?? '').replaceAll('|', '\\|').replace(/[\r\n]/g, ' ');
export function markdown(before, after) {
  const result = compare(before, after), a = result.before, b = result.after;
  const rows = Object.keys(metrics).map(k => `| ${k} | ${cell(a.metrics[k])} | ${cell(b.metrics[k])} |`);
  rows.push(`| Pass rate | ${a.successful}/${a.runs} (${number(a.passRate * 100)}%) | ${b.successful}/${b.runs} (${number(b.passRate * 100)}%) |`);
  rows.push(`| Critical misses | ${a.critical.length} | ${b.critical.length} |`);
  rows.push(`| Cost per successful workflow (USD) | ${number(a.costPerSuccess)} | ${number(b.costPerSuccess)} |`);
  return [`| Metric (median [min, max]) | ${escape(before.label || 'Before')} | ${escape(after.label || 'After')} |`, '|---|---|---|', ...rows,
    '', `Critical misses before: ${escape([...new Set(a.critical)].join(', ') || 'none')}.`,
    `Critical misses after: ${escape([...new Set(b.critical)].join(', ') || 'none')}.`, '', `Verdict (D11): ${result.verdict}`].join('\n');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 4) throw new Error('usage: node scripts/compare-runs.mjs <before.json> <after.json>');
    console.log(markdown(...process.argv.slice(2).map(p => JSON.parse(readFileSync(p, 'utf8')))));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
