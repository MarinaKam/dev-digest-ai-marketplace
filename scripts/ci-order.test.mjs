import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
test('each CI job installs locked dependencies before dependent consumers', () => {
  for (const file of ['validate.yml', 'pages.yml']) {
    const workflow = parse(readFileSync(new URL(`../.github/workflows/${file}`, import.meta.url), 'utf8'));
    for (const job of Object.values(workflow.jobs)) {
      let rootInstalled = false, siteInstalled = false;
      for (const step of job.steps ?? []) {
        if (step.run === 'npm ci') {
          if (step['working-directory'] === 'site') siteInstalled = true;
          else rootInstalled = true;
        }
        if (/npm test|build-index|npm run (?:typecheck|build)/.test(step.run ?? '')) {
          assert.ok(rootInstalled, `${file}: root dependencies before ${step.run}`);
          if (step['working-directory'] === 'site') assert.ok(siteInstalled, `${file}: site dependencies before ${step.run}`);
        }
        if (/npm run (?:lint|evals:dry-run)/.test(step.run ?? '')) assert.ok(rootInstalled);
      }
    }
  }
  const docs = readFileSync(new URL('../CONTRIBUTING.md', import.meta.url), 'utf8');
  for (const command of ['npm test', 'node scripts/build-index.mjs']) assert.ok(docs.indexOf('npm ci') < docs.indexOf(command));
});

test('stable validation has release tags and strict file validation', () => {
  const workflow = parse(readFileSync(new URL('../.github/workflows/validate.yml', import.meta.url), 'utf8'));
  const checkout = workflow.jobs.harness.steps.find(step => step.uses?.startsWith('actions/checkout@'));
  assert.ok(checkout.with?.['fetch-depth'] === 0 || checkout.with?.['fetch-tags'] === true);
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(pkg.scripts.validate, /claude plugin validate --strict channels\/stable\/marketplace\.json/);
  const lint = readFileSync(new URL('./lint-plugins.mjs', import.meta.url), 'utf8');
  assert.match(lint, /checkStableCatalog\(root\)/);
});
