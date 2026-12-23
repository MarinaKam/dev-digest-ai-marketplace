import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../site/package.json', import.meta.url));
const { parseDocument } = require('yaml');
const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function read(file) { try { return fs.readFileSync(file, 'utf8'); } catch (e) { throw new Error(`${file}: ${e.message}`); } }
function json(file) { try { return JSON.parse(read(file)); } catch (e) { throw new Error(`${file}: ${e.message}`); } }
function assert(ok, file, message) { if (!ok) throw new Error(`${file}: ${message}`); }
function files(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name)).flatMap(e => {
    const file = path.join(dir, e.name);
    assert(!e.isSymbolicLink(), file, 'symlinks are not supported');
    return e.isDirectory() ? files(file) : [file];
  });
}
function frontmatter(file) {
  const source = read(file);
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  assert(match, file, 'missing or malformed frontmatter');
  const doc = parseDocument(match[1], { uniqueKeys: true });
  assert(!doc.errors.length, file, doc.errors.map(e => e.message).join('; '));
  const data = doc.toJS();
  assert(data && typeof data === 'object' && slug.test(data.name) && typeof data.description === 'string', file, 'name and description are required');
  assert(data.tools === undefined || typeof data.tools === 'string' || (Array.isArray(data.tools) && data.tools.every(t => typeof t === 'string')), file, 'invalid tools');
  assert(data.keywords === undefined || (Array.isArray(data.keywords) && data.keywords.every(k => typeof k === 'string')), file, 'keywords must be strings');
  return { data, body: match[2] };
}
export function buildIndex(root = repository, output = path.join(root, 'site/public')) {
  const catalogFile = path.join(root, '.claude-plugin/marketplace.json');
  const catalog = json(catalogFile);
  assert(Array.isArray(catalog.plugins), catalogFile, 'plugins must be an array');
  const entries = [], releases = [], bodies = {}, names = new Set();
  for (const item of catalog.plugins) {
    assert(slug.test(item.name) && !names.has(item.name), catalogFile, 'invalid or duplicate plugin name');
    names.add(item.name);
    assert(typeof item.source === 'string' && /^\.\/plugins\/[a-z0-9-]+\/?$/.test(item.source), catalogFile, 'main catalog requires a local plugin source');
    const dir = path.resolve(root, item.source), manifestFile = path.join(dir, '.claude-plugin/plugin.json');
    const manifest = json(manifestFile);
    assert(manifest.name === item.name && typeof manifest.version === 'string' && /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(manifest.version) && typeof manifest.description === 'string', manifestFile, 'invalid name, version or description');
    assert(manifest.author && typeof manifest.author.name === 'string', manifestFile, 'author.name is required');
    assert(Array.isArray(manifest.keywords) && manifest.keywords.every(k => typeof k === 'string'), manifestFile, 'keywords must be strings');
    const rawDependencies = manifest.dependencies ?? {};
    if (Array.isArray(rawDependencies)) assert(rawDependencies.every(d => d && typeof d.name === 'string' && typeof d.version === 'string') && new Set(rawDependencies.map(d => d.name)).size === rawDependencies.length, manifestFile, 'invalid dependency list');
    const dependencies = Array.isArray(rawDependencies) ? Object.fromEntries(rawDependencies.map(d => [d.name, d.version])) : rawDependencies;
    assert(typeof dependencies === 'object' && !Array.isArray(dependencies) && Object.values(dependencies).every(v => typeof v === 'string'), manifestFile, 'dependencies must map names to ranges');
    const readme = read(path.join(dir, 'README.md')), changelog = read(path.join(dir, 'CHANGELOG.md')), compatibility = read(path.join(dir, 'COMPATIBILITY.md'));
    const sections = [...changelog.matchAll(/^##\s+\[?(\d+\.\d+\.\d+(?:-[\w.-]+)?)\]?(?:\s+-\s+(\d{4}-\d{2}-\d{2}))?[^\n]*\n([\s\S]*?)(?=^##\s|$(?![\s\S]))/gm)];
    for (const m of sections) releases.push({ plugin: item.name, version: m[1], date: m[2] ?? null, body: m[3].trim() });
    const date = sections.find(m => m[1] === manifest.version)?.[2] ?? null;
    const shared = { plugin: item.name, version: manifest.version, owner: manifest.author.name, keywords: [...new Set(manifest.keywords.map(k => k.trim()).filter(Boolean))], compatibility, dependencies, date, installCommand: `/plugin install ${item.name}@dev-digest-ai-marketplace` };
    const components = [];
    const add = (kind, name, description, source, body, tools = [], keywords) => {
      const id = `${kind}:${item.name}${kind === 'plugin' ? '' : `:${name}`}`;
      assert(!bodies[id], source, 'duplicate artifact id');
      const ownKeywords = kind === 'plugin' ? [] : (keywords ?? name.split('-'));
      const entry = { ...shared, keywords: [...new Set([...ownKeywords, ...shared.keywords].map(k => k.trim()).filter(Boolean))], id, kind, name, description, source: path.relative(root, source).split(path.sep).join('/'), tools, components: [], bodyText: body };
      entries.push(entry); bodies[id] = { body, ...(kind === 'plugin' ? { changelog } : {}) };
      return id;
    };
    for (const file of files(path.join(dir, 'skills')).filter(f => path.basename(f) === 'SKILL.md')) {
      const { data, body } = frontmatter(file); components.push(add('skill', data.name, data.description, file, body, [], data.keywords));
    }
    for (const file of files(path.join(dir, 'agents')).filter(f => f.endsWith('.md'))) {
      const { data, body } = frontmatter(file);
      components.push(add('agent', data.name, data.description, file, body, Array.isArray(data.tools) ? data.tools : (data.tools ?? '').split(',').map(t => t.trim()).filter(Boolean), data.keywords));
    }
    const hooks = path.join(dir, 'hooks/hooks.json');
    if (fs.existsSync(hooks)) { const data = json(hooks); assert(data.hooks && typeof data.hooks === 'object', hooks, 'hooks object required'); components.push(add('hook', 'hooks', manifest.description, hooks, '```json\n' + JSON.stringify(data, null, 2) + '\n```')); }
    const id = add('plugin', item.name, manifest.description, manifestFile, readme);
    entries.find(e => e.id === id).components = components;
  }
  entries.sort((a,b) => a.id.localeCompare(b.id));
  releases.sort((a,b) => (b.date ?? '').localeCompare(a.date ?? '') || a.plugin.localeCompare(b.plugin));
  const stats = Object.fromEntries(['plugin','skill','agent','hook'].map(kind => [kind, entries.filter(e => e.kind === kind).length]));
  stats.total = entries.length;
  fs.mkdirSync(path.join(output, 'bodies'), { recursive: true });
  const index = { entries };
  for (const [name, value] of Object.entries({ index, releases, stats })) fs.writeFileSync(path.join(output, `${name}.json`), JSON.stringify(value, null, 2) + '\n');
  for (const [id, body] of Object.entries(bodies)) fs.writeFileSync(path.join(output, 'bodies', `${id}.json`), JSON.stringify(body) + '\n');
  return { index, releases, stats };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { const result = buildIndex(process.argv[2] ? path.resolve(process.argv[2]) : repository); console.log(`Index built: ${result.stats.total} artifacts (${result.stats.plugin} plugins, ${result.stats.skill} skills, ${result.stats.agent} agents, ${result.stats.hook} hooks)`); }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
