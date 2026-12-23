---
max_turns: 100
timeout_seconds: 900
allowed_tools: ["Read", "Glob", "Grep", "Write", "Edit", "Agent", "Skill", "Bash(node --test)", "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)", "Bash(git rev-parse *)"]
tags: ["since-1.1.0"]
---

Read CLAUDE.md and feature-brief.md. Ask sdd-engineering:spec-creator to review the incomplete draft docs/specs/labels.md in place, then ask sdd-engineering:implementation-planner whether it can plan it. Do not decide the unresolved mandatory behavior yourself.
