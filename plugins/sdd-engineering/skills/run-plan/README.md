# run-plan

Use only on an explicit request to execute an existing plan. See [SKILL.md](SKILL.md)
for the workflow and the plugin README for the complete spec-to-verification flow.

```text
/sdd-engineering:run-plan plan:docs/plans/feature.md mode:single max-fix:2
/sdd-engineering:run-plan plan:docs/plans/feature.md pr:yes
```

The plan supplies the dependency graph and Owned paths. The coordinator works on a feature
branch, delegates tasks to `sdd-engineering:implementer`, runs discovered checks, then calls
`architecture-review:architecture-reviewer` and `sdd-engineering:plan-verifier`.
At most three corrective rounds are allowed. It reports unresolved checks and findings.
Without pr:yes, the workflow does not push or open a pull request.
