# Releases, update and rollback

Status: release tags, hosted install, stable catalog and rehearsal evidence are pending.
Owner: AI Engineering.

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
5. Only after 1.0.0 tags exist, create the stable branch with its own
   `.claude-plugin/marketplace.json`, name `dev-digest-ai-marketplace-stable`.
   Entries use a git-subdir source: repository url, plugin path, ref set to the release tag,
   and sha set to the full real commit SHA. Keep component/version ownership in plugin manifests.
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
/plugin marketplace add MarinaKam/dev-digest-ai-marketplace#stable
/plugin install sdd-engineering@dev-digest-ai-marketplace-stable --scope project
/reload-plugins
```

Record `claude plugin list --json`, session versions and commit identifiers for all four. Run the
approved spec-and-plan smoke scenario in the consumer repository and record its graders.
The local --plugin-dir runner is not proof of hosted rollback. There is no plugin rollback command.
If any resolved dependency is unexpected, stop the rehearsal and report the actual graph.

## 1.1.0 rehearsal

Version 1.1.0 is prepared; behavioral validation, tags and hosted rehearsal remain pending.

Only 1.1.0 adds the mandatory requirement-to-criterion coverage table and planner rejection of
uncovered mandatory requirements. Both versions run the shared suite; the since-1.1.0 case is an
expected failure on 1.0.0 and must pass on 1.1.0. Capture versions before update, after update and
after rollback, and smoke evidence after rollback.

## Evidence

| Plugin/version | Tag | Commit SHA | Eval result |
|---|---|---|---|
| engineering-paved-path 1.0.0 | pending | pending | not run |
| research-tools 1.0.0 | pending | pending | not run |
| architecture-review 1.0.0 | pending | pending | not run |
| sdd-engineering 1.0.0 | pending | pending | see below |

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
