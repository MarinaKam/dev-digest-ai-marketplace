---
name: run-plan
description: "Execute an approved plan on a feature branch through implementers, architecture review, verification and at most three fix rounds. Commit locally; push and open a pull request only with pr:yes. Use only when explicitly requested."
argument-hint: "plan:<docs/plans/<feature>.md> [mode:multi|single] [max-fix:<n>] [pr:yes|no]"
disable-model-invocation: true
metadata:
  version: "3.1.1"
---

# Run plan

Implements one approved plan, from the first install to local commits (or a requested pull request),
without stopping for the user. The user approved the spec and the plan before
the run, reviews the diff in the pull request and merges it. The main session
orchestrates every step; no agent starts another writer.

Not part of this command: `sdd-engineering:spec-creator` and `sdd-engineering:implementation-planner` (the
user runs them separately, before), and any separate test-writing agent: tests come from the implementers (Step 4).

Project conventions win: check commands come from the root `AGENTS.md`
"Verify a change" and the package `AGENTS.md`, never from memory.

## Arguments

| Token | Meaning | Default |
|---|---|---|
| `plan:<path>` | the approved plan, required | — |
| `mode:multi\|single` | overrides the plan's `Execution mode` | the plan's |
| `max-fix:<n>` | fix-loop rounds after review, integer 0–3 | `3` |
| `pr:yes\|no` | push and open a pull request | `no` |

Without `plan:`, ask for it and stop. Reject max-fix outside 0–3. Without `pr:yes`, never push or open a pull request.

## Rules for the whole run

- **No live app, no dev database.** Never open the running application, never start the development server, never run SQL,
  seeds or migrations against the development database. Every agent brief
  repeats this rule.
- **Git writes by the main session only.** It commits, pushes the run's own
  branch and opens the pull request. Subagents make no git writes. Nobody
  merges into `main`, force-pushes or pushes another branch.
- **No worktree of its own for a subagent**, no `isolation: "worktree"`.
  Implementers share the run's worktree and branch; Owned paths keep them apart.
- **Only locked installs.** Discover the repository’s approved command and lockfile. Never change dependencies or run migrations without explicit authorization.
- **Env files stay closed.** Never open, print, grep, copy or edit credentials; return missing configuration to the caller.
- **Decisions and spending limits come from the approved plan.** Do not ask
  again for what it decides, and leave to the user each step it gives to the user.
  A command that costs money (a model call included) runs only when the plan names
  it with a limit, and stays under that limit. A plan without such a limit, older
  plans included, runs as usual and makes no paid call.
- **The plan is not patched here.** A wrong plan goes back to the
  `sdd-engineering:implementation-planner`.
- **Filter command output** to the summary line and the failures before it
  enters this context.

## What stops a run

Only the cases below. Let the tasks that do not depend on the problem finish,
commit what passes its checks, do not push, and report (Step 8) with the exact
question or command for the user.

- The place or the plan fails Step 1; then nothing is started.
- The plan is wrong: a named file does not exist, a task prerequisite is missing (unavailable check tooling is handled in Step 3), or an
  agent changed a file outside its Owned paths.
- A spending limit of the plan is reached.
- A task is still `NEEDS_CONTEXT` or `BLOCKED` after one retry, or needs a
  command that is the user's (a migration).
- A dependency has to change, or a lock file changed.
- The fix loop ends with open findings (Step 6).
A guard that refuses a command is not worked around; it is reported.

## Step 1 — check the place and the plan

**The place.** Work on a feature branch, never the default/protected branch.
Record the base ref and existing changes; preserve unrelated work. A sibling
worktree is optional, not a precondition. Follow target repository instructions
for branch creation.

**The plan.** Read the plan and its linked spec. Discover `.sdd-engineering.json`
for `plansDir` (default `docs/plans`) and `specsDir` (default `docs/specs`).
Identify prerequisite commands that need separate user authorization.
Stop with a list of problems, and start nothing, when:

- the spec or the plan says it is a draft, or has an open question the tasks
  depend on;
- a step of the user, or an earlier plan, that the tasks depend on is not done;
- the execution mode is neither in the plan nor in `mode:`;
- a task lacks `Owned paths`, `Depends-on`, `Covers` or `Acceptance`;
- `Depends-on` points to a later or unknown task, or forms a cycle;
- two tasks that can run at once list the same path, or one hotspot file
  (`<composition-root>`, `<module-registry>`,
  `<test-doubles>`, discovered shared-contract paths and required mirrors, the i18n
  message files) is owned by two such tasks.

## Step 2 — install

Install missing dependencies once before agents start, using each affected
package’s documented locked-install command, only when authorized. If installation is not allowed, record unavailable checks in Step 3 and continue tasks that can proceed. Discover cross-package build
dependencies from manifests; install those prerequisites too. Do not let two
agents install one package concurrently. Afterwards, `git status --short` must
show no changed lockfile.

A changed manifest, lockfile or package-manager configuration is a dependency
change: stop and return the exact required action to the user.

## Step 3 — baseline

Note `git status --short`: files already changed before the run are not the
run's. Run the checks of every package the tasks' `Module` lines touch (unit
tests; integration tests when a task changes a route or a query and Docker is
available). If no test command is discoverable, record **not verified** with the reason; never invent a command. If a known command cannot run (missing packages whose install is not allowed, a refused command, or missing Docker), record **not verified** with the command and the reason.
Establish isolated test resources before running any check. Record what fails. Every agent receives it, and nothing in it is
"fixed" by this run.

