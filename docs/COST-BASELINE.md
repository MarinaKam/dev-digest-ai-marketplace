# Cost baseline

Status: **not measured yet**. No model calls have been run for this report.

## Method

Use the fixed `cost-spec-and-plan` case, its fixture, graders and the same exact model for both
variants. Baseline: committed T1–T5 at 1.0.0. Candidate: only move duplicated and rarely needed
agent instructions to references read on demand. Keep routing, models and behavior unchanged.
Do not call the current portable rewrite a measured optimization.

After explicit authorization, run at least three times per variant with the same --model, --runs,
--case and --max-cost. Keep the baseline commit, candidate commit, plugin versions, CLI version,
fixture identity and model identifier beside the private JSON results. Record whether the working
tree was dirty. Exclude expected-failure coverage checks from the shared quality comparison.

Record input/output/cache creation/cache read tokens, API calls, tool calls, per-run cost and
latency, median and min/max range, pass rate, critical errors, and cost per successful workflow.
Cost per successful workflow = total spend including failed runs / successful runs; undefined
when none pass. A critical error is any failed mandatory grader. Do not estimate missing telemetry.

Ship the instruction change only when pass rate does not drop, no new critical miss appears,
and cost or latency improves beyond the observed spread. Overlapping ranges are inconclusive.
No measurable saving is a valid result; then do not ship the change for a cost claim.

| Variant | Commit/model | Runs | Cost/latency median and range | Pass rate | Critical errors | Cost/success |
|---|---|---|---|---|---|---|
| Baseline | pending | 0 | not measured | not measured | not measured | not measured |
| Candidate | pending | 0 | not measured | not measured | not measured | not measured |

Verdict: not measured yet.

## Runner and comparison

After authorization to spend, select cases with `--cases cost-spec-and-plan` (the
single-case `--case` alias remains supported), set `--label baseline` and
`--output evals-results/baseline.json`. Repeat for the candidate with the same
model, fixture and graders. Output files are created exclusively, never replaced.
The runner retains the caller's login environment, excludes settings sources and
MCP servers, and records the init event's plugins, agents and skills. An unexpected,
missing or duplicate plugin fails that run. Default timeout is 900 seconds;
`cost-spec-and-plan` allows 1800 seconds; cases allow 100 coordinator turns.

An incomplete session fails but retains its reported spend. The next run proceeds
until the budget is exhausted or two sessions consecutively fail to start. A killed
session without authoritative cost has unknown spend: its remaining budget cap is
reserved, never presented as measured cost. Such telemetry cannot support a saving.
Tokens and cost by model come from `modelUsage`; streamed main/subagent response IDs
and tool-use IDs are deduplicated for API/tool counts. No prices are guessed.

Print the comparison table without calling a model:

```sh
node scripts/compare-runs.mjs evals-results/baseline.json evals-results/candidate.json
```

The comparison includes failed runs in spend, excludes version-tagged expected
failures, checks fixture/graders fingerprints and model identity, and requires at
least three runs per shared case. Missing telemetry produces an inconclusive
verdict. Actual CLI subagent telemetry and authentication remain unverified until
an authorized live run; synthetic tests prove parsing and accounting only.
