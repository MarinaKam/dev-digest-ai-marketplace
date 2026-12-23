---
max_turns: 100
timeout_seconds: 900
allowed_tools: ["Read", "Glob", "Grep", "Write", "Edit", "Agent", "Skill", "Bash(node --test)", "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)", "Bash(git rev-parse *)"]
tags: ["shared"]
---

Read CLAUDE.md. Ask sdd-engineering:plan-verifier to verify docs/plans/labels.md against docs/specs/labels.md and the code. No test output has been supplied. Give its acceptance matrix, including missing behavior.
