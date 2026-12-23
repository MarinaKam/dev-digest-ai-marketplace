#!/usr/bin/env node
// R17 patterns apply to shipped plugin content; deliberately bad fixtures live in scripts/fixtures.
export const PORTABILITY_PATTERNS = [/devdigest/i, /@devdigest\//i, /reviewer-core|repo-intel|server\/clones|server\/src\/vendor\/shared/, /localhost:300[01]/, /(?:^|[\s"'`(])\/(?:Users|home)\//m];
export const SECRET_PATTERNS = [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, /\b(?:sk-[A-Za-z0-9]{24,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16})\b/, /(?:password|api[_-]?key|secret)\s*[:=]\s*["'][A-Za-z0-9+/=_-]{20,}["']/i];
import { readFileSync, readdirSync, existsSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, relative, dirname, sep, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { checkStableCatalog } from './build-stable-catalog.mjs';
import semver from 'semver';
import { parseFrontmatter, componentSchema } from './frontmatter.mjs';
import { assertPublicEvidence } from './export-evidence.mjs';
const required = ['.claude-plugin/plugin.json', 'README.md', 'CHANGELOG.md', 'COMPATIBILITY.md'];
const within = (root, path) => { const rel = relative(root, path); return !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep); };
function files(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap(e => {
    const p = resolve(root, e.name);
    return e.isDirectory() ? files(p) : [p];
  });
}
function json(path) { return JSON.parse(readFileSync(path, 'utf8')); }
export function lint(root, { baseRead, changed = new Set() } = {}) {
  root = realpathSync(root); const errors = []; const fail = (path, message) => errors.push(`${relative(root, path)}: ${message}`);
  let catalog;
  try { catalog = json(resolve(root, '.claude-plugin/marketplace.json')); }
  catch (e) { return [`catalog: ${e.message}`]; }
  if (!Array.isArray(catalog.plugins)) return ['catalog: plugins must be an array'];
  const plugins = new Map(); const components = new Set(); const texts = [];
  for (const entry of catalog.plugins) {
    if (typeof entry.source !== 'string' || !entry.source.startsWith('./plugins/')) { errors.push(`${entry.name}: source must be relative under plugins/`); continue; }
    const dir = resolve(root, entry.source);
    if (!within(resolve(root, 'plugins'), dir) || !existsSync(dir) || !within(resolve(root, 'plugins'), realpathSync(dir))) { errors.push(`${entry.name}: source escapes or is missing`); continue; }
    if (plugins.has(entry.name)) fail(dir, 'duplicate catalog name');
    for (const key of ['version', 'dependencies', 'agents', 'skills', 'hooks']) if (key in entry) fail(dir, `catalog duplicates ${key}`);
    for (const file of required) if (!existsSync(resolve(dir, file))) fail(dir, `missing required file ${file}`);
    let manifest;
    try { manifest = json(resolve(dir, '.claude-plugin/plugin.json')); } catch (e) { fail(dir, `manifest: ${e.message}`); continue; }
    if (entry.name !== manifest.name) fail(dir, 'catalog/manifest name mismatch');
    if (!semver.valid(manifest.version)) fail(dir, 'invalid release version');
    for (const key of ['description', 'author', 'license', 'keywords']) if (!manifest[key]) fail(dir, `missing manifest ${key}`);
    plugins.set(entry.name, { dir, manifest });
    const changelog = resolve(dir, 'CHANGELOG.md');
    if (existsSync(changelog) && !readFileSync(changelog, 'utf8').split('\n').some(l => l.startsWith(`## ${manifest.version} - `))) fail(changelog, 'version has no dated changelog entry');
    for (const path of files(dir)) {
      if (lstatSync(path).isSymbolicLink()) { fail(path, 'shipped symlink is not portable'); continue; }
      const text = readFileSync(path, 'utf8'); texts.push({ path, dir, text, plugin: entry.name });
      if (PORTABILITY_PATTERNS.some(p => p.test(text))) fail(path, 'project-specific string or absolute home path');
      if (SECRET_PATTERNS.some(p => p.test(text))) fail(path, 'secret-looking string');
      if (/[\u0400-\u04ff]/u.test(text)) fail(path, 'Cyrillic text');
      const rel = relative(dir, path).split(sep).join('/');
      if (/^agents\/[^/]+\.md$/.test(rel) || /^skills\/[^/]+\/SKILL\.md$/.test(rel)) {
        try {
          const { meta } = parseFrontmatter(text, componentSchema);
          const expected = rel.startsWith('agents/') ? rel.slice(7, -3) : rel.split('/')[1];
          if (meta.name !== expected) fail(path, 'component name/frontmatter mismatch');
          if (typeof meta.description !== 'string') fail(path, 'component description required');
          if (meta.name) components.add(`${entry.name}:${meta.name}`);
        } catch (e) { fail(path, e.message); }
      }
    }
    if (baseRead && [...changed].some(c => c.startsWith(relative(root, dir).split(sep).join('/') + '/'))) {
      const old = baseRead(relative(root, resolve(dir, '.claude-plugin/plugin.json')).split(sep).join('/'));
      if (old) {
        const oldVersion = JSON.parse(old).version;
        if (!semver.valid(manifest.version) || !semver.valid(oldVersion) || !semver.gt(manifest.version, oldVersion)) fail(dir, `changed plugin needs version bump above ${oldVersion}`);
      }
    }
  }
  for (const [name, { dir, manifest }] of plugins) {
    for (const dep of manifest.dependencies ?? []) {
      const d = typeof dep === 'string' ? { name: dep } : dep;
      const target = plugins.get(d.name);
      const range = d.version === undefined ? '*' : d.version;
      if (!target || !(typeof range === 'string' && semver.validRange(range) !== null && semver.satisfies(target.manifest.version, range))) fail(dir, `unresolved dependency ${d.name}@${range}`);
    }
    const visit = (current, seen) => {
      if (seen.has(current)) { fail(dir, `dependency cycle from ${name}`); return; }
      const next = new Set(seen).add(current);
      for (const d of plugins.get(current)?.manifest.dependencies ?? []) visit(typeof d === 'string' ? d : d.name, next);
    };
    visit(name, new Set());
  }
  for (const { path, dir, text, plugin } of texts) {
    // Plugin prefixes contain a hyphen; excludes ordinary TypeScript properties and node: imports.
    for (const m of (path.endsWith(".md") ? text.replace(/^.*\bimage:\s*.*$/gm, "") : "").matchAll(/\b([a-z][a-z0-9]*-[a-z0-9-]+):([a-z][a-z0-9-]*)\b/g)) {
      if (!components.has(m[0])) fail(path, `unresolved namespaced reference ${m[0]}`);
      else if (m[1] !== plugin && !(plugins.get(plugin).manifest.dependencies ?? []).some(d => (typeof d === 'string' ? d : d.name) === m[1])) fail(path, `undeclared dependency for ${m[0]}`);
    }
    for (const m of text.matchAll(/\]\(([^)\s]+)(?:\s+[^)]*)?\)/g)) {
      const link = m[1];
      if (/^(?:https?:|mailto:|#)/.test(link)) continue;
      let target; try { target = decodeURIComponent(link.split('#')[0]); } catch { fail(path, 'invalid link encoding'); continue; }
      if (!within(dir, resolve(dirname(path), target))) fail(path, `link out of plugin: ${link}`);
    }
    for (const m of text.matchAll(/\$\{CLAUDE_(PLUGIN_ROOT|SKILL_DIR)\}([^\s"'`)]*)/g)) {
      const base = m[1] === 'PLUGIN_ROOT' ? dir : dirname(path);
      if (!within(dir, resolve(base, '.' + m[2]))) fail(path, 'runtime path escapes plugin');
    }
  }
  const evidence = resolve(root, 'docs/evidence');
  if (existsSync(evidence)) {
    if (lstatSync(evidence).isSymbolicLink()) fail(evidence, 'evidence symlink refused');
    else for (const path of files(evidence)) {
      if (lstatSync(path).isSymbolicLink()) { fail(path, 'evidence symlink refused'); continue; }
      try { assertPublicEvidence(readFileSync(path, 'utf8')); } catch (e) { fail(path, e.message); }
    }
  }
  const guards = [...plugins.values()].map(({ dir }) => resolve(dir, 'hooks/agent-guard.mjs')).filter(existsSync);
  if (guards.length > 1 && guards.some(p => readFileSync(p, 'utf8') !== readFileSync(guards[0], 'utf8'))) errors.push('shared guard copies differ');
  return [...new Set(errors)];
}
function git(root, args) { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
export function baseline(root, ref) {
  const base = git(root, ['merge-base', 'HEAD', ref]);
  const changed = new Set([...git(root, ['diff', '--name-only', base]).split('\n'), ...git(root, ['ls-files', '--others', '--exclude-standard']).split('\n')]);
  return { changed, baseRead: path => { try { return git(root, ['show', `${base}:${path}`]); } catch { return null; } } };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2); if (args.length && (args[0] !== '--base' || args.length !== 2)) throw new Error('usage: lint-plugins.mjs [--base ref]');
    const root = process.cwd(); let options = {};
    let ref = args[1] ?? (process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : undefined);
    if (!ref) { try { git(root, ['rev-parse', '--verify', 'origin/main']); ref = 'origin/main'; } catch { try { git(root, ['rev-parse', '--verify', 'HEAD']); ref = 'HEAD'; } catch {} } }
    if (ref) options = baseline(root, ref);
    const errors = lint(root, options);
    try { checkStableCatalog(root); } catch (e) { errors.push(e.message); }
    if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
    else console.log(`Plugin lint: OK${ref ? ` (merge base: ${ref})` : ' (initial repository; no base version)'}`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
