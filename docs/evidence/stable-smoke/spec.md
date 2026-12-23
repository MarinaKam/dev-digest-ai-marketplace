# Spec: `--quiet` flag for `vlm-eval status`
Spec ID: SPEC-2026-12-22-status-quiet
Status: draft
Supersedes: none

## Problem and user

A user of the `vlm-eval` CLI (entry `vlm-eval = "vlm_eval.cli:main"`, `pyproject.toml`) runs
`vlm-eval status` to see what has been measured so far (`vlm_eval/cli.py:3`, `docs/usage.md:25`).
The command is implemented by `cmd_status` (`vlm_eval/cli.py:1363`) and registered with no
arguments of its own (`vlm_eval/cli.py:1902-1903`). It always prints a multi-section report: the data
folder and dataset files, cost measurements, the runs per model, the grounding targets, the replayed
pipeline settings, and, as its last line, the economics config line (`vlm_eval/cli.py:1425-1426`):

- `economics config: present`, or
- ``economics config: missing (see `vlm-eval economics`)``.

There is no way to get only that final summary line, for example in a script or a quick terminal
check, without filtering the full output.

## Goals / Non-goals

Goals
- `vlm-eval status --quiet` prints only the final summary line of the status output, i.e. the line
  `vlm-eval status` prints last today (the economics config line), with the same text.
- `vlm-eval status` without the flag prints exactly what it prints today.

Non-goals
- No short flag (`-q`).
- No `--quiet` on any other subcommand.
- No change to the content, order or wording of the full status output.
- No machine-readable (JSON) status output.
- No change to the status report that `vlm-eval sweep` prints at its end
  (`cmd_status(_argparse.Namespace())`, `vlm_eval/cli.py:1313`); it keeps the full output.
- No new summary line: the summary line is the existing last line, not a newly composed one.

## User stories

- US-1: As a CLI user, I want `vlm-eval status --quiet` to print only the summary line so that I can
  read or script the result without the full report.
- US-2: As a CLI user, I want `vlm-eval status` without the flag to behave as before so that my
  existing habits and scripts keep working.

## Acceptance criteria (EARS)

- AC-1: WHEN the user runs `vlm-eval status --quiet`, the system shall print exactly one line to
  stdout: the final summary line that `vlm-eval status` prints last.
  Observable: captured stdout of `status --quiet` has exactly one non-empty line, and it equals the
  last non-empty line of the captured stdout of `status` run against the same data folder.
  Covers: US-1
- AC-2: WHEN the user runs `vlm-eval status --quiet` and the economics config file is present, the
  system shall print `economics config: present`.
  Observable: with `economics.json` in the data folder, stdout is exactly that line. Covers: US-1
- AC-3: WHEN the user runs `vlm-eval status --quiet` and the economics config file is absent, the
  system shall print ``economics config: missing (see `vlm-eval economics`)``.
  Observable: without `economics.json` in the data folder, stdout is exactly that line. Covers: US-1
- AC-4: WHEN the user runs `vlm-eval status` without `--quiet`, the system shall print the same
  output as before this feature.
  Observable: captured stdout of `status` against a fixed data folder is identical before and after
  the change (all sections, ending with the economics config line). Covers: US-2
- AC-5: WHEN the user runs `vlm-eval status --quiet`, the system shall exit with code 0, the same as
  `vlm-eval status`.
  Observable: process exit code is 0. Covers: US-1
- AC-6: WHEN the user runs `vlm-eval status --help`, the system shall list the `--quiet` option with
  a one-line description.
  Observable: help text contains `--quiet`. Covers: US-1

## Edge cases

- EC-1: Empty or missing data folder (no manifest, no runs) — AC-3 (the summary line is still
  printed; the missing-data hints of the full report are not shown in quiet mode).
- EC-2: `vlm-eval sweep` calling the status report internally — accepted: out of scope, full output
  kept (Non-goals).
- EC-3: Diagnostics a dependency writes to stderr during the status run — accepted: `--quiet`
  governs the status report on stdout only; stderr is unchanged.

## Non-functional requirements

none

## Cross-module interactions

none (a single CLI subcommand in `vlm_eval/cli.py`).

## Provenance

| Input | Source | Producer | Freshness | Missing / degraded |
|---|---|---|---|---|
| `--quiet` flag | command line | user | per invocation | absent: full output (AC-4) |
| economics config presence | `<data>/economics.json` (`vlm_eval/cli.py:1425`) | `vlm-eval economics` / user | read at invocation | absent: "missing" summary line (AC-3) |

## Contracts

CLI: `vlm-eval status [--quiet]`

| Flag | Type | Default | Effect |
|---|---|---|---|
| `--quiet` | boolean switch | off | stdout contains only the final summary line |

Exit code: 0 in both modes. No other contract changes.

## Untrusted inputs

none (the flag is a boolean switch; no free text is read).

## Open questions

none
