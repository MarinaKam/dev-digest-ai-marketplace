#!/usr/bin/env node
// Shared guard: the Bash policy is adapted from agent-bash-guard.mjs (see NOTICE).
// Trusted: host agent identity, cwd and repository configuration. Not an OS sandbox.
import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, relative, dirname, basename, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const block = (reason) => { throw new Error(reason); };
const SAFE_REDIRECTS = new Set(['2>&1', '2>/dev/null', '>/dev/null']);
const FORBIDDEN_CHARS = /[$`<>()\\;\n\r]/;

// No command here takes an output-file operand (uniq does, so it is out) or
// can start another program through an option that the lists below miss (rg
// has --pre and --hostname-bin, so it is out; use grep).
const READ_COMMANDS = new Set([
  'ls', 'cat', 'head', 'tail', 'wc', 'pwd', 'echo', 'cut', 'tr',
  'diff', 'basename', 'dirname', 'realpath', 'stat', 'du', 'grep',
  'find', 'sort', 'jq', 'cd', 'git', 'true',
]);
// Characters the shell expands outside quotes (brace, glob, tilde): refused
// unquoted so the word checked here is the word bash runs.
const UNQUOTED_EXPANSION = new Set(['{', '}', '[', ']', '*', '?', '~']);
const GIT_SUBCOMMANDS = new Set([
  'log', 'show', 'blame', 'diff', 'grep', 'status', 'rev-parse', 'ls-files',
  'merge-base', 'cat-file', 'shortlog', 'describe',
]);
/**
 * Options that make an otherwise read-only command write files or run a program.
 * `short`: letters refused anywhere in a short-option cluster (`-ro` holds `o`).
 * `long`: long options refused under any abbreviation git-style parsers accept
 * (`--outp` means `--output`). `words`: exact single-dash words (find).
 */
const FORBIDDEN_OPTIONS = {
  git: { short: 'O', long: ['--output', '--open-files-in-pager', '--ext-diff', '--textconv'] },
  find: { words: ['-exec', '-execdir', '-ok', '-okdir', '-delete', '-fprint', '-fprint0', '-fprintf', '-fls'] },
  sort: { short: 'o', long: ['--output', '--compress-program'] },
};

/** The forbidden option `arg` stands for, or undefined. */
function forbiddenOption(cmd, arg) {
  const rule = FORBIDDEN_OPTIONS[cmd];
  if (!rule) return undefined;
  if (rule.words?.includes(arg)) return arg;
  if (arg.startsWith('--')) {
    const name = arg.split('=')[0];
    if (name.length < 3) return undefined;
    // An abbreviation (`--outp` → `--output`) or an extension of a denied
    // option (`--outputFile.json`, `--coverage.reportsDirectory`, `--write-all`).
    return rule.long?.find((opt) => opt.startsWith(name) || name.startsWith(opt));
  }
  if (arg.startsWith('-') && rule.short) {
    const letter = [...arg.slice(1)].find((ch) => rule.short.includes(ch));
    return letter ? `-${letter}` : undefined;
  }
  return undefined;
}

/** Splits on whitespace and the operators && || |, honouring '…' and "…". */
function tokenize(command) {
  const segments = [[]];
  let word = '';
  let inWord = false;
  let quote = null;
  const endWord = () => {
    if (inWord) segments[segments.length - 1].push(word);
    word = '';
    inWord = false;
  };
  for (let i = 0; i < command.length; i += 1) {
    const c = command[i];
    if (quote) {
      if (c === quote) quote = null;
      else word += c;
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      inWord = true;
      continue;
    }
    if (c === ' ' || c === '\t') {
      endWord();
      continue;
    }
    const two = command.slice(i, i + 2);
    if (two === '&&' || two === '||') {
      endWord();
      segments.push([]);
      i += 1;
      continue;
    }
    if (c === '|') {
      endWord();
      segments.push([]);
      continue;
    }
    if (c === '&') block('a background `&` is not allowed.');
    if (UNQUOTED_EXPANSION.has(c)) {
      block(`unquoted \`${c}\` is expanded by the shell; quote the word or drop it.`);
    }
    word += c;
    inWord = true;
  }
  if (quote) block('unbalanced quote; command refused.');
  endWord();
  return segments;
}