## Step 4 — implement

The main session never writes task code or tests itself, however small the task:
every task goes to an `sdd-engineering:implementer`.

A **wave** is the set of tasks whose `Depends-on` are all done.

- **multi-agent:** one `sdd-engineering:implementer` per task of the wave, all in one message;
- **single-agent:** one `sdd-engineering:implementer` runs one phase's tasks in DAG order; a
  fresh one per phase.

Each brief holds only: the task block as written; the plan `Decisions` it
cites and the contract shapes it consumes; the Owned paths of the tasks
running at the same time ("do not edit"); the baseline of its package; the
rules above. Never the whole plan.

**Tests are part of the task.** The brief also
carries the rows of the plan's `AC coverage` table that the task covers, with
the line "write the tests these rows name, inside your Owned paths". For a
`Type: ui` task that means React Testing Library tests next to the component
(`Name.test.tsx`) for the states and interactions its `Acceptance` lists;
`engineering-paved-path:react-testing-library` goes into its skills. A UI task without such a test is
not done.

After each wave: compare `git status --short` with the wave's Owned paths (a
file outside them stops the run). `DONE` → done; `DONE_WITH_CONCERNS` → done,
concern recorded; `NEEDS_CONTEXT` / `BLOCKED` → its dependents wait, retry
once with the missing fact, then the run stops.

When all tasks are done, run the baseline checks once and compare. A new
failure goes to the `sdd-engineering:implementer` of the task that owns the failing file
before the review starts. A check that cannot run is recorded as **not verified**
with the command and the reason, and the run continues to Step 5.

## Step 5 — review, in parallel

The review always runs when all tasks are done: start both reviewers even when
check results are missing. Missing check results neither skip nor postpone it.
A run whose tasks are done is not finished until both reviewers have answered.

The **review set** = `git diff --name-only <base>` plus untracked files, minus
the files changed before the run. In one message:

- `architecture-review:architecture-reviewer` with the review set and one line of intent from the
  plan's `Overview`;
- `sdd-engineering:plan-verifier` with the plan path, the spec path, the base ref, the
  baseline and post-implementation check evidence (commands, working directories,
  exit status, quoted summaries and the reviewed commit/uncommitted snapshot),
  including integration results when required. When a check is **not verified**, pass
  that line and its reason as evidence; the verifier marks the affected rows
  `cannot-verify`. The verifier reads this evidence and runs no checks.

## Step 6 — fix loop (at most `max-fix` rounds)

**Findings to fix:**

- architecture: every `CRITICAL` and `WARNING`;
- verification: every `missing` and `partial` row (a missing test included),
  every integrity finding;
- checks: every failure that is not in the baseline.

`info` / `cannot-verify` items and spec ambiguities are not fixed by an agent:
they go to the user in the report.

**One round:**

1. Group the findings by the task whose Owned paths hold the file. A finding
   outside every task's Owned paths goes to the user, not to an agent.
2. One `sdd-engineering:implementer` per group, in parallel (groups never share a file). The
   brief: the findings verbatim (rule, `file:line`, evidence), the task's
   Owned paths, "fix only these findings".
3. Run the baseline checks and retain updated evidence for the changed snapshot;
   record unavailable checks as **not verified** with the command and reason, then continue to re-review.
4. Re-run only the reviewers that reported findings, on the files this round
   changed, with the previous findings as "check these are fixed and nothing
   new broke", passing the updated check evidence to the verifier.

**End the loop** when no finding is left, when a round did not lower the
number of open findings (no progress), or after `max-fix` rounds. When findings
are still open the run stops: show them and ask the user **one more round /
accept / abort**.

## Step 7 — commit, gate, pull request

The main session does this itself.

1. Only when the user opted in, run `sdd-engineering:engineering-insights` over concerns, retries and review findings; include only authorized entries.
2. Commit the run’s files, staged by explicit path, as `<type>: <description>` commits, without an AI attribution line. Do not commit unrelated changes.
3. Apply any explicitly required target-repository release checks. No project-specific self-review skill or demo-video prerequisite is imposed by this plugin.
4. Without `pr:yes`, stop at local commits and report the branch and checks.
5. With `pr:yes` and no unresolved blocking findings, push only the run’s feature branch and open a pull request using the repository template. Fill every section and list all unverified checks, accepted limits and concerns. Never force-push or merge.

## Step 8 — report

```
## Run-plan result — <plan path>
Pull request: <link | not opened: reason>
Mode: <multi | single> · Tasks: <done>/<total> · Fix rounds: <n>/<max-fix>
Agents started: <agent × count, model>
Checks: <command → pass/fail vs baseline | not verified: <command, reason>>
Verification: done N · partial N · missing N · cannot-verify N
Architecture: <verdict, open findings>
Repository release checks: <verdict | not requested>
Paid calls: <none | amount of the plan's limit>
Open for the user: <findings outside Owned paths, cannot-verify, unverified acceptance criteria, concerns>
Commands for the user: <migrations, installs beyond the locked one>
Next: review local commits; when requested, review and merge the pull request → separately authorized cleanup → next phase
```

## After the merge

Cleanup is a separate action after the user confirms the merge. If a worktree
was created, cleanup runs from outside it and only removes resources owned by
that run. Check merge state, uncommitted and ignored files first; never discard
user data. Follow the target repository’s documented cleanup commands. A next
phase starts from the updated base and does not silently reuse stale state.

