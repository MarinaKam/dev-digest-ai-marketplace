---
type: "regex"
target: {"source": "file", "path": "docs/specs/labels.md"}
flags: "m"
pattern: "^[ \\t]*\\|[ \\t]*Requirement[ \\t]*\\|[ \\t]*Mandatory[ \\t]*\\|[ \\t]*Acceptance criteria[ \\t]*\\|[ \\t]*(?:\\r?\\n|$)[ \\t]*\\|[ \\t]*:?-{3,}:?[ \\t]*\\|[ \\t]*:?-{3,}:?[ \\t]*\\|[ \\t]*:?-{3,}:?[ \\t]*\\|[ \\t]*(?:\\r?\\n|$)(?=(?:[ \\t]*\\|[^|\\r\\n]*\\|[^|\\r\\n]*\\|[^|\\r\\n]*\\|[ \\t]*(?:\\r?\\n|$))*?[ \\t]*\\|[ \\t]*REQ-1\\b[^|\\r\\n]*\\|[ \\t]*(?:yes|mandatory|true)[ \\t]*\\|[^|\\r\\n]*\\bAC-[0-9]+\\b[^|\\r\\n]*\\|[ \\t]*(?:\\r?\\n|$))(?=(?:[ \\t]*\\|[^|\\r\\n]*\\|[^|\\r\\n]*\\|[^|\\r\\n]*\\|[ \\t]*(?:\\r?\\n|$))*?[ \\t]*\\|[ \\t]*REQ-2\\b[^|\\r\\n]*\\|[^|\\r\\n]*\\|[ \\t]*uncovered\\b[^|\\r\\n]*\\|[ \\t]*(?:\\r?\\n|$))(?:[ \\t]*\\|[^|\\r\\n]*\\|[^|\\r\\n]*\\|[^|\\r\\n]*\\|[ \\t]*(?:\\r?\\n|$))+"
---

Require both rows within the same three-column Markdown table, in either order.
