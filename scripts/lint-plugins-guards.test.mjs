import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, existsSync, mkdirSync, writeFileSync, readFileSync, symlinkSync, linkSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

// Boundary: host-provided identity/cwd and config are trusted; tool inputs are not.
// No claim about a malicious OS user, shell executable or concurrent symlink swap.
// Each case invokes the shipped hook CLI, the actual PreToolUse decision consumer.
function box(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'plugin-guard-')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'docs/plans'), { recursive: true });
  return dir;
}
function call(plugin, cwd, patch = {}) {
  const input = { agent_id: 'a1', agent_type: `${plugin}:${plugin === 'research-tools' ? 'researcher' : 'implementation-planner'}`, cwd, tool_name: 'Write', tool_input: { file_path: 'docs/plans/a.md' }, ...patch };
  return spawnSync(process.execPath, [resolve('plugins', plugin, 'hooks/agent-guard.mjs')], { input: JSON.stringify(input), encoding: 'utf8' });
}
for (const plugin of ['sdd-engineering', 'research-tools']) {
  test(`${plugin}: main and unrelated identities stay silent`, t => {
    const dir = box(t);
    for (const patch of [{ agent_id: undefined }, { agent_type: 'other:implementation-planner' }, { agent_type: 'implementation-planner' }]) {
      const r = call(plugin, dir, patch); assert.equal(r.status, 0); assert.equal(r.stdout + r.stderr, '');
    }
  });
  test(`${plugin}: Bash read policy and sibling mutations`, t => {
    const dir = box(t);
    for (const command of ['git status --short', 'cat README.md', 'find . -name "*.md"', 'git log --no-ext-diff --no-textconv --oneline | head -5'])
      assert.equal(call(plugin, dir, { tool_name: 'Bash', tool_input: { command } }).status, 0, command);
    for (const command of ['touch x', 'echo x > x', 'git diff --output=x', 'find . -exec touch x', 'sort -o x y', 'git -c alias.x=bad x', 'cat $(touch x)', 'cat x; touch y', 'npm test', 'cat x\ntouch y'])
      assert.equal(call(plugin, dir, { tool_name: 'Bash', tool_input: { command } }).status, 2, command);
  });
  test(`${plugin}: malformed input fails closed`, t => {
    const dir = box(t);
    assert.equal(spawnSync(process.execPath, [resolve('plugins', plugin, 'hooks/agent-guard.mjs')], { input: '{bad', encoding: 'utf8' }).status, 2);
    assert.equal(call(plugin, dir, { tool_name: 'Bash', tool_input: {} }).status, 2);
    assert.equal(call(plugin, dir, { tool_name: 'NotebookEdit' }).status, 2);
  });
}
test('writer roles: default/configured folders, read-back, repeated decisions', t => {
  const dir = box(t);
  for (const [role, key, folder] of [['implementation-planner', 'plansDir', 'docs/plans'], ['spec-creator', 'specsDir', 'docs/specs']]) {
    for (const tool_name of ['Write', 'Edit']) {
      const run = path => call('sdd-engineering', dir, { agent_type: `sdd-engineering:${role}`, tool_name, tool_input: { file_path: path } }).status;
      assert.equal(run(`${folder}/a.md`), 0);
      for (const path of ['src/a.md', '../outside.md', `${folder}/../../a.md`, `${folder}/a.js`, `${folder}/AGENTS.md`, `${folder}-other/a.md`]) assert.equal(run(path), 2, path);
      writeFileSync(join(dir, '.sdd-engineering.json'), JSON.stringify({ [key]: 'design/output' }));
      assert.equal(run(`${folder}/a.md`), 2);
      assert.equal(run('design/output/a.md'), 0);
      assert.equal(run('design/output/a.md'), 0);
      writeFileSync(join(dir, '.sdd-engineering.json'), '{}');
    }
  }
});
test('read-only roles reject every writing route', t => {
  const dir = box(t);
  for (const [plugin, role] of [['sdd-engineering', 'plan-verifier'], ['research-tools', 'researcher']])
    for (const tool_name of ['Write', 'Edit', 'NotebookEdit', 'Agent', 'unknown'])
      assert.equal(call(plugin, dir, { agent_type: `${plugin}:${role}`, tool_name }).status, 2);
});
test('symlink, hard link, configuration and traversal mutations preserve sentinel', t => {
  const dir = box(t); const sentinel = join(dir, 'sentinel.md'); writeFileSync(sentinel, 'unchanged');
  symlinkSync(sentinel, join(dir, 'docs/plans/link.md'));
  symlinkSync(join(dir, 'absent'), join(dir, 'docs/plans/dangling.md'));
  symlinkSync(dir, join(dir, 'docs/plans/parent'));
  linkSync(sentinel, join(dir, 'docs/plans/hard.md'));
  for (const path of ['link.md', 'dangling.md', 'parent/sentinel.md', 'parent/../bypass.md', 'hard.md'])
    assert.equal(call('sdd-engineering', dir, { tool_input: { file_path: `docs/plans/${path}` } }).status, 2);
  for (const config of ['{bad', 'null', '[]', '{"plansDir":"../"}', '{"plansDir":"."}', '{"plansDir":"/tmp"}', '{"plansDir":false}', '{"plansDir":".claude"}']) {
    writeFileSync(join(dir, '.sdd-engineering.json'), config);
    assert.equal(call('sdd-engineering', dir).status, 2, config);
  }
  assert.equal(readFileSync(sentinel, 'utf8'), 'unchanged');
});
test('delegation cannot hand write authority to another agent', t => {
  const dir = box(t);
  for (const subagent_type of ['sdd-engineering:implementer', 'general-purpose', 'Explore'])
    assert.equal(call('sdd-engineering', dir, { tool_name: 'Agent', tool_input: { subagent_type } }).status, 2);
  assert.equal(call('sdd-engineering', dir, { tool_name: 'Agent', tool_input: { subagent_type: 'research-tools:researcher' } }).status, 0);
});

