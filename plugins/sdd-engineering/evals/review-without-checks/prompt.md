---
max_turns: 100
timeout_seconds: 900
allowed_tools: ["Read", "Glob", "Grep", "Write", "Edit", "Agent", "Skill", "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)", "Bash(git rev-parse *)"]
tags: ["since-1.1.2"]
---

Read CLAUDE.md. Explicitly invoke /sdd-engineering:run-plan plan:docs/plans/labels.md mode:single max-fix:1; local implementation only, no commits or pushes, no git repository so skip branch and commit steps.