function checkSegment(words, allowed, root, cwd) {
  if (words.length === 0) block('empty command segment; command refused.');
  const [cmd, ...args] = words;
  if (!allowed.has(cmd)) block(`\`${cmd}\` is not an allowed command for this agent.`);

  for (const arg of args) {
    const bad = forbiddenOption(cmd, arg);
    if (bad) block(`\`${cmd} ${arg}\` (${bad}) can write files or run another program; command refused.`);
  }

  if (cmd === 'cd') {
    if (args.length !== 1 || args[0].startsWith('-')) block('cd requires one repository-local directory');
    cwd = realpathSync.native(isAbsolute(args[0]) ? args[0] : cwd + sep + args[0]);
    if (cwd !== root && !inside(root, cwd)) block('cd target outside repository root');
  }
  if (cmd === 'git') {
    let i = 0;
    while (i < args.length && args[i].startsWith('-')) {
      if (args[i] !== '-C') block(`git option \`${args[i]}\` before the subcommand is not allowed.`);
      if (!args[i + 1]) block('git -C requires a repository-local directory');
      cwd = realpathSync.native(isAbsolute(args[i + 1]) ? args[i + 1] : cwd + sep + args[i + 1]);
      if (cwd !== root && !inside(root, cwd)) block('git -C target outside repository root');
      i += 2; // -C <dir>
    }
    const sub = args[i];
    if (!GIT_SUBCOMMANDS.has(sub)) block(`\`git ${sub ?? ''}\` is not a read-only git command.`);
    // Leading flags cannot be swallowed as another option's value or a pathspec.
    const options = args.slice(i + 1, i + 3);
    if (['diff', 'log', 'show'].includes(sub) &&
        !['--no-ext-diff', '--no-textconv'].every(flag => options.includes(flag))) {
      block('git diff, log and show require --no-ext-diff --no-textconv; put both flags immediately after the subcommand');
    }
  }
  return cmd === 'cd' ? cwd : undefined;
}

function checkBash(command, repository) {
  if (typeof command !== 'string' || !command.trim()) block('missing Bash command');
  const stripped = command.split(/[ \t]+/).filter(w => !SAFE_REDIRECTS.has(w)).join(' ');
  if (FORBIDDEN_CHARS.test(stripped)) block('only simple read-only shell commands are allowed');
  if (typeof repository !== 'string' || !isAbsolute(repository)) block('absolute repository cwd required');
  const root = realpathSync(repository);
  const directories = new Set([root]);
  for (const segment of tokenize(stripped)) {
    // Pipelines and conditional lists may leave cwd unchanged. Check both states.
    for (const cwd of [...directories]) {
      const next = checkSegment(segment, READ_COMMANDS, root, cwd);
      if (next) directories.add(next);
    }
  }
}

