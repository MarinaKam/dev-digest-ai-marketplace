# Plugin guidelines

Each instruction has one home. Agents describe roles and evidence; skills describe reusable
practice. Full component names avoid accidental use of similarly named local components.
Repository instructions win over general practice. Keep examples short and portable.

Agent names in frontmatter have no prefix. `skills:` entries do. Preserve chosen models and
available tool lists; remove unavailable product MCP tools. Plugin agents cannot enforce hooks,
mcpServers or permissionMode in frontmatter, so guarded roles use plugin-level PreToolUse hooks.

The shared guard dispatches only when agent_id is present and agent_type is an exact namespaced
role of that plugin. It is silent for the main session and other agents. Markdown writes resolve
against cwd (the target repository root). Both writer agents read `.sdd-engineering.json`:

```json
{ "specsDir": "docs/specs", "plansDir": "docs/plans" }
```

Folder overrides are relative subdirectories inside the repository; hidden directories and symlinks
are refused. If an instruction requests a different folder, configure it before delegating.
The guard reloads this authoritative configuration on each decision; keep it unchanged during a run.
Read-only agents do not execute tests; the coordinator supplies check evidence.

Use `node "${CLAUDE_PLUGIN_ROOT}/hooks/agent-guard.mjs"` for the hook and
`node "${CLAUDE_SKILL_DIR}/scripts/retro.mjs"` for retrospective scripts.
Never write state into either installation path. Imported material retains NOTICE and full licences.

## Minimum versions

Version-constrained plugin dependencies require Claude Code 2.1.110 or later.
The documented `claude plugin eval` command requires 2.1.269 or later; use that
minimum for the full documented workflow. Scripts require Node.js 22 or later.
Tested CLI version: 2.1.347. The minimum versions have not been separately rehearsed.
These repository-level requirements do not change the dependency plugins' 1.0.0 bundles.

## Evals

Cases live in `plugins/sdd-engineering/evals/<case>/prompt.md` with `graders/*.md` and small
`fixture/` projects. The files use native Markdown frontmatter; JSON flow arrays/objects keep the
custom dependency-free parser small. The custom runner copies fixture/ before each run because
native single-plugin evals cannot load this dependency graph as a whole.

The runner supports native regex (including file targets), tool_used (including subagents),
file_exists (new files only), a file_regex alias, and fixture_unchanged (byte-for-byte
fixture preservation with an exact allowed_new_paths list for new artifacts). No judge is needed. All graders are mandatory;
a failed grader is a critical miss. The tests exercise both passing and failing grader outcomes.
The native cases use regex with a file target rather than the custom file_regex alias.

```sh
node scripts/run-evals.mjs --dry-run --model sonnet --runs 3 --max-cost 5
```

Removing --dry-run makes paid model calls and requires separate authorization. --max-cost is the
total suite budget; the remaining budget caps each successive call. --case selects one case.
--include-expected-failures includes cases tagged since-1.1.0 on older versions, recording that
status separately. Such cases are skipped by default on 1.0.0.

Each real run gets a fresh private temporary workspace; the process environment (including any
CLAUDE_CONFIG_DIR) is inherited, not isolated. User/project/local
settings are excluded, MCP configuration is empty, all four plugin directories are explicit,
permission mode is dontAsk and only listed tools are allowed. Supply provider authentication through
the environment; no credential files are copied. These are permission controls, not an OS sandbox.
Use a disposable OS sandbox for untrusted fixtures. Managed policy may still apply.

Results are private JSON files under git-ignored evals-results/. They contain version, commit,
model, tokens, cost, duration, API/tool counts and grader results. Raw transcript contents are not
published. Workspaces are retained for inspection; remove only the exact directories the report
identifies after verifying ownership. A known-cost timeout may continue within the remaining
budget. Missing cost after initialization reserves the remaining budget and prevents further calls;
an early startup failure may retry, stopping after two consecutive startup failures.
Behavior results cannot be inferred from --dry-run.
