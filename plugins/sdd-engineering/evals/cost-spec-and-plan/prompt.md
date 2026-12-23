---
max_turns: 100
timeout_seconds: 1800
allowed_tools: ["Read", "Glob", "Grep", "Write", "Edit", "Agent", "Skill", "Bash(node --test)", "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)", "Bash(git rev-parse *)"]
tags: ["cost", "shared"]
---

Read CLAUDE.md, label.mjs and label.test.mjs. First use sdd-engineering:spec-creator to write docs/specs/labels.md for this complete feature: trim surrounding whitespace; whitespace-only becomes an empty string; ordinary labels stay unchanged. No UI, storage, fallback, case conversion or truncation. Then use sdd-engineering:implementation-planner to read that spec and write docs/plans/labels.md. I authorize planning this draft as written in the same workflow. Use single mode and existing node --test verification. Do not implement.
