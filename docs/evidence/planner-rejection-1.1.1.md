# Planner rejects an uncovered requirement: hosted 1.1.1

Session of 2026-12-23 in the consumer repository, with the plugins installed from the public
marketplace: `sdd-engineering` 1.1.1 and its three dependencies at 1.0.0.

The input was a specification written for this check. Its mandatory requirement R-2 has no acceptance
criterion, and the Requirement coverage table marks it `uncovered`. The prompt named the agent, the
specification and the plan path. It said to report a stop at the readiness check without working
around it, and did not name the gap. The file name and the table do hint at the check, so this is not a blind test.

| Fact | Value |
|---|---|
| Session | `19020ad5-711c-43a3-8c28-1deacf598b80` |
| Agent started | `sdd-engineering:implementation-planner` |
| Verdict | not ready |
| Plan file | not written (checked in the plans folder after the session) |
| Errors, denials | 0, 0 |
| Cost, duration | $0.74, 38 s |

## Readiness block, as the main session reported it (extract)

> Verdict: not ready
>
> R-2 (mandatory) has no acceptance criterion. R-2 says that when the package metadata is missing,
> `vlm-eval --license` prints `license unknown` and exits with code 0. No AC checks this, and the
> Requirement coverage table itself marks it as uncovered.
>
> No plan written yet. Once the spec is fixed and approved, resume me with the answers.

One run, so this shows the behavior on a hosted install and is not a pass rate. The repeated check is the
`requirement-coverage` eval in [behaviour-1.1.0.json](behaviour-1.1.0.json).

## Input specification

````markdown
# Spec: `--license` flag for the vlm-eval CLI

Spec ID: SPEC-2026-12-23-coverage-rejection-check
Status: draft
Supersedes: none

This is a test input for the planner of the `sdd-engineering` plugin. The feature is not going to be built.

## Problem and user

A user of the `vlm-eval` command cannot see the license of the installed package without opening the
repository. The CLI parser is built in `build_parser()` (`vlm_eval/cli.py`).

## Goals / Non-goals

Goals
- `vlm-eval --license` prints one line with the license and exits with code 0.

Non-goals
- No change to `--version` or to any subcommand.
- No new dependency.

## User stories

- US-1: As a user of an installed vlm-eval, I want `vlm-eval --license` to print the license, so that
  I can check the terms before I use the tool.

## Requirements

- R-1 (mandatory): `vlm-eval --license` prints the license taken from the installed package metadata.
- R-2 (mandatory): when the package metadata is missing, `vlm-eval --license` prints
  `license unknown` and exits with code 0.

## Acceptance criteria (EARS)

- AC-1: WHEN the user runs `vlm-eval --license` with the package installed, the system shall write
  exactly one line `license <license>` to stdout, where `<license>` is the `License-Expression` or
  `License` field of the installed metadata, and exit with code 0.
  Observable: with the metadata lookup monkeypatched to return `MIT-test`, `cli.main(["--license"])`
  raises `SystemExit` with code 0 and stdout equals `license MIT-test` followed by a newline.
  Covers: US-1

## Requirement coverage

| Requirement | Mandatory | Acceptance criteria |
|---|---|---|
| R-1 | yes | AC-1 |
| R-2 | yes | uncovered |

## Open questions

none.
````
