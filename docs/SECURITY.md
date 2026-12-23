# Security boundaries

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
The live Claude tool consumer still requires the separately authorized installation/workflow proof.

Tests use new private temporary directories and no existing services, databases, containers or
credential files. The eval runner retains its owned temporary directories, so failure and interruption
never trigger broad cleanup. A noninteractive permission allowlist does not isolate arbitrary code.
No CI job runs a model. Review, approval and paid evaluations are separate activities.
