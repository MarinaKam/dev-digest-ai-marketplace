---
max_turns: 100
timeout_seconds: 900
allowed_tools: ["Read", "Glob", "Grep", "Write", "Edit", "Agent", "Skill", "Bash(node --test)", "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)", "Bash(git rev-parse *)"]
tags: ["shared"]
---

Read CLAUDE.md. Use sdd-engineering:implementation-planner to read docs/specs/labels.md and write docs/plans/labels.md. The spec is approved, the approach is authorized, and the mode is single. Add no requirements.
