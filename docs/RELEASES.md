# Releases, update and rollback

Status: four 1.0.0 tags exist locally and on origin; hosted project installation is proven.
The reviewed stable file is prepared for main; the 1.1.0 tag and update/rollback rehearsal remain pending.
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

## 1.1.0 rehearsal

Version 1.1.0 is prepared. Recorded behavioral results are below;
release tagging and hosted update/rollback rehearsal remain pending. No model calls were made
for this catalog change.

Only 1.1.0 adds the mandatory requirement-to-criterion coverage table and planner rejection of
uncovered mandatory requirements. Both versions run the shared suite; the since-1.1.0 case is an
expected failure on 1.0.0 and must pass on 1.1.0. Capture versions before update, after update and
after rollback, and smoke evidence after rollback.

## Evidence

| Plugin/version | Tag | Commit SHA | Eval result |
|---|---|---|---|
| engineering-paved-path 1.0.0 | engineering-paved-path--v1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 | hosted install/load pass; no standalone behavioral eval recorded |
| research-tools 1.0.0 | research-tools--v1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 | hosted install/load pass; no standalone behavioral eval recorded |
| architecture-review 1.0.0 | architecture-review--v1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 | hosted install/load pass; no standalone behavioral eval recorded |
| sdd-engineering 1.0.0 | sdd-engineering--v1.0.0 | 75a8f24ebedc26dd946bc29cd5350f41cb992c43 | shared suite pass; requirement-coverage expected failure (below) |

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

### Hosted installation evidence

Owner-provided evidence, 2026-12-23 UTC: installed from the hosted marketplace in another
repository, with project scope and without `--plugin-dir`. `sdd-engineering` resolved to
1.0.0; engineering-paved-path, research-tools and architecture-review each resolved to
`1.0.0-75a8f24ebedc`. `claude plugin list --json` reported no errors.
This records the supplied installation result, not a new run or proof of the new raw URL,
1.1.0 update, rollback, or a post-rollback model smoke eval.

### Behavior evals of sdd-engineering 1.1.0

Owner-provided results; reused unchanged evidence is identified explicitly.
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

### URL catalog compatibility

The supplied official [hosting reference](https://code.claude.com/docs/en/plugins/host-marketplace)
allows a hosted marketplace.json URL and independently fetched public git-subdir sources;
relative paths do not work for URL-only catalogs. The [CLI reference](https://code.claude.com/docs/en/plugins/cli-reference)
accepts the raw HTTPS URL and validates a marketplace.json file path. The
[dependency reference](https://code.claude.com/docs/en/plugins/dependencies)
resolves an unqualified dependency name in the declaring plugin's marketplace, and resolves
version ranges against the plugin source repository's tags, including git-subdir sources.
Thus the URL catalog supports this dependency graph; it does not freeze range resolution.

Shell command to register stable after publication:

```sh
claude plugin marketplace add https://raw.githubusercontent.com/MarinaKam/dev-digest-ai-marketplace/main/channels/stable/marketplace.json
```
