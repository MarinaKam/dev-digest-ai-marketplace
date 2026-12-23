# Contributing

Owner: AI Engineering. Use a feature branch and keep changes inside the assigned paths.

1. Add a plugin under `plugins/<name>/`. Put its manifest in `.claude-plugin/plugin.json`, agents
   in `agents/*.md`, skills in `skills/<name>/SKILL.md`, and hooks in `hooks/hooks.json`.
2. Include README.md, CHANGELOG.md, COMPATIBILITY.md and applicable full licence notices.
   Manifest fields: name, version (SemVer), description, author `{ "name": "AI Engineering" }`,
   license, keywords, and dependencies when needed.
3. Add only name, relative source and catalog metadata to the root marketplace. Keep versions,
   dependencies and component declarations in the plugin manifest only.
4. Dependencies use `{ "name": "plugin-name", "version": "^1.0.0" }`. They must resolve in the
   catalog and form an acyclic graph. Use full names for all component references, even within a plugin.
5. Discover target repository conventions. Never carry product paths, secrets or fixed home paths.
   Scripts use Node.js built-ins. Runtime paths use CLAUDE_PLUGIN_ROOT or CLAUDE_SKILL_DIR and keep
   state in the consumer workspace, never the installed plugin.
6. Bump any changed existing plugin and add a dated changelog heading: `## 1.0.1 - YYYY-MM-DD`.
   A new plugin has no older version to compare. Catalogue-only edits do not bump plugin versions.
7. Add deterministic tests for changed behavior. Eval cases use native prompt.md and graders/*.md;
   see [eval notes](docs/PLUGIN-GUIDELINES.md#evals).

Run from the repository root:

```sh
claude plugin validate --strict .
claude plugin validate --strict plugins/engineering-paved-path
claude plugin validate --strict plugins/research-tools
claude plugin validate --strict plugins/architecture-review
claude plugin validate --strict plugins/sdd-engineering
node scripts/lint-plugins.mjs --base origin/main
npm test
npm run evals:dry-run
node scripts/build-index.mjs
npm --prefix site ci
npm --prefix site run typecheck
npm --prefix site test
npm --prefix site run build
```

For an initial repository without a base branch, use `npm run lint` instead.
Do not run model evals without explicit authorization and a budget. Never change global Claude
settings or install plugins as part of these checks. Test in unique disposable folders; do not
stop services or reuse live databases. Root package.json has scripts only and no dependencies.

PR checklist: scope and owner are clear; manifests validate; lint and tests pass; version and
changelog match; licence notices survive; references resolve; behavior changes have eval coverage;
not-run checks and limitations are reported; no generated site output or eval results are committed.
