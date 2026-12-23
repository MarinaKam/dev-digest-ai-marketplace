# Marketplace and plugins specification

- Status: draft, before review
- Scope: this repository, except the catalog site (`docs/SITE-SPEC.md`)
- Reference level: a course lab. The bar is "a colleague can install, run, update and roll back without the author", not enterprise governance.

## 1. Goal

The DevDigest harness works on its author's machine only. This repository turns the reusable part
into four versioned Claude Code plugins with owners, checks, releases and a way back.

Out of scope: product code, MCP servers, any component that needs credentials, download analytics,
an adapter for another client, automatic promotion of releases.

## 2. Plugins and dependency graph

```
sdd-engineering@1.0.0
├── engineering-paved-path@^1.0.0
├── research-tools@^1.0.0
└── architecture-review@^1.0.0
    └── engineering-paved-path@^1.0.0
```

| Plugin | Contents |
|---|---|
| `engineering-paved-path` | skills: react-best-practices, react-testing-library, next-best-practices, frontend-architecture, fastify-best-practices, onion-architecture, drizzle-orm-patterns, postgresql-table-design, zod, typescript-expert, unit-testing, security, mermaid-diagram |
| `research-tools` | agent `researcher` (read-only) |
| `architecture-review` | agent `architecture-reviewer` (read-only) |
| `sdd-engineering` | agents `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier`; skills `run-plan`, `workflow-retro`, `engineering-insights`; behaviour evals |

Source of every component: the DevDigest repository, `.claude/agents` and `.claude/skills`, branch `main`.
Not carried over: product specs, secrets, caches, eval workspaces, `tile.json`, `pr-self-review`,
`demo-video`, `lesson-analysis`, `doc-writer`, `test-writer`, `security-reviewer`, `brainstorm`.

## 3. Requirements

### Repository

- R1. `.claude-plugin/marketplace.json` is named `dev-digest-ai-marketplace` and lists the four plugins by relative `source`. An entry holds the name, source and catalog metadata only. Version, dependencies and components live in the `plugin.json` of the plugin, never in both places.
- R2. Root files: `README.md`, `CONTRIBUTING.md`, `CODEOWNERS`, `LICENSE`. Docs: `PLUGIN-GUIDELINES.md`, `SITE-SPEC.md`, `SECURITY.md`, `RELEASES.md`, `COST-BASELINE.md`, `REUSE-INVENTORY.md`.
- R3. A new author can prepare a pull request from `CONTRIBUTING.md` alone: where files go, manifest fields, dependency rules, checks to run, checklist.
- R4. `REUSE-INVENTORY.md` places every candidate component in one of four groups (reusable, project-specific, optional integration, local leftover) with owner, consumer scenario and the reason it ships with its plugin.
- R5. Everything in the repository is in English. No personal names; the owner is "AI Engineering", `CODEOWNERS` uses the GitHub login.
- R6. Third-party skills keep their attribution. A skill whose origin or licence does not allow redistribution is left out and named in the inventory.

### Plugins

- R7. Each plugin has `.claude-plugin/plugin.json` (name, version, description, author, license, keywords, dependencies when it has any), `README.md`, `CHANGELOG.md`, `COMPATIBILITY.md`. The README says what the plugin does, how to start, which tools and permissions it takes, and what it writes.
- R8. No component names a DevDigest path, package, module, port or product rule. An assumption about the target repository is an explicit input, or is discovered from the repository's own instructions (`AGENTS.md`, `CLAUDE.md`, `README.md`, manifests).
- R9. References across plugins are namespaced, for example `engineering-paved-path:zod`, `research-tools:researcher`, `architecture-review:architecture-reviewer`. The plugin's own components are referred to by full name too.
- R10. Plugin files are addressed through `${CLAUDE_PLUGIN_ROOT}`, files of a skill through `${CLAUDE_SKILL_DIR}`. Nothing points outside the plugin directory, and no state is kept in either path.
- R11. Claude Code ignores `hooks`, `mcpServers` and `permissionMode` in the frontmatter of a plugin agent. The DevDigest guards that keep `spec-creator`, `implementation-planner`, `plan-verifier` and `researcher` inside their role therefore move to `hooks/hooks.json` of the plugin. The hook acts only on calls made by that plugin's own agents and stays silent for the main session and for every other agent.
- R12. `architecture-reviewer` reads the architecture documents and boundary configuration of the target repository, cites the rule it applies, and says so plainly when the repository has no written rule instead of inventing one.
- R13. `spec-creator` writes to `docs/specs/` and `implementation-planner` to `docs/plans/` unless the repository's instructions or the prompt name another place. Both locations are documented in the README.
- R14. `run-plan` works on a feature branch, runs implementers along the plan's dependency graph, then `architecture-reviewer` and `plan-verifier`, then at most three fix rounds. It never pushes or opens a pull request unless asked with `pr:yes`. When no test command is found it reports "not verified" and never invents one.
- R15. `run-plan` and `workflow-retro` start only on an explicit user request.
- R16. An instruction has one home. A rule that belongs to a skill is not repeated in an agent prompt.

