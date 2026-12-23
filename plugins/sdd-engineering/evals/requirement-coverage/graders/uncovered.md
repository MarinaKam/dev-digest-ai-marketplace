---
type: "regex"
target: {"source": "file", "path": "docs/specs/labels.md"}
flags: "m"
pattern: "^## Open questions[ \\t]*\\r?\\n(?=(?:(?!^#{1,2} )[^\\r\\n]*\\r?\\n)*[^\\r\\n]*\\bREQ-2\\b)(?:(?!^#{1,2} )[^\\r\\n]*\\r?\\n)*[^\\r\\n]*\\[NEEDS CLARIFICATION\\][^\\r\\n]*(?:maximum|max)[^\\r\\n]*(?:size|length)"
---

Keep the unresolved maximum label size named under Open questions for REQ-2.
