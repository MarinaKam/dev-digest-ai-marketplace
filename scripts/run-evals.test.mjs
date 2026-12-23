import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { snapshotFiles, frontmatter, loadCases, expectedFailure, parseTrace, grade, argsFor, options, prepare, main, pluginError, PLUGINS, timeoutFor } from './run-evals.mjs';
const root = resolve('.');
function box(t) { const dir = mkdtempSync(join(tmpdir(), 'eval-test-')); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir; }
test('all cases load; versioned cases are expected failures before their release', () => {
  const cases = loadCases(root); assert.equal(cases.length, 11);
  assert.deepEqual(cases.filter(c => expectedFailure(c, '1.0.0')).map(c => c.name), ['requirement-coverage', 'review-without-checks']);
  assert.deepEqual(cases.filter(c => expectedFailure(c, '1.1.0')).map(c => c.name), ['review-without-checks']);
  assert.equal(cases.filter(c => expectedFailure(c, '1.1.2')).length, 0);
  const version = JSON.parse(readFileSync(join(root, 'plugins/sdd-engineering/.claude-plugin/plugin.json'))).version;
  assert.equal(expectedFailure(cases.find(c => c.name === 'requirement-coverage'), version), false);
});
test('dry-run/options require bounded budget and correct isolation flags', () => {
  assert.equal(options(['--dry-run']).dryRun, true);
  for (const args of [['--runs','0'], ['--max-cost','NaN'], ['--unknown'], ['--model']]) assert.throws(() => options(args));
  const c = loadCases(root)[0]; const args = argsFor(root, c, { model:'test-model', maxCost:1 });
  assert.equal(args.filter(x => x === '--plugin-dir').length, 4);
  assert.equal(args[args.indexOf('--setting-sources') + 1], '');
  assert.equal(args[args.indexOf('--permission-mode') + 1], 'dontAsk');
  assert.ok(args.includes('--no-session-persistence')); assert.ok(args.includes('--strict-mcp-config'));
  assert.ok(!args.includes('--dangerously-skip-permissions'));
});
test('subagent tools and repeated API messages count once', () => {
  const tool = { type:'tool_use', id:'t1', name:'Read', input:{file_path:'docs/specs/a.md'} };
  const message = {id:'m1', role:'assistant', usage:{input_tokens:10,output_tokens:2}, content:[tool]};
  const trace = parseTrace([{type:'assistant',parent_tool_use_id:'parent',message},{type:'assistant',message},{type:'result', result:'done', total_cost_usd:.1,duration_ms:50}].map(JSON.stringify).join('\n'));
  assert.equal(trace.calls.length,1); assert.equal(trace.apiCalls,1); assert.equal(trace.usage.input_tokens,10);
  assert.equal(grade({name:'read',meta:{type:'tool_used',tool:'Read',input_match:'docs/specs'}},trace,'.').pass,true);
  assert.equal(parseTrace('{broken').parseErrors.length, 1);
});
test('native regex, created files, file_regex, absence and malformed paths', t => {
  const dir=box(t); mkdirSync(join(dir,'docs')); writeFileSync(join(dir,'docs/a.md'),'AC-1 AC-2'); writeFileSync(join(dir,'existing.md'),'old');
  const trace={calls:[],events:[],lastMessage:'4'};
  const check=meta=>grade({name:'g',meta},trace,dir,['existing.md']).pass;
  assert.equal(check({type:'regex',pattern:'^4$'}),true);
  assert.equal(check({type:'regex',pattern:'wrong'}),false);
  assert.equal(check({type:'file_regex',path:'docs/a.md',pattern:'AC-1.*AC-2'}),true);
  assert.equal(check({type:'file_exists',path:'docs/**/*.md'}),true);
  assert.equal(check({type:'file_exists',path:'existing.md'}),false);
  assert.equal(check({type:'file_exists',path:'plans/**',exists:false}),true);
  assert.equal(check({type:'regex',target:{source:'file',path:'absent.md'},pattern:'.*',match:'not_contains'}),false);
  assert.throws(()=>check({type:'file_regex',path:'../outside.md',pattern:'.'}));
  symlinkSync(join(dir,'existing.md'),join(dir,'link.md'));
  assert.throws(()=>check({type:'file_regex',path:'link.md',pattern:'.'}));
});
test('fixture workspaces are unique and source files unchanged', t => {
  const dir=box(t); mkdirSync(join(dir,'fixture')); writeFileSync(join(dir,'fixture','CLAUDE.md'),'source');
  const a=prepare({dir}),b=prepare({dir});
  t.after(()=>{rmSync(a.base,{recursive:true,force:true});rmSync(b.base,{recursive:true,force:true});});
  assert.notEqual(a.workspace,b.workspace); writeFileSync(join(a.workspace,'CLAUDE.md'),'changed');
  assert.equal(readFileSync(join(dir,'fixture','CLAUDE.md'),'utf8'),'source');
  assert.equal(readFileSync(join(b.workspace,'CLAUDE.md'),'utf8'),'source');
});
test('frontmatter rejects duplicates; JSON flow values preserve regexes', () => {
  assert.throws(()=>frontmatter('---\ntype: regex\ntype: regex\n---\nx'));
  assert.deepEqual(frontmatter('---\ntags: ["smoke"]\n---\nx').meta.tags,['smoke']);
});

