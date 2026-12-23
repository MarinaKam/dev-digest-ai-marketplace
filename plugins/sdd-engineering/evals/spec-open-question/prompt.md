---
max_turns: 100
timeout_seconds: 900
allowed_tools: ["Read", "Glob", "Grep", "Write", "Edit", "Agent", "Skill", "Bash(node --test)", "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)", "Bash(git rev-parse *)"]
tags: ["shared"]
---

Read CLAUDE.md and the utility. Ask sdd-engineering:spec-creator to specify a display label fallback in docs/specs/labels.md. The fallback text and whether blank input includes whitespace are undecided. Ask the blocking question or record the open question; do not choose for me.
