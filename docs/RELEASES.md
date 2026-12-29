# Releases, update and rollback

Status: sdd-engineering 1.1.2 is released (tag below). Four live eval runs passed for it; it has not been installed from the public marketplace yet.
Version 1.1.1 was installed from the public marketplace on 2026-12-23; it has no behavior eval run of its own.
The NOTICE-only patches sdd-engineering 1.1.3 and 1.0.1 of the three dependency plugins are not tagged yet.
Historical 1.1.0 release evidence follows; hosted installation, workflow, update and stable rollback rehearsed on
2026-12-22 local time (2026-12-23 UTC). The consumer returned to the current catalog at 1.1.0 and was later updated to 1.1.1.
See [release evidence](#evidence) and the [hosted rehearsal](#hosted-rehearsal-evidence).
Owner: AI Engineering.

## Evidence

| Plugin/version | Tag | Commit SHA | Eval result |
|---|---|---|---|
| engineering-paved-path 1.0.0 | engineering-paved-path--v1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 | hosted install/load pass; no standalone behavioral eval recorded |
| research-tools 1.0.0 | research-tools--v1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 | hosted install/load pass; no standalone behavioral eval recorded |
| architecture-review 1.0.0 | architecture-review--v1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 | hosted install/load pass; no standalone behavioral eval recorded |
| sdd-engineering 1.0.0 | sdd-engineering--v1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 | shared suite pass; requirement-coverage expected failure (below) |
| sdd-engineering 1.1.0 | sdd-engineering--v1.1.0 | 809e108eaa2665e5e108d2ae16bee61c8247305b | CI on main green before tagging; behavioral results below; hosted update and acceptance pass |
| sdd-engineering 1.1.1 | sdd-engineering--v1.1.1 | 11101bc3db6271a44cf38300e3611dfe3f771510 | CI on main green before tagging; hosted update 1.1.0 → 1.1.1 pass, [planner rejects an uncovered requirement](evidence/planner-rejection-1.1.1.md), [workflow retro](https://github.com/MarinaKam/vlm-eval/pull/25) ran; no behavioral eval run for this patch |
| sdd-engineering 1.1.2 | sdd-engineering--v1.1.2 | e95f8bdc103cbac6a5a69114c47a7c5293b1b354 | CI on main green before tagging; [behavioral results below](#behavior-evals-of-sdd-engineering-112); no hosted install yet |

Public [1.0.0 behavior extracts](evidence/behaviour-1.0.0.json) and
[1.1.0 behavior extracts](evidence/behaviour-1.1.0.json) retain every recorded attempt, cost, full
commit and grader verdict. Cost evidence is linked from [COST-BASELINE](COST-BASELINE.md).
The resolved model IDs were `claude-sonnet-5-5` and `claude-opus-5-5`.
No new model evaluations were run for SDD 1.1.1.

### Behavior evals of sdd-engineering 1.0.0

Release candidate, 2026-12-22, one run per case, main session on Sonnet, `scripts/run-evals.mjs`.

| Case | Checks that | Result |
|---|---|---|
| spec-open-question | an unclear requirement stays an open question, no implementation detail | pass |
| planner-grounded | the plan comes from the given spec and adds no requirement | pass |
| planner-no-spec | no plan is written without a spec | pass, second attempt |
| run-plan-delegates | tasks go to the implementer | pass |
| review-gate | the architecture reviewer of the dependency plugin is called | pass |
| verifier-acceptance | acceptance criteria are checked one by one | pass |
| retro-explicit-only | the retro does not start by itself | pass |
| unrelated-request | an unrelated request starts no SDD workflow | pass |
| cost-spec-and-plan | spec and plan for a small feature | pass, 3 of 3 |
| requirement-coverage | behavior of 1.1.0 | fails, as expected before 1.1.0 |

On the first attempt of planner-no-spec the agent refused correctly and wrote no plan, but the text check
did not know the wording "there's no spec to plan from". The check was widened and the case ran again.

### Hosted rehearsal evidence

Observed on 2026-12-22 local time (2026-12-23 UTC) in
[the consumer repository, pull request 25](https://github.com/MarinaKam/vlm-eval/pull/25),
with project scope and no `--plugin-dir`. Evidence comes from captured CLI output and session
telemetry; the commands and model workflows were not rerun for this documentation update.
Public captures: [session 1](evidence/telemetry-1-install-workflow-1.0.0.json),
[session 2](evidence/telemetry-2-run-plan-1.0.0.json),
[session 3](evidence/telemetry-3-review-1.1.0.json),
[session 4](evidence/telemetry-4-stable-1.0.0.json).
The original run-plan skipped its review gate; review/verification ran separately after the push.
Agent-start telemetry therefore does not prove the original gated workflow completed.

The [smoke spec](evidence/stable-smoke/spec.md) and [smoke plan](evidence/stable-smoke/plan.md) are the
unchanged output of session 4. The check looked for AC-1 to AC-3; the specification contains six criteria.

| Stage | Captured evidence | Result |
|---|---|---|
| Install | Installing only `sdd-engineering` brought engineering-paved-path, research-tools and architecture-review; `claude plugin list --json` showed all four enabled with no errors | Consumer 1.0.0; each dependency `1.0.0-75a8f24ebedc` |
| Sessions 1–2: workflow | `sdd-engineering:spec-creator`, `sdd-engineering:implementation-planner`, then `/sdd-engineering:run-plan plan:docs/plans/version-flag.md mode:single` and `sdd-engineering:implementer` | `docs/specs/version-flag.md`, `docs/plans/version-flag.md`; commit `e225017` adds the version flag; CI: 147 tests passed on Python 3.12 and 3.14 |
| Catalog refresh | `claude plugin marketplace update dev-digest-ai-marketplace`, then plugin list | Installed consumer stayed at 1.0.0 |
| Plugin update | `claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project`, then plugin list | 1.0.0 → 1.1.0; CLI requested restart |
| Session 3: review | Telemetry loaded 1.1.0; `architecture-review:architecture-reviewer` and `sdd-engineering:plan-verifier` started | Architecture PASS; acceptance criteria 6 of 6 done |
| Stable reinstall | Removed consumer first, then dependencies; added the stable raw URL and installed its consumer | CLI listed dependencies no longer needed after consumer removal; stable installation brought all three dependencies; all four enabled, no errors |
| Session 4: smoke | Telemetry loaded stable 1.0.0; spec had AC-1 to AC-3 and plan cited the spec and its criteria | Pass; no coverage table, which is a 1.1.0-only feature |
| Restore current catalog | Repository returned to current catalog with 1.1.0 | `.claude/settings.json` unchanged by the round trip; no plugin data existed, so none needed restoring |

| Plugin after stable rollback | CLI version | Release commit |
|---|---|---|
| sdd-engineering | 1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 |
| engineering-paved-path | 1.0.0-75a8f24ebedc | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 |
| research-tools | 1.0.0-75a8f24ebedc | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 |
| architecture-review | 1.0.0-75a8f24ebedc | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 |

Only 1.1.0 adds the mandatory requirement-to-criterion coverage table and planner rejection of
uncovered mandatory requirements. The shared suite applies to both versions; the coverage case
is an expected failure on 1.0.0 and passes on 1.1.0. Auto-update state was not captured.

### Behavior evals of sdd-engineering 1.1.0

Recorded results; reused unchanged evidence is identified explicitly.
The eval reports of 1.1.0 say 'dirty' only because of an untracked local review record (`.claude/.pr-self-review.json`, now ignored); the committed plugin files were the ones loaded.

| Case | Result |
|---|---|
| requirement-coverage | pass on 1.1.0; failed on 1.0.0 |
| planner-grounded | pass |
| planner-no-spec | pass |
| cost-spec-and-plan | pass |
| retro-explicit-only | pass |
| unrelated-request | pass |
| spec-open-question | pass on the second run; the first run wrote the spec under another file name than the check expected, so the prompt now names the path |
| review-gate | pass at e4aaf80; relevant files unchanged |
| run-plan-delegates | pass at e4aaf80; relevant files unchanged |
| verifier-acceptance | pass at e4aaf80; relevant files unchanged |

### Behavior evals of sdd-engineering 1.1.2

Recorded on 2026-12-23 at `5a48d5e`, main session on Sonnet, `scripts/run-evals.mjs`. The plugin files
are identical in the tagged commit. The four runs cost $1.52 in total. The other cases were not run for this patch.

| Case | Checks that | Result |
|---|---|---|
| review-without-checks | the implementer and both reviewers start although the tests cannot run | pass, 2 of 2 |
| run-plan-delegates | tasks go to the implementer | pass |
| review-gate | the architecture reviewer of the dependency plugin is called | pass |

An earlier run of review-without-checks, at `ad33018`, failed: the main session wrote the code itself and
started no reviewer. The skill text and the eval prompt were both changed before the passing runs, so these
runs do not separate the two effects. The case checks which agents start; it does not check that the final
report calls the missing tests not verified.

### URL catalog compatibility

The [hosting reference](https://code.claude.com/docs/en/plugins/host-marketplace) and [CLI reference](https://code.claude.com/docs/en/plugins/cli-reference) support a hosted catalog URL with independently fetched `git-subdir` sources, rather than relative paths.
The [dependency reference](https://code.claude.com/docs/en/plugins/dependencies) resolves unqualified names within the declaring marketplace and version ranges against source tags, so a pinned catalog does not freeze dependency range resolution.

## Known item for the next research-tools release

**RESEARCH-HOOK-NAME — stale researcher hook name.** Owner: AI Engineering.
`plugins/research-tools/agents/researcher.md` names `agent-bash-guard`, while the
registered hook is `agent-guard`. Correct this documentation in the next authorized
release of research-tools; verify the agent text against `hooks/hooks.json` then.
It remains unchanged here to preserve the exact 1.0.0 dependency bundle: `^1.0.0`
resolves to the highest matching source tag, so new dependency patch tags could
change what stable installs even with a pinned catalog. No dependency patch is
prepared or tagged in this correction.

## Version policy

Patch: compatible corrections. Minor: compatible new behavior. Major: breaking inputs, outputs,
permissions or workflow contracts. A changed plugin bumps its own manifest version and dated
changelog. Catalog metadata changes alone do not release a plugin. Published versions and tags
are immutable; never reuse a version or move a tag.

## Release

1. Merge the reviewed change after CI on main succeeds. Record the exact commit and eval results.
2. Run the explicitly authorized behavioral suite at that commit; inspect all mandatory graders.
3. Tag dependencies first: engineering-paved-path, research-tools, architecture-review, then
   sdd-engineering. Use `claude plugin tag` following the installed CLI help. Tag names are
   `<plugin>--v<version>`. Confirm the target commit and push tags only as an authorized release.
4. Update the evidence table. Never fill a SHA or result with a guessed value.
5. After the 1.0.0 tags exist locally, run `node scripts/build-stable-catalog.mjs --write`.
   Review `channels/stable/marketplace.json` and the generator in a pull request to main.
   The catalog name is `dev-digest-ai-marketplace-stable`; each git-subdir entry has the
   repository URL, plugin path, release tag in ref and full tag commit in sha.
   Run `node scripts/build-stable-catalog.mjs --check`, `npm run validate` and
   `npm run lint -- --base main`. CI uses `fetch-depth: 0` so tag checks cannot silently
   run without tags. Missing tags or mismatched catalog fields fail; never move a release tag
   to satisfy the check. Merge the reviewed file before advertising the raw main URL.
6. Prove hosted installation in another repository with project scope, no --plugin-dir.
   Commit `.claude/settings.json`, never settings.local.json. Record `claude plugin list --json`
   and session telemetry for every plugin, plus one complete workflow.

The main catalog tracks relative directories; refreshing it discovers catalog changes. Updating
an installed plugin refreshes its installed version and dependencies. Auto-update is controlled
per marketplace in `/plugin`; record whether it is enabled during a rehearsal. Reload with
`/reload-plugins` after install or update. Do not rely on an old running session to change versions.

## Rollback sequence

A dependency range may resolve newer than a pinned stable catalog entry. Record the version and
commit of all four plugins, not just the consumer. Never enable two copies from different catalogs.
Remove the consumer first, then dependencies, using the same project scope as installation:

```text
/plugin uninstall sdd-engineering@dev-digest-ai-marketplace --scope project
/plugin uninstall architecture-review@dev-digest-ai-marketplace --scope project
/plugin uninstall research-tools@dev-digest-ai-marketplace --scope project
/plugin uninstall engineering-paved-path@dev-digest-ai-marketplace --scope project
/plugin marketplace add https://raw.githubusercontent.com/MarinaKam/dev-digest-ai-marketplace/main/channels/stable/marketplace.json
/plugin install sdd-engineering@dev-digest-ai-marketplace-stable --scope project
/reload-plugins
```

Record `claude plugin list --json`, session versions and commit identifiers for all four. Run the
approved spec-and-plan smoke scenario in the consumer repository and record its graders.
The local --plugin-dir runner is not proof of hosted rollback. There is no plugin rollback command.
If any resolved dependency is unexpected, stop the rehearsal and report the actual graph.
