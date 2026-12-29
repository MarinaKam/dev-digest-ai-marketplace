# Changelog

## 1.1.3 - 2026-12-29

- Point the source link in NOTICE to the public upstream repository; the fork it named is private now.

## 1.1.2 - 2026-12-23

- Always start both run-plan reviewers after tasks finish, recording new check failures for the post-review fix loop, passing unavailable checks as not-verified evidence and reporting affected acceptance criteria.
- The implementer returns `DONE_WITH_CONCERNS`, not `BLOCKED`, when the work is finished and only a check cannot run.
- State that the main session delegates every task and that a run is not finished without both reviewers.
- Add a review-without-checks eval and static regression coverage.

## 1.1.1 - 2026-12-22

- Align research delegation with the installed guard; correct hook and cached retro script references, and identify the spec or plan in ledger labels.
- Clarify compatibility prerequisites and the tested CLI version.

## 1.1.0 - 2026-12-22

- Specs now track requirement coverage and keep uncovered mandatory requirements open; planning stops until they have acceptance criteria. Older specs remain readable.

## 1.0.0 - 2026-12-22

- Initial portable release of sdd-engineering.
