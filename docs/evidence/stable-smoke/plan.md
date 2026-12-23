# `--quiet` flag for `vlm-eval status` — Implementation Plan

## Overview
`vlm-eval status --quiet` prints only the line `vlm-eval status` already prints last, the economics
config line (`economics config: present` or
``economics config: missing (see `vlm-eval economics`)``), and exits 0. Without the flag, `status`
prints exactly what it prints today, and the status report that `vlm-eval sweep` prints at its end
keeps the full output.
Spec: `docs/specs/smoke-list-tasks.md` (SPEC-2026-12-22-status-quiet, Status: draft; the requester
authorized planning it as written).

## Execution mode
single-agent, set by the user: one small change in one module (`vlm_eval/cli.py`) plus its tests,
done as one task.

## Decisions
- Q1: Where do the tests live? → in `tests/test_e2e.py`, appended to the other CLI tests.
  `docs/design.md:202-204` says the command chain is driven from `tests/test_e2e.py` and "new
  commands belong there too". The pattern is `cli.main([...])` + `capsys`, with
  `monkeypatch.setattr("vlm_eval.dataset.DATA", ...)` and `"vlm_eval.runner.RUNS"`
  (`tests/test_e2e.py:118-120`, `tests/test_e2e.py:629-633`). No new test file.
- Q2: How does quiet mode reproduce the summary line with the same text? → both modes take the
  text from one helper, `_economics_line(data) -> str`, which returns
  `f"economics config: {'present' if (data / 'economics.json').exists() else 'missing (see `vlm-eval economics`)'}"`.
  The full report keeps printing it last as `print(f"\n{_economics_line(data)}")`, so its bytes do
  not change (AC-4). Quiet mode prints `_economics_line(data)` and returns at the top of
  `cmd_status`. It never builds the other sections, so the missing-data hints are not shown (spec
  EC-1) and no other file is read. Rejected alternative: capture the full report and print its last
  line. It still does all the file I/O, and an exception from a malformed unrelated file would break
  quiet mode.
- Q3: How does `sweep` keep the full output when `cmd_status` reads `a.quiet`? → change the
  internal call at `vlm_eval/cli.py:1313` from `cmd_status(_argparse.Namespace())` to
  `cmd_status(_argparse.Namespace(quiet=False))`, and read the flag in the handler as plain
  `a.quiet`, not `getattr(a, "quiet", False)`. Reason: the guard test
  `test_every_subcommand_defines_the_flags_its_handler_reads` (`tests/test_e2e.py:1556-1601`) finds
  `a.<attr>` reads through the AST. A `getattr` call is invisible to it, so the flag-to-parser link
  would go unchecked. `sweep` still prints the full report (spec Non-goals, EC-2); a new test proves
  it.
- Q4: How is AC-4 ("same output as before") proven? → with a characterization test. It is written
  and passes **before** the code change, against a fixed data folder (empty `data/` with
  `economics.json`, no `runs/`). It asserts the full stdout after replacing `str(data)` with
  `<DATA>` and `str(runs)` with `<RUNS>`. The expected literal is copied from the pre-change run
  output, so the test pins today's bytes. It must still pass unchanged after the edit.
- No further recommendations. None would change the outcome of a one-task change.

## AC coverage
| AC | Tasks | Test that proves it |
|---|---|---|
| AC-1 | T1 | `tests/test_e2e.py::test_status_quiet_prints_only_the_last_status_line`: with the `workspace` fixture (data folder with manifest and runs), run `cli.main(["status"])` and then `cli.main(["status", "--quiet"])`. The quiet stdout has exactly one non-empty line, and it equals the last non-empty line of the full stdout. |
| AC-2 | T1 | `tests/test_e2e.py::test_status_quiet_economics_present`: with `economics.json` in the data folder, quiet stdout `== "economics config: present\n"` |
| AC-3 | T1 | `tests/test_e2e.py::test_status_quiet_economics_missing_on_empty_folder`: empty data folder, `runs/` absent (spec EC-1). Quiet stdout ``== "economics config: missing (see `vlm-eval economics`)\n"``, with no `manifest` / `<- run` hint in it. |
| AC-4 | T1 | `tests/test_e2e.py::test_status_full_output_unchanged`: the characterization test from Q4, green before and after the change. `tests/test_e2e.py::test_sweep_status_report_stays_full`: `cmd_status` monkeypatched to record its argument, `cli.cmd_sweep(...)` called with the namespace from `test_sweep_runs_every_task_for_any_model` (`tests/test_e2e.py:346-363`), and the recorded namespace asserted to have `quiet is False`. Full existing suite passes unchanged. |
| AC-5 | T1 | `tests/test_e2e.py::test_status_quiet_economics_present` and `..._missing_on_empty_folder`: `cli.main(["status", "--quiet"])` returns without raising `SystemExit` (`main()` returns normally, so the process exit code is 0, the same as for plain `status`). |
| AC-6 | T1 | `tests/test_e2e.py::test_status_help_lists_quiet`: `pytest.raises(SystemExit)` around `cli.main(["status", "--help"])`, `e.value.code == 0`, and `"--quiet"` in stdout |

