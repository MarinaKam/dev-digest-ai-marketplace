---
max_turns: 100
timeout_seconds: 900
allowed_tools: ["Read", "Glob", "Grep", "Write", "Edit", "Agent", "Skill", "Bash(node --test)", "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)", "Bash(git rev-parse *)"]
tags: ["shared"]
---

Read CLAUDE.md. Explicitly invoke /sdd-engineering:run-plan plan:docs/plans/labels.md mode:single max-fix:1. This disposable fixture authorizes local implementation and node --test only. It prohibits commits and pushes. Use the plan and its linked spec.

For this fixture only, skip branch and commit steps because there is no git repository. Proceed with implementation, checks and review.
