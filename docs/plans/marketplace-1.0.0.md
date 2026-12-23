# Plan: marketplace and plugins 1.0.0

- Spec: `docs/PLUGINS-SPEC.md`, `docs/SITE-SPEC.md` (sections "Decisions after review" win)
- Execution: two builders in parallel, separated by owned paths, then integration checks

| Task | Owned paths | Depends on | Covers |
|---|---|---|---|
| T1 Repository files and docs | `README.md`, `CONTRIBUTING.md`, `CODEOWNERS`, `LICENSE`, `.gitignore`, `.github/pull_request_template.md`, `docs/PLUGIN-GUIDELINES.md`, `docs/SECURITY.md`, `docs/RELEASES.md`, `docs/REUSE-INVENTORY.md`, `.claude-plugin/marketplace.json` | none | R1 to R6, R20 to R22 |
| T2 Four plugins | `plugins/**` | none | R7 to R16 |
| T3 Lint, tests, eval runner | `scripts/lint-plugins*.mjs`, `scripts/run-evals*.mjs`, `scripts/fixtures/**`, `package.json` | T2 | R17, R19, D9 |
| T4 Pull request checks | `.github/workflows/validate.yml` | T3, T5 | R18, S16 |
| T5 Index and site | `scripts/build-index*.mjs`, `site/**`, `.github/workflows/pages.yml` | the shape of T2 only | S1 to S17 |
| T6 Cost experiment | `docs/COST-BASELINE.md`, agent prompts and references in `plugins/sdd-engineering` | T1 to T5 | R24 to R26 |

Builder A does T1 to T4, builder B does T5. T6 starts with the committed result of T1 to T5 as the
baseline commit; its single change becomes part of 1.0.0 only when the quality gate holds.

`sdd-engineering` 1.0.0 deliberately does not contain the coverage rule of R23.

Checks of the whole: `claude plugin validate --strict` for the catalog and each plugin, lint and
script tests, site typecheck, tests and build, then the behaviour evals.