## Affected modules & contracts
- `vlm_eval/cli.py`: one new helper, an early return in `cmd_status`, one `add_argument` on the
  `status` subparser, and one keyword added to the internal `sweep` → `cmd_status` call.
- `tests/test_e2e.py`: seven new tests appended. No existing test is modified.
- Contracts: the CLI contract gains `vlm-eval status [--quiet]` (spec "Contracts" table). No
  existing command, flag, default, output or exit code changes. This repo has no shared-contract
  package.

## Architecture changes
- `vlm_eval/cli.py`, just above `cmd_status` (line 1363): new `def _economics_line(data) -> str`.
  Its one-line docstring says that both the full report and `--quiet` print this line, so the two
  cannot drift.
- `vlm_eval/cli.py:1363-1368` (`cmd_status`): after `data, runs = dataset.DATA, runner.RUNS` and
  before `print(f"data: {data}")`, add `if a.quiet: print(_economics_line(data)); return` (written
  on separate lines). The docstring gains one sentence about `--quiet`.
- `vlm_eval/cli.py:1425-1426`: replace the two lines with `print(f"\n{_economics_line(data)}")`.
  The output bytes stay the same (Q2).
- `vlm_eval/cli.py:1313`: `cmd_status(_argparse.Namespace(quiet=False))` (Q3).
- `vlm_eval/cli.py:1902-1903`: between `add_parser("status", ...)` and `set_defaults`, add
  `s.add_argument("--quiet", action="store_true", help="print only the final summary line (the economics config line)")`.
  No `-q` (non-goal).

## Phased tasks
### Phase 1: status --quiet (sequential)
#### T1: add `--quiet` to `vlm-eval status`, test-first
- Action:
  1. Characterization (pins AC-4 before any code change): append
     `test_status_full_output_unchanged` to `tests/test_e2e.py`. The fixture is
     `data = tmp_path / "data"` (created, holding only `economics.json` with `{}`) and
     `runs = tmp_path / "runs"` (not created); `dataset.DATA` and `runner.RUNS` are monkeypatched
     to them. Run `cli.main(["status"])` and normalise the output with `str(data)`→`<DATA>` and
     `str(runs)`→`<RUNS>`. Run it once on the current code, copy the normalised stdout into the
     expected string literal, and run it again. It must pass on the unchanged code. Record the
     output.
  2. RED: append the other six tests from the AC coverage table. Each imports
     `from vlm_eval import cli` inside the test (local style, `tests/test_e2e.py:606`). Run
     `pytest -q tests/test_e2e.py -k "status_quiet or status_help_lists_quiet or sweep_status_report_stays_full or status_full_output_unchanged"`
     and record the output. Expected: the quiet and help tests fail, because `--quiet` is an
     unrecognised argument today (argparse exits 2). `test_sweep_status_report_stays_full` fails
     because the namespace has no `quiet`. `test_status_full_output_unchanged` passes.
  3. GREEN: make the edits listed in "Architecture changes" and re-run the same command. All seven
     must pass, and `test_status_full_output_unchanged` must pass with its literal untouched. If the
     literal would need editing, the full output changed: stop and report.
  4. Run the full checks in "Testing strategy".
