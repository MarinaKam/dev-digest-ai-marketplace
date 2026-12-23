# Security boundaries

## What a bundle must never contain

Never ship secrets, credentials, absolute filesystem paths, private memory or production data,
including in fixtures, examples, generated files and release evidence. Use runtime plugin/skill
variables and repository-relative paths. The contributor inspects the complete bundle; the
AI Engineering reviewer checks its contents and redacted evidence before release. CI lint checks
known portability and secret patterns, including `docs/evidence`, but cannot replace that review.

A GitHub ruleset on `main` requires a pull request with an approval from the code owner. Repository
administrators can bypass the approval, but only through a pull request. While the project has one
maintainer, that bypass is how the maintainer's own pull requests are merged.

Owner: AI Engineering. Report a suspected issue privately through the repository security advisory
channel when available; do not post credentials or private transcripts in an issue.

Plugins are instructions and local scripts, not a sandbox. Review them before installation.
The guards trust the Claude Code host to supply agent_id, agent_type and the repository-root cwd.
They also trust repository configuration and local command binaries. Untrusted tool inputs are
checked before a guarded call proceeds. Main-session permissions remain the user's responsibility.

| Guard invariant | Boundary and evidence |
|---|---|
| Only exact owned subagents are restricted | Main session, missing identity and unrelated agent tests |
| Writers stay in the configured Markdown output folder | Write/Edit, default/override, traversal and sibling-prefix tests |
| Read-only roles cannot write directly or delegate writes | Write/Edit/NotebookEdit/Agent and shell mutation tests |
| Existing path links cannot redirect output | Symlink, dangling parent, hard-link and sentinel tests |
| Both plugins enforce the same shell policy | Lint compares shared guard bytes |

Owner of this invariant: AI Engineering. Entry: hooks/hooks.json -> agent-guard.mjs -> CLI exit 0
(allow) or 2 (block) -> Claude Code PreToolUse. Configuration is read from the target repository on
each call; no guard state is persisted. Repeated decisions use the same canonical folder rule.
Mutation and final-entry-point evidence is in scripts/lint-plugins-guards.test.mjs.
Malformed JSON is blocked because agent ownership cannot be established safely.

Excluded: an adversarial host forging identity, malicious repository git configuration or executable
binaries, concurrent path replacement between the hook and tool execution, and a malicious local OS
user. Hooks do not provide atomic filesystem confinement. Do not describe these checks as such.
[Hosted installation and workflow evidence](RELEASES.md#hosted-rehearsal-evidence) records the live Claude consumer rehearsal. No guard violation was provoked in a live session, so live enforcement of a rejection remains unproven.

Tests use new private temporary directories and no existing services, databases, containers or
credential files. The eval runner retains its owned temporary directories, so failure and interruption
never trigger broad cleanup. A noninteractive permission allowlist does not isolate arbitrary code.
No CI job runs a model. Review, approval and paid evaluations are separate activities.

## When a release is unsafe

1. Stop using the affected release. From the consumer repository, disable it or uninstall it at
   its installation scope. For this project's documented installation, run in the shell:

   ```sh
   claude plugin disable sdd-engineering@dev-digest-ai-marketplace --scope project
   # Or remove it:
   claude plugin uninstall sdd-engineering@dev-digest-ai-marketplace --scope project
   claude plugin list --json
   ```

   Run `/reload-plugins` inside Claude Code or close the affected session. For an unsafe dependency,
   disable/uninstall its consumers first, then that dependency, always using `--scope project`.
   Turn this marketplace's auto-update off while containing the incident.
2. AI Engineering notifies users of affected versions, exposure, mitigation and remaining unknowns.
   Withdraw affected entries from `.claude-plugin/marketplace.json` and publish the catalog update.
   Point `channels/stable/marketplace.json` at the last reviewed good release tag and full SHA for
   every affected plugin. Never move an existing tag. Validate both catalogs and the pinned graph:

   ```sh
   claude plugin validate --strict .
   claude plugin validate --strict channels/stable/marketplace.json
   node scripts/build-stable-catalog.mjs --check
   ```

   The current stable generator intentionally selects 1.0.0. A different last-good selection needs
   a reviewed generator/catalog change together; do not bypass a failing pin check.
3. Revoke and rotate exposed credentials through their issuing service. Removing a bundle or Git
   history does not revoke a credential. Inspect project and user hook registrations, plugin data,
   and external integrations for residual effects; remove only confirmed affected hooks/data with
   their owner's approval. Preserve incident evidence privately. These plugins ship no daemon or
   credential integration, but a script that ran may have left changes outside the plugin cache.
4. Follow [the stable reinstall sequence](RELEASES.md#rollback-sequence), check all resolved versions,
   and run the approved smoke checks. Publish a new fixed version after review, add a regression
   eval for the failure class, and notify users when they can safely update. Shell commands:

   ```sh
   claude plugin marketplace update dev-digest-ai-marketplace
   claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
   ```

   Reload inside Claude Code and verify the installed version before resuming work.
