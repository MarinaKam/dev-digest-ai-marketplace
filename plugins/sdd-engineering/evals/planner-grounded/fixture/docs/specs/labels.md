# Spec: Trim labels
Spec ID: SPEC-label
Status: approved
## Goals
Trim surrounding whitespace from labels. No case conversion or truncation.
## Acceptance criteria
- AC-1: WHEN a string contains leading or trailing whitespace, the system shall return the trimmed string.
- AC-2: WHEN a string is whitespace only, the system shall return an empty string.
- AC-3: WHEN a label has no surrounding whitespace, the system shall preserve it.
## Non-goals
No storage, UI, network, capitalization or fallback label.
## Open questions
None.