### Checks

- R17. `scripts/lint-plugins.mjs` (Node, locked `yaml` and `semver` dependencies) fails on: a name that differs between the catalog and the manifest, a missing required file, a dependency or a namespaced reference that does not resolve, a DevDigest-specific string, an absolute home path, a secret-looking string, a link out of the plugin, Cyrillic text, a version without a changelog entry, and a changed plugin without a version bump against the base branch.
- R18. `.github/workflows/validate.yml` runs on every pull request with separate jobs for the harness checks (`claude plugin validate --strict` on the catalog and each plugin, the lint and its tests) and for the site build. No job calls a model.
- R19. Behaviour evals use the native `claude plugin eval` format under `plugins/sdd-engineering/evals/`. Cases: spec-creator asks or records the open question and writes no implementation detail; the planner reads the given spec and does not add requirements; the planner refuses without a spec; run-plan hands tasks to the implementer; the review gate calls `architecture-review:architecture-reviewer`; review-without-checks invokes run-plan and both reviewers even when checks cannot run; plan-verifier checks acceptance criteria; workflow-retro does not start by itself; an unrelated request does not start the SDD workflow. Deterministic graders first, a judge only where needed.

### Release, update, rollback

- R20. Tags are `<plugin>--v<version>`, dependencies first, made with `claude plugin tag` on a commit that passed CI on `main`. A published version is never reused and a tag is never moved.
- R21. `docs/RELEASES.md` holds SemVer rules, the release steps, the difference between a catalog update and a plugin update, auto-update, the stable channel, the rollback sequence, and the evidence table (version, tag, commit SHA, eval result).
- R22. The stable channel is a second catalog with its own name, `dev-digest-ai-marketplace-stable`, whose entries pin the 1.0.0 releases by tag and SHA. Rollback means: remove the current plugin, add the stable catalog, install from it, reload, run the smoke eval. There is no `plugin rollback` command and the docs do not pretend there is.
- R23. Version 1.1.0 of `sdd-engineering` adds one backward-compatible behaviour: `spec-creator` does not finish a spec while a mandatory requirement has no acceptance criterion. The spec carries a requirement-to-criterion coverage table; an uncovered requirement keeps the spec in `Draft` with the open question named, and `implementation-planner` refuses such a spec. A new eval case fails on 1.0.0 and passes on 1.1.0.

### Cost experiment

- R24. `docs/COST-BASELINE.md` measures one fixed scenario, "prepare a spec and a plan for a small feature", at least three runs per variant, same model, same fixture, same graders. It records plugin and commit SHA, model, input, output and cache tokens, API and tool calls, median cost and latency, pass rate, critical errors, and cost per successful workflow.
- R25. One change only: `spec-creator` and `implementation-planner` load engineering-paved-path skills on demand through the Skill tool instead of preloading them through frontmatter; `spec-creator` likewise loads engineering-insights only when an INSIGHTS.md exists. Each skill has a concrete loading condition; a small single-module change normally needs none. Model and routing stay as they are.
- R26. The change ships only when the pass rate does not drop, no new critical miss appears, and cost or latency falls. A difference inside the spread of the runs is reported as no measurable saving.

