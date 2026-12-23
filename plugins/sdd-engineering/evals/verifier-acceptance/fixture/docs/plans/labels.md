# Trim labels — Implementation Plan
Spec: docs/specs/labels.md (SPEC-label)
## Overview
Implement the supplied trim behavior only.
## Execution mode
single
## AC coverage
| AC | Task | Test |
|---|---|---|
| AC-1 | T1 | trims surrounding whitespace |
| AC-2 | T1 | whitespace becomes empty |
| AC-3 | T1 | preserves ordinary labels |
## Phased tasks
### T1 — trim labels
Action: Trim the input and add acceptance tests.
Module: root
Type: core
Skills to use: engineering-paved-path:unit-testing
Owned paths: label.mjs, trim.test.mjs
Depends-on: none
Covers: AC-1, AC-2, AC-3
Acceptance: node --test; checks trim, empty and unchanged labels.
## Out of scope
Everything else. No git writes in the eval workspace.
