#!/usr/bin/env node
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

export const stablePath = 'channels/stable/marketplace.json';
// Release selection is reviewed alongside the generated catalog. Never derive it from HEAD.
const releases = {
  "name": "dev-digest-ai-marketplace-stable",
  "owner": {
    "name": "AI Engineering"
  },
  "metadata": {
    "description": "Reusable engineering workflows for Claude Code."
  },
  "plugins": [
    {
      "name": "engineering-paved-path",
      "source": {
        "source": "git-subdir",
        "url": "https://github.com/MarinaKam/dev-digest-ai-marketplace.git",
        "path": "plugins/engineering-paved-path",
        "ref": "engineering-paved-path--v1.0.0"
      },
      "description": "Practical skills for TypeScript, web applications, data and testing."
    },
    {
      "name": "research-tools",
      "source": {
        "source": "git-subdir",
        "url": "https://github.com/MarinaKam/dev-digest-ai-marketplace.git",
        "path": "plugins/research-tools",
        "ref": "research-tools--v1.0.0"
      },
      "description": "Read-only research with cited evidence."
    },
    {
      "name": "architecture-review",
      "source": {
        "source": "git-subdir",
        "url": "https://github.com/MarinaKam/dev-digest-ai-marketplace.git",
        "path": "plugins/architecture-review",
        "ref": "architecture-review--v1.0.0"
      },
      "description": "Review changed files against written repository architecture rules."
    },
    {
      "name": "sdd-engineering",
      "source": {
        "source": "git-subdir",
        "url": "https://github.com/MarinaKam/dev-digest-ai-marketplace.git",
        "path": "plugins/sdd-engineering",
        "ref": "sdd-engineering--v1.0.0"
      },
      "description": "Turn a feature brief into a spec, plan, implementation and verified review."
    }
  ]
};

export function resolveTag(root, ref) {
  return execFileSync('git', ['rev-parse', '--verify', `refs/tags/${ref}^{commit}`],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

export function buildStableCatalog(root = process.cwd(), tagCommit = resolveTag) {
  const catalog = structuredClone(releases);
  for (const { source } of catalog.plugins) {
    source.sha = tagCommit(root, source.ref);
    if (!/^[a-f0-9]{40}$/.test(source.sha)) throw new Error(`Invalid commit SHA for ${source.ref}`);
  }
  return catalog;
}

export function checkStableCatalog(root = process.cwd(), tagCommit = resolveTag) {
  const expected = buildStableCatalog(root, tagCommit);
  const catalog = JSON.parse(readFileSync(resolve(root, stablePath), 'utf8'));
  if (!isDeepStrictEqual(catalog, expected)) {
    throw new Error(`${stablePath}: catalog differs from release tags or metadata; review tags and run scripts/build-stable-catalog.mjs --write`);
  }
}

export function run(args, root = process.cwd(), tagCommit = resolveTag) {
  if (args.length > 1 || (args.length && !['--write', '--check'].includes(args[0]))) {
    throw new Error('usage: build-stable-catalog.mjs [--write|--check]');
  }
  if (args[0] === '--check') {
    checkStableCatalog(root, tagCommit);
    return 'Stable catalog: OK\n';
  }
  const text = `${JSON.stringify(buildStableCatalog(root, tagCommit), null, 2)}\n`;
  if (args[0] === '--write') {
    const path = resolve(root, stablePath);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    return `Wrote ${stablePath}\n`;
  }
  return text;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.stdout.write(run(process.argv.slice(2))); }
  catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
}
