#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function buildStableCatalog(root = process.cwd()) {
  const catalog = JSON.parse(readFileSync(new URL('../docs/stable-marketplace.template.json', import.meta.url), 'utf8'));
  for (const { source } of catalog.plugins) {
    source.sha = execFileSync('git', ['rev-parse', '--verify', `refs/tags/${source.ref}^{commit}`],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    if (!/^[a-f0-9]{40}$/.test(source.sha)) throw new Error(`Invalid commit SHA for ${source.ref}`);
  }
  return catalog;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.stdout.write(`${JSON.stringify(buildStableCatalog(), null, 2)}\n`); }
  catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
}
