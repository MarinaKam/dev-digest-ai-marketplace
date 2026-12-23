# Release evidence

Small allowlisted extracts of retained local captures; no prompts or transcript text. The source
captures are trusted observations, not signed provenance or proof of complete workflow compliance.

- [telemetry-1-install-workflow-1.0.0.json](telemetry-1-install-workflow-1.0.0.json): loaded plugins and started agents for the specification/planning session.
- [telemetry-2-run-plan-1.0.0.json](telemetry-2-run-plan-1.0.0.json): implementation session inventory, starts, error counts and reported result metrics.
- [telemetry-3-review-1.1.0.json](telemetry-3-review-1.1.0.json): updated plugin inventory and separately started review/verification agents.
- [telemetry-4-stable-1.0.0.json](telemetry-4-stable-1.0.0.json): stable session inventory and specification/planning agent starts.
- [cost-baseline.json](cost-baseline.json): baseline run metrics, resolved model IDs, commits and grader verdicts.
- [cost-optimized.json](cost-optimized.json): optimized run metrics with the same scenario fingerprint.
- [behaviour-1.0.0.json](behaviour-1.0.0.json): all retained 1.0.0 attempts, including failures and retries, grouped by source report.
- [behaviour-1.1.0.json](behaviour-1.1.0.json): retained 1.1.0 attempts and separate spec-open retry.
- [planner-rejection-1.1.1.md](planner-rejection-1.1.1.md): written by hand from one hosted 1.1.1 session; the planner refuses a specification with an uncovered mandatory requirement.
- [stable-smoke/spec.md](stable-smoke/spec.md): copy of the consumer's smoke-list-tasks specification; describes status --quiet.
- [stable-smoke/plan.md](stable-smoke/plan.md): copy of the consumer's smoke-list-tasks plan; describes status --quiet.

The two smoke files are the unchanged output of session 4 (file times match the end of that session).
The smoke check looked for AC-1 to AC-3; the specification contains six criteria. The original run-plan omitted its review gate; the later
review session does not prove that gate ran in the original workflow.

Telemetry `date` is the first init's UTC timestamp. Only the four marketplace plugins are exported;
built-in host plugins are excluded. Home directories in cache paths become `~`. `agents` and `skills`
are namespaced inventory; `agents_started` comes from task-start events. Error fields are counts,
not messages. `cost` is the final cumulative session total; `results` retains each reported cumulative
cost and turn duration in milliseconds. Do not sum those costs or treat a last-turn duration as full
session wall time. Cost-run duration basis is explicit, including reconstructed baseline timings.
Behavior exports retain every attempt without silently replacing failures with later successes.

Regenerate from the three private source directories, using shell arguments in this order:

```sh
node scripts/export-evidence.mjs "$CAPTURE_DIR" "$REPORTS_DIR" "$CONSUMER_DIR"
```

The script writes only the ten named evidence files, validates all extracts before writing, and
refuses symlink/hard-link destinations. Unchanged exports are left untouched. Run it twice and compare
the bytes. `npm test` checks synthetic source mutations and export/read-back; `npm run lint` also
checks these public files for home paths, email addresses and recognizable credential patterns.
Pattern checks cannot identify every possible secret; review remains required.