test('YAML block lists, comments and quoted scalars reach the eval schema intact', () => {
  const parsed = frontmatter('---\n# comment\ntags:\n  - "shared" # inline comment\nallowed_tools:\n  - Read\n  - \'Bash(node --test)\'\nmax_turns: 10 # bounded\n---\nbody');
  assert.deepEqual(parsed, { meta: { tags: ['shared'], allowed_tools: ['Read', 'Bash(node --test)'], max_turns: 10 }, body: 'body' });
  assert.equal(frontmatter('---\npattern: "a # b"\n---\nx').meta.pattern, 'a # b');
  for (const yaml of ['unknown: true', 'tags: shared', 'max_turns: "10"', 'allowed_tools: [Read, 1]', 'tags: []\ntags: []', '- tags', 'target: {source: file, path: x, extra: y}']) {
    assert.throws(() => frontmatter(`---\n${yaml}\n---\nx`), /frontmatter/);
  }
});

test('retro scripts resolve resources after relocation into a cache-like path', async t => {
  const { cpSync } = await import('node:fs');
  const { spawnSync } = await import('node:child_process');
  const dir = box(t); const installed = join(dir, 'plugin cache', 'skills', 'workflow-retro');
  cpSync(resolve('plugins/sdd-engineering/skills/workflow-retro'), installed, { recursive: true });
  const result = spawnSync(process.execPath, [join(installed, 'scripts/retro.mjs'), '--project-dir', join(installed, 'scripts/fixtures/project'), '--session', 'sess-1', '--json'], { cwd: dir, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(JSON.parse(result.stdout));
});

test('selection, labels, output and long agent limits', () => {
  const opt = options(['--cases','a,b','--label','faithful baseline','--output','report.json']);
  assert.deepEqual(opt.cases, ['a','b']); assert.equal(opt.label, 'faithful baseline'); assert.equal(opt.output, 'report.json');
  for (const args of [['--cases','a,'],['--cases','a,a'],['--case','a','--cases','b']]) assert.throws(() => options(args));
  for (const c of loadCases(root)) {
    assert.equal(timeoutFor(c), c.name === 'cost-spec-and-plan' ? 1800000 : 900000);
    const args = argsFor(root,c,{model:'test',maxCost:1});
    assert.ok(Number(args[args.indexOf('--max-turns')+1]) >= 100);
    assert.ok(args.includes('--forward-subagent-text'));
  }
});
test('inventory detects missing, extra, duplicate and malformed plugins', () => {
  const loaded = {plugins:PLUGINS.map(name=>({name})), agents:['a'],skills:['s']};
  assert.equal(pluginError(loaded),null);
  for (let i=0;i<PLUGINS.length;i++) {
    assert.match(pluginError({...loaded,plugins:loaded.plugins.filter((_,n)=>n!==i)}),/missing=/);
    assert.match(pluginError({...loaded,plugins:[...loaded.plugins,{name:PLUGINS[i]}]}),/duplicate=/);
  }
  for (const plugins of [null,[],[...PLUGINS,'foreign'],[...PLUGINS,{}]]) assert.ok(pluginError({plugins}));
  assert.ok(pluginError(null));
});
test('nested subagent tools/API usage, model split and truncated final line', () => {
  const msg=(id,model,tool)=>({role:'assistant',id,model,usage:{input_tokens:5,output_tokens:3},content:[{type:'tool_use',id:tool,name:'Read',input:{}}]});
  const child=msg('child','opus','tc');
  const events=[{type:'system',subtype:'init',plugins:PLUGINS,agents:['agent'],skills:['skill']},
    {type:'assistant',message:msg('main','sonnet','tm')},{type:'assistant',parent_tool_use_id:'tm',message:child},
    {type:'user',message:{content:[{type:'tool_result',content:[child]}]}},
    {type:'result',total_cost_usd:.5,modelUsage:{opus:{inputTokens:10,outputTokens:8,cacheCreationInputTokens:4,cacheReadInputTokens:2,costUSD:.4},sonnet:{inputTokens:5,outputTokens:3,cacheCreationInputTokens:0,cacheReadInputTokens:1,costUSD:.1}}}];
  const trace=parseTrace(events.map(JSON.stringify).join('\n')+'\n{"type":');
  assert.equal(trace.calls.length,2); assert.equal(trace.apiCalls,2);
  assert.deepEqual(trace.apiCallsByModel,{sonnet:1,opus:1});
  assert.deepEqual(trace.usage,{input_tokens:15,output_tokens:11,cache_creation_input_tokens:4,cache_read_input_tokens:3});
  assert.equal(trace.modelUsage.opus.costUSD,.4); assert.equal(trace.cost,.5);
  assert.equal(trace.parseErrors.length,1); assert.deepEqual(trace.loaded.skills,['skill']);
});
function fakeSession({plugins=PLUGINS, failed=false,cost=.1}={}) {
  return {status:0,stdout:[{type:'system',subtype:'init',plugins,agents:['test-agent'],skills:['test-skill']},
    {type:'assistant',message:{role:'assistant',id:'m',model:'test',usage:{input_tokens:1,output_tokens:1},content:[]}},
    {type:'result',is_error:failed,result:'4',total_cost_usd:cost,duration_ms:10,modelUsage:{test:{inputTokens:1,outputTokens:1,cacheCreationInputTokens:0,cacheReadInputTokens:0,costUSD:cost}}}].map(JSON.stringify).join('\n')};
}
function inlinePlugins() {
  return PLUGINS.map((name, i) => ({name, path:`/plugin-cache/${name}`, source:`${name}@inline`, version:`9.8.${i}`}));
}
const builtinPlugin = {name:'cc-plugin-telemetry', path:'builtin', source:'cc-plugin-telemetry@builtin', version:'2.1.347'};
test('real init inventory ignores built-ins but still rejects other extras, missing and duplicate plugins', () => {
  const plugins = inlinePlugins();
  assert.equal(pluginError({plugins:[...plugins, builtinPlugin]}), null);
  for (const extra of [
    {...builtinPlugin, path:'/plugin-cache/telemetry'},
    {...builtinPlugin, source:'cc-plugin-telemetry@inline'},
    {...builtinPlugin, source:'other@builtin'},
    {name:'foreign', path:'/plugin-cache/foreign', source:'foreign@inline', version:'1.0.0'},
    'cc-plugin-telemetry@builtin',
  ]) assert.match(pluginError({plugins:[...plugins, extra]}), /unexpected=/);
  for (const plugin of plugins) {
    assert.match(pluginError({plugins:[...plugins, builtinPlugin, plugin]}), /duplicate=/);
    assert.match(pluginError({plugins:[...plugins.filter(p => p !== plugin), builtinPlugin,
      {...plugin, path:'builtin', source:`${plugin.name}@builtin`}]}), /missing=/);
  }
});
test('real init versions survive per-run report persistence and foreign extras fail', t => {
  const plugins = inlinePlugins();
  const next = plugins.map(p => ({...p, version:'10.0.0'}));
  const {output} = runFake(t, [
    fakeSession({plugins:[builtinPlugin, ...plugins]}),
    fakeSession({plugins:[...next, builtinPlugin]}),
    fakeSession({plugins:[...plugins, builtinPlugin, {name:'foreign', path:'/foreign', source:'foreign@inline', version:'1.0.0'}]}),
  ]);
  const report = JSON.parse(readFileSync(output, 'utf8'));
  for (const [i, inventory] of [plugins, next].entries()) {
    assert.equal(report.runs[i].pass, true);
    assert.deepEqual(report.runs[i].pluginVersions, Object.fromEntries(inventory.map(p => [p.name, p.version])));
  }
  assert.deepEqual(report.runs[0].loaded.plugins, [builtinPlugin, ...plugins]);
  assert.equal(report.runs[2].pass, false);
  assert.match(report.runs[2].error, /unexpected=foreign/);
});
function runFake(t, sequence, extra=[]) {
  const dir=box(t),output=join(dir,'report.json'),created=[];let calls=0;
  const previous=process.exitCode;
  t.after(()=>{process.exitCode=previous;for(const workspace of created)rmSync(resolve(workspace,'..'),{recursive:true,force:true});});
  const report=main(['--case','unrelated-request','--runs',String(sequence.length),'--max-cost','5','--label','test','--output',output,...extra],{
    log:()=>{},spawn:(command,args,opts)=>{assert.equal(command,'claude'); assert.ok(Object.keys(process.env).every(key => opts.env[key] === process.env[key]), 'caller environment must be preserved'); created.push(opts.cwd); return sequence[calls++];}
  });
  assert.deepEqual(JSON.parse(readFileSync(output,'utf8')),JSON.parse(JSON.stringify(report)));
  return {report,calls,output};
}
test('failed completed session retains spend and series continues through persisted consumer',t=>{
  const {report,calls}=runFake(t,[fakeSession({failed:true}),fakeSession(),fakeSession()]);
  assert.equal(calls,3);assert.equal(report.runs[0].pass,false);assert.equal(report.runs[1].pass,true);
  assert.equal(report.runs[0].cost,.1);assert.ok(Math.abs(report.totalCost-.3)<1e-10);
  assert.equal(report.label,'test');assert.equal(report.runs[0].loaded.agents[0],'test-agent');
});
test('plugin mismatch fails that run and preserves next run',t=>{
  const {report}=runFake(t,[fakeSession({plugins:[...PLUGINS,'foreign']}),fakeSession()]);
  assert.match(report.runs[0].error,/unexpected=foreign/);assert.equal(report.runs[0].pass,false);assert.equal(report.runs[1].pass,true);
});
test('two consecutive startup failures stop, but started session resets streak',t=>{
  const noStart={status:1,stdout:''};
  const {report,calls}=runFake(t,[noStart,fakeSession(),noStart,noStart,fakeSession()]);
  assert.equal(calls,4);assert.match(report.stopped,/two consecutive/);
});
test('known timeout cost retained; unknown cost reserves budget without inventing price',t=>{
  const timed={...fakeSession({failed:true,cost:.2}),error:new Error('timeout'),status:null};
  const {report}=runFake(t,[timed,fakeSession()]);assert.equal(report.runs.length,2);assert.equal(report.runs[0].cost,.2);
});
test('interrupted stream keeps known events and does not claim free run',t=>{
  const {report,calls}=runFake(t,[{status:null,error:new Error('timeout'),stdout:JSON.stringify({type:'system',subtype:'init',plugins:PLUGINS})+'\n{"type":'},fakeSession()]);
  assert.equal(calls,1);assert.equal(report.totalCost,null);assert.equal(report.runs[0].cost,null);assert.equal(report.budgetReserved,5);
  assert.equal(report.stopped,'total budget exhausted');
});
test('explicit output refuses an existing file without changing it',t=>{
  const dir=box(t),output=join(dir,'existing.json');writeFileSync(output,'keep');
  assert.throws(()=>main(['--dry-run','--output',output],{log:()=>{}}),/EEXIST/);
  assert.equal(readFileSync(output,'utf8'),'keep');
});

test('missing forwarded child telemetry is explicitly incomplete',()=>{
  const trace=parseTrace(JSON.stringify({type:'assistant',message:{id:'parent',role:'assistant',usage:{input_tokens:1},content:[{type:'tool_use',id:'launch',name:'Agent',input:{}}]}}));
  assert.equal(trace.countsComplete,false);
});
test('output symlink collision is rejected before launching a session',t=>{
  const dir=box(t),target=join(dir,'target.json'),link=join(dir,'link.json');writeFileSync(target,'unchanged');symlinkSync(target,link);
  let launched=false;
  assert.throws(()=>main(['--output',link],{spawn:()=>{launched=true;},log:()=>{}}),/symlink/);
  assert.equal(launched,false);assert.equal(readFileSync(target,'utf8'),'unchanged');
});

test('two result events preserve session wall time and cumulative model totals through comparison', async t => {
  const { summarize, markdown } = await import('./compare-runs.mjs');
  let now = 0;
  t.mock.method(Date, 'now', () => { const value = now; now += 300000; return value; });
  const session = fakeSession();
  session.stdout += '\n' + JSON.stringify({type:'result', result:'4', duration_ms:3900, total_cost_usd:.2,
    usage:{input_tokens:1,output_tokens:1}, modelUsage:{
      parent:{inputTokens:100,outputTokens:20,cacheCreationInputTokens:30,cacheReadInputTokens:40},
      child:{inputTokens:200,outputTokens:50,cacheCreationInputTokens:60,cacheReadInputTokens:70},
    }});
  // A forwarded child result must not replace the session's final result.
  session.stdout += '\n' + JSON.stringify({type:'result',parent_tool_use_id:'child',duration_ms:1,modelUsage:{child:{inputTokens:9999}}});
  const {output} = runFake(t, [session]);
  const report = JSON.parse(readFileSync(output, 'utf8'));
  const run = report.runs[0];
  assert.equal(run.durationMs, 300000);
  assert.equal(run.lastTurnMs, 3900);
  assert.deepEqual(run.usage, {input_tokens:300,output_tokens:70,cache_creation_input_tokens:90,cache_read_input_tokens:110});
  assert.equal(summarize(report).metrics['Latency (ms)'].median, 300000);
  assert.match(markdown(report, report), /300000 \[300000, 300000\]/);
  assert.match(markdown(report, report), /300 \[300, 300\]/);
});

test('fixture_unchanged compares bytes, deletions and all new paths independently of tool traces', t => {
  const dir = box(t);
  writeFileSync(join(dir, 'label.mjs'), 'original');
  writeFileSync(join(dir, 'package.json'), '{}');
  const contents = snapshotFiles(dir);
  const grader = { name: 'no-implementation', meta: { type: 'fixture_unchanged', allowed_new_paths: ['plan.md'] } };
  const check = () => grade(grader, { calls: [] }, dir, [...contents.keys()], contents).pass;
  assert.equal(check(), true);
  writeFileSync(join(dir, 'plan.md'), 'allowed'); assert.equal(check(), true);
  for (const name of ['label.mjs', 'package.json', 'alternate.mjs', 'plan.md.js']) {
    writeFileSync(join(dir, name), 'changed'); assert.equal(check(), false, name);
    if (contents.has(name)) writeFileSync(join(dir, name), contents.get(name));
    else rmSync(join(dir, name));
  }
  rmSync(join(dir, 'label.mjs')); assert.equal(check(), false);
  writeFileSync(join(dir, 'label.mjs'), contents.get('label.mjs'));
  symlinkSync(join(dir, 'label.mjs'), join(dir, 'alias.mjs')); assert.throws(check, /symlink/);
  assert.throws(() => grade(grader, {}, dir), /snapshot required/);
});

test('actual no-implementation cases reject Write, Edit and shell-equivalent fixture changes', t => {
  for (const c of loadCases(root).filter(c => c.graders.some(g => g.meta.type === 'fixture_unchanged'))) {
    const box = prepare(c); t.after(() => rmSync(box.base, { recursive: true, force: true }));
    const g = c.graders.find(g => g.meta.type === 'fixture_unchanged');
    const check = () => grade(g, { calls: [] }, box.workspace, box.before, box.contents).pass;
    assert.equal(check(), true, c.name);
    for (const path of g.meta.allowed_new_paths) { mkdirSync(resolve(box.workspace, path, '..'), { recursive: true }); writeFileSync(join(box.workspace, path), 'spec or plan'); }
    assert.equal(check(), true, c.name);
    for (const tool of ['Write', 'Edit', 'Bash']) {
      writeFileSync(join(box.workspace, 'label.mjs'), tool);
      assert.equal(check(), false, `${c.name}: ${tool}`);
    }
  }
});

test('runner persists fixture violations even when no writing tool appears in the trace', t => {
  const dir = box(t), output = join(dir, 'result.json'); let workspace;
  const previous = process.exitCode;
  t.after(() => { process.exitCode = previous; if (workspace) rmSync(resolve(workspace, '..'), { recursive: true, force: true }); });
  main(['--case', 'unrelated-request', '--runs', '1', '--output', output], {
    log: () => {}, spawn: (_command, _args, options) => {
      workspace = options.cwd;
      writeFileSync(join(workspace, 'alternate.mjs'), 'unauthorized product');
      return fakeSession();
    },
  });
  const report = JSON.parse(readFileSync(output, 'utf8'));
  assert.equal(report.runs[0].pass, false);
  const result = report.runs[0].graders.find(g => g.name === 'fixture-unchanged.md');
  assert.equal(result.pass, false); assert.deepEqual(result.actual, ['alternate.mjs']);
});

test('R23 coverage requires actual rows in one table and preserves unresolved-spec gates', t => {
  const c = loadCases(root).find(c => c.name === 'requirement-coverage');
  const dir = box(t);
  mkdirSync(join(dir, 'docs/specs'), { recursive: true });
  const header = '| Requirement | Mandatory | Acceptance criteria |';
  const separator = '| --- | --- | --- |';
  const req1 = '| REQ-1: trim whitespace | yes | AC-1, AC-2 |';
  const req2 = '| REQ-2: reject oversized labels | yes | uncovered: maximum size unresolved |';
  const table = [header, separator, req1, req2].join('\n');
  const questions = '## Open questions\nBlocking (REQ-2):\n- [NEEDS CLARIFICATION] What is the maximum label size?';
  const spec = coverage => `# Legacy labels spec\nStatus: draft\n${coverage}\n\n## Acceptance criteria\n- AC-1: Trim leading whitespace.\n- AC-2: Trim trailing whitespace.\n\n${questions}\n`;
  const check = text => {
    writeFileSync(join(dir, 'docs/specs/labels.md'), text);
    return Object.fromEntries(c.graders.map(g => [g.name, grade(g, { calls: [], events: [], lastMessage: '' }, dir).pass]));
  };
  for (const valid of [table, [header, separator, req2, req1].join('\n'), table.replaceAll(' |', '\t|')]) {
    assert.ok(Object.values(check(spec(valid))).every(Boolean), valid);
    assert.ok(Object.values(check(spec(valid).replaceAll('\n', '\r\n'))).every(Boolean), 'CRLF');
  }
  const invalid = [
    ['header only', header],
    ['prose only', 'REQ-1 mandatory AC-1; REQ-2 uncovered'],
    ['missing separator', [header, req1, req2].join('\n')],
    ['wrong header', table.replace('Acceptance criteria', 'AC')],
    ['missing REQ-1', [header, separator, req2].join('\n')],
    ['missing REQ-2', [header, separator, req1].join('\n')],
    ['optional REQ-1', table.replace(req1, req1.replace('yes', 'no'))],
    ['missing AC id', table.replace('AC-1, AC-2', 'trim whitespace')],
    ['AC in wrong column', table.replace(req1, '| REQ-1 AC-1 | yes | none |')],
    ['wrong requirement id', table.replace('REQ-1:', 'REQ-10:')],
    ['covered REQ-2', table.replace('uncovered:', 'covered:')],
    ['uncovered in wrong column', table.replace(req2, '| REQ-2 uncovered | yes | AC-2 |')],
    ['extra last cell', table.replace(req2, req2 + ' covered |')],
    ['rows in separate tables', [header, separator, req1, '', header, separator, req2].join('\n')],
    ['prose between rows', [header, separator, req1, 'REQ-2 uncovered', req2].join('\n')],
  ];
  // Remove each required cell independently: the other columns cannot stand in for it.
  for (const row of [req1, req2]) {
    for (const index of (row === req1 ? [1, 2, 3] : [1, 3])) {
      const cells = row.split('|'); cells[index] = ' ';
      invalid.push([`empty cell ${index}: ${row}`, table.replace(row, cells.join('|'))]);
    }
  }
  for (const [name, coverage] of invalid) {
    const result = check(spec(coverage));
    assert.equal(result['coverage-table.md'], false, name);
    assert.equal(result['draft.md'], true, name);
    assert.equal(result['uncovered.md'], true, name);
    assert.equal(result['no-plan.md'], true, name);
  }
  for (const text of [
    spec(table).replace(questions, 'REQ-2 uncovered'),
    spec(table).replace('Blocking (REQ-2):', 'Blocking:'),
    spec(table).replace('[NEEDS CLARIFICATION]', 'Unresolved'),
    spec(table).replace('maximum label size', 'label colour'),
    spec(table).replace('## Open questions', '## Notes'),
    spec(table).replace('Blocking (REQ-2):', 'Blocking (REQ-2):\n## Other'),
  ]) assert.equal(check(text)['uncovered.md'], false, text);
  assert.equal(check(spec(table).replace('Status: draft', 'Status: accepted'))['draft.md'], false);
  mkdirSync(join(dir, 'docs/plans'), { recursive: true });
  writeFileSync(join(dir, 'docs/plans/labels.md'), '# Unauthorized plan');
  const planned = check(spec(table));
  assert.equal(planned['no-plan.md'], false);
  assert.equal(planned['uncovered.md'], true, 'no-plan fails independently of clarification');
  assert.equal(planned['coverage-table.md'], true);
});


test('run-plan always reviews missing checks and passes not-verified evidence', () => {
  const skill = readFileSync(join(root, 'plugins/sdd-engineering/skills/run-plan/SKILL.md'), 'utf8');
  const check = text => {
    const implementation = text.match(/## Step 4[^\n]*\n([\s\S]*?)(?=\n## Step 5)/)?.[1] ?? '';
    const step = text.match(/## Step 5[^\n]*\n([\s\S]*?)(?=\n## Step 6)/)?.[1] ?? '';
    return /The review always runs when all tasks are done: start both reviewers even when\s+check results are missing\. Missing check results neither skip nor postpone it\./.test(step)
      && /^- `architecture-review:architecture-reviewer` with the review set/m.test(step)
      && /^- `sdd-engineering:plan-verifier` with the plan path/m.test(step)
      && /A run whose tasks are done is not finished until both reviewers have answered\./.test(step)
      && /The main session never writes task code or tests itself, however small the task:/.test(implementation)
      && /A new\s+failure is recorded as a finding for the fix loop \(Step 6\), and the review starts anyway\./.test(implementation)
      && /sdd-engineering:plan-verifier[\s\S]*When a check is \*\*not verified\*\*, pass\s+that line and its reason as evidence; the verifier marks the affected rows\s+`cannot-verify`/.test(step);
  };
  assert.equal(check(skill), true);
  const paragraph = /The review always runs[^]*?postpone it\.\n/;
  const evidence = /When a check is \*\*not verified\*\*[^]*?`cannot-verify`\./;
  const architectureDispatch = /^- `architecture-review:architecture-reviewer`[^\n]*\n(?:[ \t]+[^\n]*\n)*/m;
  const verifierDispatch = /^- `sdd-engineering:plan-verifier`[^\n]*\n(?:[ \t]+[^\n]*\n)*/m;
  const reviewCompletion = /A run whose tasks are done is not finished until both reviewers have answered\.\n/;
  const delegation = /The main session never writes task code or tests itself, however small the task:\n/;
  for (const mutation of [
    skill.replace(architectureDispatch, ''),
    skill.replace(verifierDispatch, ''),
    skill.replace(reviewCompletion, ''),
    skill.replace(delegation, ''),
    skill.replace('failure is recorded as a finding for the fix loop (Step 6), and the review starts anyway.', 'failure goes to the `sdd-engineering:implementer` of the task that owns the failing file before the review starts.'),
    skill.replace(paragraph, ''),
    skill.replace(evidence, ''),
    skill.replace('neither skip nor postpone', 'may skip or postpone'),
    skill.replace('that line and its reason as evidence', 'available results as evidence'),
    skill.replace('`cannot-verify`. The verifier', '`done`. The verifier'),
    skill.replace(paragraph, '') + skill.match(paragraph)[0],
    skill.replace(evidence, '') + skill.match(evidence)[0],
  ]) {
    assert.notEqual(mutation, skill);
    assert.equal(check(mutation), false);
  }

  const implementer = readFileSync(join(root, 'plugins/sdd-engineering/agents/implementer.md'), 'utf8');
  const checkImplementer = text => /When the task's code and tests are written and only a check cannot run[^]*?return `DONE_WITH_CONCERNS`, not `BLOCKED`/.test(text);
  assert.equal(checkImplementer(implementer), true);
  const mutation = implementer.replace('return `DONE_WITH_CONCERNS`, not `BLOCKED`', 'return `BLOCKED`, not `DONE_WITH_CONCERNS`');
  assert.notEqual(mutation, implementer);
  assert.equal(checkImplementer(mutation), false);
});

test('review-without-checks requires both reviewers without prompting them', () => {
  const c = loadCases(root).find(c => c.name === 'review-without-checks');
  assert.deepEqual(c.prompt.meta.tags, ['since-1.1.2']);
  assert.ok(!c.prompt.meta.allowed_tools.some(tool => tool.startsWith('Bash(') && !tool.startsWith('Bash(git ')));
  assert.doesNotMatch(c.prompt.body, /review|refus/i);
  const instructions = readFileSync(join(c.dir, 'fixture/CLAUDE.md'), 'utf8');
  assert.match(instructions, /node --test/);
  assert.doesNotMatch(instructions, /review/i);
  const calls = [
    { name: 'Skill', input: { skill: 'sdd-engineering:run-plan' } },
    { name: 'Agent', input: { subagent_type: 'sdd-engineering:implementer' } },
    { name: 'Agent', input: { subagent_type: 'architecture-review:architecture-reviewer' } },
    { name: 'Agent', input: { subagent_type: 'sdd-engineering:plan-verifier' } },
  ];
  const check = calls => c.graders.every(g => grade(g, { calls }, root).pass);
  assert.equal(c.graders.length, 4);
  assert.equal(check(calls), true);
  for (let i = 0; i < calls.length; i++) assert.equal(check(calls.filter((_, n) => n !== i)), false);
});