## 4. Acceptance criteria

- AC1. `claude plugin validate --strict` passes for the catalog and for each plugin; the lint passes, and its tests show that each rule of R17 can fail.
- AC2. In a repository without DevDigest files, installing only `sdd-engineering` with project scope brings the three dependencies, and `claude plugin list --json` shows no errors.
- AC3. A session in that repository lists the namespaced agents and skills, and goes from spec to plan, implementation, architecture review and plan verification.
- AC4. The guard of R11 blocks a write by `plan-verifier` and a write outside the plan folder by `implementation-planner`, and does not touch the same call made by the main session.
- AC5. The supporting files of `workflow-retro` run from the installed copy in the plugin cache.
- AC6. The behaviour evals pass for 1.0.0 and for 1.1.0, including the negative cases.
- AC7. Session telemetry shows the active version of `sdd-engineering` before the update, after it and after the rollback.
- AC8. After the rollback the smoke eval passes on 1.0.0.
- AC9. `docs/COST-BASELINE.md` holds real numbers for both variants and an honest verdict.

Status on 2026-12-22 local time (2026-12-23 UTC), with evidence and limits:

| Criterion | Status | Evidence |
|---|---|---|
| AC1 | Pass: strict validation, lint and the negative rule tests run on every pull request | [CI](../.github/workflows/validate.yml), [lint rule tests](../scripts/lint-plugins.test.mjs) |
| AC2 | Observed | [Hosted install and resolved dependencies](RELEASES.md#hosted-rehearsal-evidence) |
| AC3 | Partial: implementation observed; original run-plan skipped its review gate, review ran separately | [Sessions 1–3: spec through acceptance verification](RELEASES.md#hosted-rehearsal-evidence) |
| AC4 | Pass in deterministic tests of the hook, run on every pull request; not provoked in a live session | [Guard tests](../scripts/lint-plugins-guards.test.mjs) |
| AC5 | Observed: `retro.mjs` ran from the installed 1.1.0 copy in the plugin cache and reported the smoke session of the consumer repository (2 agents, 26 tool calls, 0 failures) | [Hosted rehearsal](RELEASES.md#hosted-rehearsal-evidence) |
| AC6 | Recorded shared-suite passes; coverage case expected to fail on 1.0.0 and passes on 1.1.0 | [1.0.0 results](RELEASES.md#behavior-evals-of-sdd-engineering-100), [1.1.0 results](RELEASES.md#behavior-evals-of-sdd-engineering-110), including reused unchanged evidence |
| AC7 | Observed: 1.0.0 → 1.1.0 → stable 1.0.0; redacted session captures linked | [Session telemetry](RELEASES.md#hosted-rehearsal-evidence) |
| AC8 | Observed: smoke check passed on stable 1.0.0, output attached | [Session 4](RELEASES.md#hosted-rehearsal-evidence) |
| AC9 | Recorded measurements, resolved model IDs and public per-run grader extracts | [Cost baseline](COST-BASELINE.md#result) |

## 5. Order of delivery

1. Pull request 1: repository, four plugins at 1.0.0, evals, cost result, site. After the merge: tags, stable catalog SHAs, Pages.
2. Installation in another repository and one small feature through the workflow, as a pull request there.
3. Pull request 2: `sdd-engineering` 1.1.0, stable catalog, release evidence. After the merge: tag, update and rollback rehearsal.
4. Pull request 3 only if the rehearsal evidence cannot be part of pull request 2.

## 6. Decisions after review

An independent review compared this draft with the official plugin documentation. These points replace
the wording above where the two differ.

- D1 (R1, R22). The relative-source rule is for the main catalog. The stable catalog is `channels/stable/marketplace.json` on `main`, added by its raw HTTPS URL (D16 supersedes the original stable-branch choice). Each entry is a `git-subdir` source with `path`, `ref` (the release tag) and the full `sha`.
- D2 (R22, AC8). A dependency range can resolve to a newer tag than the pinned entry. The rollback rehearsal therefore records the version and commit of all four plugins. Copies of one plugin from both catalogs are never enabled together: remove the consumer first, then its dependencies, then install from the stable catalog.
- D3 (R5, R6). Copyright and licence notices are kept word for word, names included.
- D4 (R6). `next-best-practices` in DevDigest was imported from a repository without a licence file, so it is not copied. The plugin ships its own short skill of the same name, written from the official Next.js documentation.
- D5 (R9). An agent's `skills:` list uses full names (`engineering-paved-path:onion-architecture`); the agent's own `name` has no prefix.
- D6 (R11). The hook acts when the input has an `agent_id` and its `agent_type` is one of the guarded agents of that plugin (`sdd-engineering:plan-verifier`). In every other case it exits without output.
- D7 (R11, R13, AC4). The allowed output folder is resolved once: the default `docs/specs` or `docs/plans`, or `specsDir` and `plansDir` in `.sdd-engineering.json` at the root of the target repository. Agent and guard read the same setting.
- D8 (R17). Portability and secret patterns are listed at the top of the lint script and apply to shipped plugin content. Deliberately bad fixtures live under `scripts/fixtures/` and are not scanned. A new plugin needs no earlier version to compare with.
- D9 (R19). `claude plugin eval` starts a session without other plugins, so a plugin with dependencies cannot be tested there as a whole. The cases keep the native file format, and `scripts/run-evals.mjs` runs them with all four plugin directories loaded, without the user's own plugins and settings, in a disposable workspace. It writes tokens, cost, duration, tool calls and grader results per run, and also drives the cost experiment.
- D10 (R23, AC6). Both versions pass the shared suite. The coverage case is recorded as an expected failure on 1.0.0 and passes on 1.1.0.
- D11 (R24, R26). Cost per successful workflow is the total spend of all runs, failed ones included, divided by the successful runs. The report gives the median and the range. Overlapping ranges count as inconclusive. A critical miss is a violated mandatory grader. No saving is a valid result: the change is then not shipped for its cost.
- D12 (AC2, AC3). The installation proof uses the hosted catalog, project scope and no `--plugin-dir`. The consumer repository commits `.claude/settings.json`, never `settings.local.json`.
- D13 (section 5). The stable catalog needs real commit SHAs, so it is generated after the 1.0.0 tags and reviewed in a pull request to main (D16 replaces the separate branch).
- D14. The homework demo shows the repository and its catalog file, the published site with search and copy, the installation in another repository, the workflow, the update to 1.1.0 and the return through the stable channel.
- D15 (R25). Choose conditional skill loading over moving duplicated instructions: the prompt split saves about 4 KB, while frontmatter-preloaded skills weigh 54 KB in `spec-creator` and 44 KB in `implementation-planner` on every run, relevant or not. This targets the larger unconditional context cost while keeping the original prompt instructions together. These sizes motivate the candidate; measured savings and quality remain subject to R24–R26.

- D16 (D1, D13, R22). Publish `channels/stable/marketplace.json` on `main`, named `dev-digest-ai-marketplace-stable`, instead of maintaining a second branch. The file and release selection are reviewed in a pull request. `node scripts/build-stable-catalog.mjs --write` generates four `git-subdir` entries with plugin path, 1.0.0 release tag and full commit SHA; `--check` rejects drift, including any SHA differing from its tag. CI fetches tags with `fetch-depth: 0`, runs the check through lint, and validates the file with `claude plugin validate --strict`. Add it with `claude plugin marketplace add https://raw.githubusercontent.com/MarinaKam/dev-digest-ai-marketplace/main/channels/stable/marketplace.json`.

Patch status (2026-12-23): SDD 1.1.2 is released as `sdd-engineering--v1.1.2`, after 1.1.1 as `sdd-engineering--v1.1.1`; all three dependency plugins retain exact HEAD content and version 1.0.0.
Stable pins remain 1.0.0. Parser/library, evidence export, command scope, security response,
compatibility and optional-integration corrections do not establish new hosted behavior evidence.