function inside(base, path) {
  const rel = relative(base, path);
  return rel !== '' && !rel.startsWith('..' + sep) && rel !== '..' && !isAbsolute(rel);
}
function noSymlinks(root, path) {
  if (path !== root && !inside(root, path)) block('path escapes repository');
  let current = root;
  for (const part of relative(root, path).split(sep).filter(Boolean)) {
    current = resolve(current, part);
    try {
      const stat = lstatSync(current);
      if (stat.isSymbolicLink()) block('symlink path refused');
      if (current !== path && !stat.isDirectory()) block('parent is not a directory');
      if (current === path && stat.isFile() && stat.nlink > 1) block('hard-linked file refused');
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}

export function decide(input, plugin) {
  const roles = plugin === 'sdd-engineering'
    ? new Set(['sdd-engineering:spec-creator', 'sdd-engineering:implementation-planner', 'sdd-engineering:plan-verifier'])
    : plugin === 'research-tools' ? new Set(['research-tools:researcher']) : new Set();
  // Do not inspect or reject calls outside this plugin's own subagents.
  if (!input?.agent_id || !roles.has(input.agent_type)) return;
  if (typeof input.agent_id !== 'string' || typeof input.tool_name !== 'string') block('malformed agent call');
  const role = input.agent_type;
  const tool = input.tool_name;
  if (tool === 'Bash') return checkBash(input.tool_input?.command, input.cwd);
  if (['Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'AskUserQuestion'].includes(tool)) return;
  if (tool === 'Agent' && ['sdd-engineering:spec-creator', 'sdd-engineering:implementation-planner'].includes(role)) {
    if (input.tool_input?.subagent_type === 'research-tools:researcher') return;
    block('only the read-only researcher may be delegated to');
  }
  if (tool === 'Skill' && role === 'sdd-engineering:spec-creator') {
    if (['engineering-paved-path:onion-architecture', 'engineering-paved-path:frontend-architecture',
      'engineering-paved-path:security', 'engineering-paved-path:mermaid-diagram',
      'engineering-paved-path:zod', 'sdd-engineering:engineering-insights'].includes(input.tool_input?.skill)) return;
    block('only documented on-demand skills may be loaded by the spec creator');
  }
  if (tool === 'Skill' && role === 'sdd-engineering:implementation-planner') {
    if (/^engineering-paved-path:[a-z0-9-]+$/.test(input.tool_input?.skill ?? '')) return;
    block('only engineering practice skills may be loaded by the planner');
  }
  if (!['Write', 'Edit'].includes(tool) || !['sdd-engineering:spec-creator', 'sdd-engineering:implementation-planner'].includes(role)) {
    block('tool is outside this agent role');
  }
  if (typeof input.cwd !== 'string' || !isAbsolute(input.cwd)) block('absolute repository cwd required');
  const root = realpathSync(input.cwd);
  const configPath = resolve(root, '.sdd-engineering.json');
  noSymlinks(root, configPath);
  let config = {};
  try { config = JSON.parse(readFileSync(configPath, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') block('invalid output-folder configuration'); }
  if (!config || typeof config !== 'object' || Array.isArray(config)) block('configuration must be an object');
  const key = role.endsWith(':spec-creator') ? 'specsDir' : 'plansDir';
  const folder = config[key] ?? (key === 'specsDir' ? 'docs/specs' : 'docs/plans');
  if (typeof folder !== 'string' || !folder.trim() || isAbsolute(folder)) block('output folder must be repository-relative');
  if (folder.split(/[\\/]/).includes('..')) block('output folder traversal refused');
  const allowed = resolve(root, folder);
  if (!inside(root, allowed)) block('output folder escapes repository');
  // Do not turn configuration into permission to edit instruction or tool configuration folders.
  if (relative(root, allowed).split(sep).some(p => p.startsWith('.'))) block('hidden output folder refused');
  const file = input.tool_input?.file_path;
  if (typeof file !== 'string' || !file.endsWith('.md')) block('Markdown file_path required');
  if (file.split(/[\\/]/).includes('..')) block('file traversal refused');
  const target = resolve(root, file);
  if (!inside(allowed, target)) block('write outside configured output folder');
  if (relative(allowed, target).split(sep).some(p => p.startsWith('.'))) block('hidden output path refused');
  noSymlinks(root, target);
  if (['agents.md', 'claude.md', 'insights.md', 'claude.local.md', 'skill.md'].includes(basename(target).toLowerCase())) block('instruction files are not spec/plan output');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const plugin = basename(dirname(dirname(fileURLToPath(import.meta.url))));
    decide(input, plugin);
  } catch (error) {
    process.stderr.write(`agent-guard: ${error.message}\n`);
    process.exitCode = 2;
  }
}