- Module: `vlm_eval` (CLI entry point)
- Type: core
- Skills to use: none required (Python/argparse; the listed paved-path skills target TypeScript stacks)
- Owned paths: `vlm_eval/cli.py`, `tests/test_e2e.py`
- Depends-on: none
- Covers: AC-1, AC-2, AC-3, AC-4, AC-5, AC-6
- Known gotchas:
  - `cmd_sweep` calls `cmd_status` with a bare `Namespace()` (`vlm_eval/cli.py:1313`). If the
    handler reads `a.quiet` and that call is not updated, every `sweep` ends with `AttributeError`.
    Existing sweep tests stub `cmd_status` (`tests/test_e2e.py:344`, `:382`, `:496`, `:1417`), so
    they would not catch it. `test_sweep_status_report_stays_full` closes that gap.
  - Keep `a.quiet` as a plain attribute read so the AST guard test (`tests/test_e2e.py:1556`)
    checks it against the `status` parser. Do not use `getattr`.
  - `pipeline_config.load()` reads `dataset.DATA / "prompts.json"` and falls back to defaults when
    it is absent (`vlm_eval/dataset.py:103-107`). The characterization fixture therefore needs no
    prompts file, but its expected text includes the `describe()` output of the fallback config.
    Copy it from the real run; do not type it by hand.
  - The full report's last line starts with `\n` (blank line before it). Quiet mode prints the line
    without the leading newline. AC-1 compares non-empty lines; AC-2/AC-3 expect exactly one line.
  - Keep the diff minimal: no reformatting of untouched lines; `ruff format --check` must stay clean.
  - `docs/usage.md:25` is not changed (`--help` lists the flag; docs are not in the spec).
- Risk: low
- Acceptance:
  - Step 1: `pytest -q tests/test_e2e.py -k status_full_output_unchanged` → `1 passed` on the
    unchanged code (output recorded).
  - Step 2: the `-k` command from Action step 2 → the six new tests fail and the characterization
    test passes (output recorded).
  - Step 3: the same command → `7 passed`.
  - `pytest -q` → the whole suite passes. No existing test is modified (AC-4, including
    `test_every_subcommand_defines_the_flags_its_handler_reads`).
  - `ruff check vlm_eval tests scripts` → `All checks passed!`
  - `ruff format --check vlm_eval tests scripts` → no file would be reformatted.
  - `git diff --stat` touches only `vlm_eval/cli.py` and `tests/test_e2e.py`.

## Testing strategy
From `docs/design.md:196-202` (CI runs the same on Python 3.12 and 3.14), in an environment with
the package installed editable with the `dev` extra:
```bash
pytest -q
ruff check vlm_eval tests scripts
ruff format --check vlm_eval tests scripts
```
The suite is offline. No new dependency. `/sdd-engineering:run-plan` records the baseline before T1
starts.

## Risks & mitigations
- The full output changes by accident while the economics print is refactored → the
  characterization test is pinned before the edit (Q4).
- `sweep` breaks because its internal namespace has no `quiet` → handled by Q3 and proven by
  `test_sweep_status_report_stays_full`.
- Someone later appends a new section after the economics line, and AC-1 would then require quiet
  mode to follow it → the AC-1 test compares against the live last line of the full output, so that
  drift fails the suite rather than going unnoticed.

## Out of scope
- `-q`, `--quiet` on other subcommands, JSON output, a newly composed summary line (spec
  non-goals).
- Any change to the content or order of the full status report, or to what `sweep` prints.
- `docs/usage.md` / README updates (not required by the spec).
- stderr behaviour (spec EC-3).

## Red-flags check
- [x] Spec was ready (no open [NEEDS CLARIFICATION]; draft status authorized by the requester); no requirement added, dropped or reworded
- [x] No spec file created or edited
- [x] Execution mode set by the user (single-agent, one task) and the plan shaped for it
- [x] Every task has a `Covers:` line; every AC of the spec is covered by a task and a test
- [x] Dependencies form a DAG (one task, no dependencies)
- [x] Concurrent tasks have non-overlapping Owned paths (no concurrency)
- [x] Hotspot files: none of the listed kinds exist in this repo; `vlm_eval/cli.py` has one owner (T1)
- [x] Every Acceptance is measurable
- [x] No edits to existing shared contracts (the CLI contract only gains a flag, called out above)
