# Cost baseline

Measured on 2026-12-22 with Claude Code 2.1.347 and `sdd-engineering` 1.0.0 (release candidate).

Public per-run evidence: [baseline](evidence/cost-baseline.json) and
[optimized](evidence/cost-optimized.json), including full commits, metrics and all grader verdicts.
Resolved models: `claude-sonnet-5-5` (main session), `claude-opus-5-5` (agents).

## Result

One change, loading the engineering skills on demand instead of preloading them, lowered the cost per
successful workflow from **$0.79 to $0.58 (about 27%)**. The quality gate held: 3 of 3 runs passed before
and after, with no critical miss. Latency did not change measurably.

## Scenario

`plugins/sdd-engineering/evals/cost-spec-and-plan`: in a small Node project with its own `CLAUDE.md` and
tests, the user asks for a spec and then a plan of one small feature. Two agents do the work,
`sdd-engineering:spec-creator` and `sdd-engineering:implementation-planner`. Nothing is implemented.

Quality gate, all deterministic: both agents were called, both files exist at the documented paths, the
spec has numbered acceptance criteria, the plan cites the spec and its criteria, no product file was edited.
A later comparison of the six workspaces with the fixture confirmed that only `docs/` was added.

| Condition | Value |
|---|---|
| Main session model | Sonnet (`sonnet`), both agents on Opus (`model: opus` in their files) |
| Runs | 3 per variant, one after another |
| Before | commit `e522a4c`, skills preloaded through the agents' `skills:` list |
| After | commit `ae138cd`, skills loaded only when a stated condition holds |
| Session | no user settings, no other plugins, no MCP servers, fresh workspace per run |

## The change

| Agent | Agent prompt | Skills preloaded on every run |
|---|---:|---:|
| `spec-creator` | 21 KB | 54 KB (6 skills) |
| `implementation-planner` | 19 KB | 44 KB (4 skills) |

The first candidate was to move duplicated instructions out of the prompts. It would have saved about 4 KB,
so the larger source of unused context was chosen. Model, routing and the evals stayed the same.

## Numbers

Median with the range in brackets.

| Metric | Before | After |
|---|---:|---:|
| Cost per run | $0.803 [0.684, 0.888] | $0.553 [0.525, 0.661] |
| Cost per successful workflow | $0.791 | $0.580 |
| Part spent by the two agents (Opus) | $0.591 [0.574, 0.694] | $0.443 [0.417, 0.554] |
| Part spent by the main session (Sonnet) | $0.194 [0.110, 0.211] | $0.108 [0.107, 0.110] |
| Cache write tokens | 102,741 [76,027, 127,244] | 48,906 [48,267, 77,374] |
| Cache read tokens | 516,196 [444,888, 533,368] | 453,362 [395,225, 483,034] |
| Output tokens | 12,984 [11,893, 13,195] | 12,607 [12,570, 13,532] |
| Input tokens outside the cache | 30 [30, 32] | 32 [30, 34] |
| API calls | 15 [15, 16] | 16 [15, 17] |
| Tool calls | 19 [19, 20] | 20 [20, 21] |
| Wall clock | 124 s [109, 132] | 115 s [114, 125] |
| Pass rate | 3/3 | 3/3 |
| Critical misses | 0 | 0 |

The highest cost after the change is below the lowest cost before it, for the total and for the agents alone.
By the rule of the specification (D11) that is a saving outside the spread of the runs.

## How far to trust it

- Three runs per variant is a small sample. Read 27% as "roughly a quarter", not as an exact figure.
- The main session became cheaper too, although the change does not touch it. That part is probably prompt
  cache luck. For the two agents alone the median fell by about 25%.
- The scenario needs none of the engineering skills. A feature that needs several of them saves less,
  because the agent then loads them.
- Costs are list prices reported by Claude Code, not an invoice.
- Wall clock of the three runs before the change was taken from file timestamps, accurate to a few seconds:
  the runner recorded only the last turn at that time and was fixed afterwards.

## Repeat it

```bash
node scripts/run-evals.mjs --cases cost-spec-and-plan --runs 3 --model sonnet --max-cost 25 --label <name> --output evals-results/<name>.json
node scripts/compare-runs.mjs evals-results/<before>.json evals-results/<after>.json
```

Every run is a real model session and uses the plan limits or the API budget.