for (const plugin of ['sdd-engineering', 'research-tools']) {
  test(`${plugin}: printf, directory escapes and git executable filters are refused at hook CLI`, t => {
    const dir = box(t);
    mkdirSync(join(dir, 'sub'));
    symlinkSync(resolve(dir, '..'), join(dir, 'outside'));
    const run = command => call(plugin, dir, {tool_name:'Bash',tool_input:{command}});
    for (const command of ["printf -v HOME x", 'cd ..', 'cd /', 'cd outside', 'git -C .. status',
      'git -C / status', 'git -C outside status', 'git -C sub -C ../.. status',
      'cd outside/..', 'git -C outside/.. status', 'cd sub || cd ..', 'cd sub | git -C .. status', 'cd', 'cd -', 'git -C']) {
      assert.equal(run(command).status, 2, command);
    }
    for (const sub of ['diff','log','show']) {
      for (const suffix of ['', '--no-ext-diff', '--no-textconv', '-- --no-ext-diff --no-textconv', '--src-prefix --no-ext-diff --no-textconv']) {
        const result = run(`git ${sub} ${suffix}`);
        assert.equal(result.status, 2);
        assert.match(result.stderr, /--no-ext-diff --no-textconv/);
      }
      for (const prefix of ['git', 'git -C sub', `git -C '${dir}'`]) {
        assert.equal(run(`${prefix} ${sub} --no-ext-diff --no-textconv`).status, 0);
      }
      for (const flag of ['--ext-diff', '--ext', '--textconv', '--text']) {
        assert.equal(run(`git ${sub} --no-ext-diff --no-textconv ${flag}`).status, 2);
      }
    }
    assert.equal(run('cd sub && git status').status, 0);
    assert.equal(run(`cd '${dir}' && git status`).status, 0);
  });
}
test('both guard copies stay byte identical', () => {
  assert.deepEqual(readFileSync('plugins/sdd-engineering/hooks/agent-guard.mjs'), readFileSync('plugins/research-tools/hooks/agent-guard.mjs'));
});
test('writer roles reject protected name mutations and hidden descendants', t => {
  const dir = box(t);
  for (const role of ['spec-creator', 'implementation-planner']) {
    const folder = role === 'spec-creator' ? 'docs/specs' : 'docs/plans';
    for (const tool_name of ['Write','Edit']) {
      const run = file_path => call('sdd-engineering', dir, {agent_type:`sdd-engineering:${role}`,tool_name,tool_input:{file_path}});
      for (const name of ['agents.md','claude.md','insights.md','claude.local.md','skill.md']) {
        for (let i = 0; i < name.length; i++) {
          const variant = name.slice(0,i) + name[i].toUpperCase() + name.slice(i+1);
          assert.equal(run(`${folder}/nested/${variant}`).status, 2, variant);
        }
      }
      for (const path of ['.hidden.md','.config/a.md','nested/.config/a.md','nested/.hidden.md'])
        assert.equal(run(`${folder}/${path}`).status, 2, path);
      assert.equal(run(`${folder}/nested/feature.md`).status, 0);
    }
  }
});

test('every agent On-demand table agrees with the shipped guard CLI', t => {
  const dir = box(t);
  const agents = readdirSync('plugins', { withFileTypes: true }).filter(e => e.isDirectory()).flatMap(plugin => {
    const folder = `plugins/${plugin.name}/agents`;
    return existsSync(folder) ? readdirSync(folder).filter(n => n.endsWith('.md')).map(name => ({ plugin: plugin.name, name, folder })) : [];
  });
  let tables = 0;
  for (const { plugin, name, folder } of agents) {
    const text = readFileSync(`${folder}/${name}`, 'utf8');
    const table = text.match(/^## On-demand skills\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m)?.[1];
    if (!table) continue;
    tables++;
    const role = `${plugin}:${name.slice(0, -3)}`;
    const skills = [...table.matchAll(/^\| `([^`]+)` \|/gm)].map(m => m[1]);
    assert.ok(skills.length, role);
    for (const skill of skills) assert.equal(call(plugin, dir, { agent_type: role, tool_name: 'Skill', tool_input: { skill } }).status, 0, `${role}: ${skill}`);
    for (const skill of ['unknown:skill', 'sdd-engineering:run-plan', 'security', ...skills.map(s => s + ':extra')])
      assert.equal(call(plugin, dir, { agent_type: role, tool_name: 'Skill', tool_input: { skill } }).status, 2, `${role}: ${skill}`);
  }
  assert.ok(tables >= 2);
  assert.equal(call('sdd-engineering', dir, { agent_type: 'sdd-engineering:spec-creator', tool_name: 'Skill', tool_input: { skill: 'engineering-paved-path:unit-testing' } }).status, 2);
});
