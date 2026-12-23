// @vitest-environment node
import { expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createSearch } from './search';
import type { Entry } from './types';
// The build script is intentionally plain Node so CI can run it without TypeScript.
// @ts-expect-error JavaScript build entry point
import { buildIndex } from '../../scripts/build-index.mjs';
const root = path.resolve(import.meta.dirname, '../..');
function walk(dir: string): string[] { return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(path.join(dir,e.name)) : [path.join(dir,e.name)]); }
it('SC1 generated index.json matches real plugin files, versions, dependencies and counts', () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(),'catalog-sc1-'));
  try {
    buildIndex(root,output);
    const entries = JSON.parse(fs.readFileSync(path.join(output,'index.json'),'utf8')).entries as Entry[];
    const files = walk(path.join(root,'plugins'));
    const expected = files.filter(f => /\/(?:\.claude-plugin\/plugin\.json|skills\/.*\/SKILL\.md|agents\/.*\.md|hooks\/hooks\.json)$/.test(f));
    expect(entries.map(e => e.source).sort()).toEqual(expected.map(f => path.relative(root,f)).sort());
    const stats = JSON.parse(fs.readFileSync(path.join(output,'stats.json'),'utf8'));
    for (const kind of ['plugin','skill','agent','hook']) expect(stats[kind]).toBe(entries.filter(e => e.kind === kind).length);
    for (const e of entries) {
      const manifest = JSON.parse(fs.readFileSync(path.join(root,'plugins',e.plugin,'.claude-plugin/plugin.json'),'utf8'));
      expect(e.version).toBe(manifest.version);
      const dependencies = manifest.dependencies ?? {};
      expect(e.dependencies).toEqual(Array.isArray(dependencies) ? Object.fromEntries(dependencies.map((d: {name:string;version:string}) => [d.name,d.version])) : dependencies);
    }
    const results = createSearch(entries)(new URLSearchParams({q:'architecture'}));
    expect(results.some(e => e.kind === 'plugin' && e.name === 'architecture-review')).toBe(true);
    expect(results.some(e => e.kind === 'agent' && e.name === 'architecture-reviewer')).toBe(true);
    expect(results.filter(e => e.kind === 'skill').map(e => e.name)).toEqual(expect.arrayContaining(['frontend-architecture','onion-architecture']));
  } finally { fs.rmSync(output,{recursive:true,force:true}); }
});
