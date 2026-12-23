import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { compare,stats,summarize,markdown } from './compare-runs.mjs';
const report=(costs=[1,2,3])=>({model:'same',scenarioFingerprint:'fixture-and-graders',label:'variant',runs:costs.map(cost=>({case:'feature',pass:true,cost,durationMs:cost*100,usage:{input_tokens:10,output_tokens:4,cache_creation_input_tokens:2,cache_read_input_tokens:8},apiCalls:2,toolCalls:[{name:'Read'}],criticalErrors:[]}))});
test('median and range, unknown telemetry, no-success denominator',()=>{
  assert.deepEqual(stats([3,1,2,4]),{median:2.5,min:1,max:4});assert.equal(stats([0,null]),null);assert.equal(stats([]),null);
  const r=report();r.runs[0].pass=false;assert.equal(summarize(r).costPerSuccess,3);
  r.runs.forEach(r=>r.pass=false);assert.equal(summarize(r).costPerSuccess,null);
  assert.throws(()=>summarize({...r,dryRun:true}));
});
test('D11 excludes overlaps, touching ranges and insufficient samples',()=>{
  for(const costs of [[.5,1,2],[.1,.5,1],[.1,.2]])assert.match(compare(report(),report(costs)).verdict,/INCONCLUSIVE/);
  assert.match(compare(report(),report([.1,.2,.3])).verdict,/^SHIP/);
});
test('quality gate checks pass rate and identity of mandatory misses',()=>{
  const a=report(),b=report([.1,.2,.3]);b.runs[0].pass=false;
  assert.match(compare(a,b).verdict,/DO NOT SHIP/);
  a.runs[0].pass=false;a.runs[0].criticalErrors=['old'];b.runs[0].criticalErrors=['new'];
  assert.match(compare(a,b).verdict,/DO NOT SHIP/);
  b.runs[0].criticalErrors=['old'];assert.match(compare(a,b).verdict,/^SHIP/);
});
test('missing, malformed and different experiment inputs never authorize shipping',()=>{
  for(const edit of [r=>delete r.scenarioFingerprint,r=>r.model='different',r=>r.runs[0].cost=null,r=>r.runs[1].apiCalls=undefined,r=>r.runs[0].case='other']){
    const b=report([.1,.2,.3]);edit(b);assert.match(compare(report(),b).verdict,/INCONCLUSIVE/);
  }
  const b=report();delete b.runs[0].pass;assert.throws(()=>compare(report(),b));
});
test('expected failures excluded and all token classes printed',()=>{
  const r=report();r.runs.push({...r.runs[0],expectedFailure:true,pass:false,cost:100});
  assert.equal(summarize(r).runs,3);assert.equal(summarize(r).costPerSuccess,2);
  const out=markdown(r,r);for(const text of ['Cache write','Cache read','API calls','Tool calls','Critical misses','Cost per successful'])assert.ok(out.includes(text));
});
test('CLI consumes retained JSON and prints Markdown comparison',t=>{
  const dir=mkdtempSync(join(tmpdir(),'compare-test-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const paths=['before','after'].map(n=>join(dir,n+'.json'));writeFileSync(paths[0],JSON.stringify(report()));writeFileSync(paths[1],JSON.stringify(report([.1,.2,.3])));
  const child=spawnSync(process.execPath,['scripts/compare-runs.mjs',...paths],{encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);assert.match(child.stdout,/Verdict \(D11\): SHIP/);assert.match(child.stdout,/\| Cost \(USD\) \| 2 \[1, 3\] \| 0.2 \[0.1, 0.3\]/);
});
test('missing child call accounting cannot establish savings',()=>{
  const b=report([.1,.2,.3]);b.runs[0].countsComplete=false;
  assert.match(compare(report(),b).verdict,/INCONCLUSIVE/);
});

test('wallClockMs takes precedence including zero; durationMs remains the legacy fallback', () => {
  const r = report();
  r.runs[0].wallClockMs = 300000;
  r.runs[1].wallClockMs = 0;
  delete r.runs[0].durationMs;
  assert.deepEqual(summarize(r).metrics['Latency (ms)'], {median:300,min:0,max:300000});
  r.runs[0].wallClockMs = -1;
  assert.equal(summarize(r).metrics['Latency (ms)'], null);
});
