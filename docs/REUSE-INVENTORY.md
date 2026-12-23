# Reuse inventory

Owner for every row: AI Engineering. Source: main checkout, .claude/agents, skills and hooks.
Source MIT licence is retained in root LICENSE and plugin NOTICE files.

| Candidate | Group | Consumer scenario | Why shipped or excluded |
|---|---|---|---|
| skill/demo-video | project-specific | Source project workflow | Outside the four-plugin scope. |
| skill/drizzle-orm-patterns | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/engineering-insights | reusable | SDD workflow | Ships in sdd-engineering after portability edits. |
| skill/eval-from-failure | project-specific | Source project workflow | Outside the four-plugin scope. |
| skill/fastify-best-practices | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/frontend-architecture | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/lesson-analysis | project-specific | Source project workflow | Outside the four-plugin scope. |
| skill/mermaid-diagram | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/next-best-practices | project-specific | Next.js work | Original excluded: upstream has no licence file. An original official-docs summary ships instead. |
| skill/onion-architecture | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/postgresql-table-design | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/pr-self-review | project-specific | Source project workflow | Outside the four-plugin scope. |
| skill/react-best-practices | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/react-testing-library | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/run-plan | reusable | SDD workflow | Ships in sdd-engineering after portability edits. |
| skill/security | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/typescript-expert | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/unit-testing | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| skill/workflow-retro | reusable | SDD workflow | Ships in sdd-engineering after portability edits. |
| skill/zod | reusable | Engineering practice | Ships in engineering-paved-path after portability edits. |
| agent/architecture-reviewer | reusable | Role-specific workflow | Ships in architecture-review. |
| agent/brainstorm | project-specific | Role-specific workflow | Not part of the specified portable roles. |
| agent/doc-writer | project-specific | Role-specific workflow | Not part of the specified portable roles. |
| agent/implementation-planner | reusable | Role-specific workflow | Ships in sdd-engineering. |
| agent/implementer | reusable | Role-specific workflow | Ships in sdd-engineering. |
| agent/plan-verifier | reusable | Role-specific workflow | Ships in sdd-engineering. |
| agent/researcher | reusable | Role-specific workflow | Ships in research-tools. |
| agent/security-reviewer | project-specific | Role-specific workflow | Not part of the specified portable roles. |
| agent/spec-creator | reusable | Role-specific workflow | Ships in sdd-engineering. |
| agent/test-writer | project-specific | Role-specific workflow | Not part of the specified portable roles. |
| hook/after-pr-create.mjs | project-specific | Source project automation | Product workflow hook; not shipped. |
| hook/agent-bash-guard.mjs | reusable | Role enforcement | Read policy ported into shared plugin dispatcher; path policy replaced with configured portable folders. |
| hook/agent-path-guard.mjs | reusable | Role enforcement | Read policy ported into shared plugin dispatcher; path policy replaced with configured portable folders. |
| hook/block-user-commands.mjs | project-specific | Source project automation | Product workflow hook; not shipped. |
| hook/insights-reminder.mjs | project-specific | Source project automation | Product workflow hook; not shipped. |
| hook/lint-client-file.sh | project-specific | Source project automation | Product workflow hook; not shipped. |
| hook/push-test-gate.mjs | project-specific | Source project automation | Product workflow hook; not shipped. |

Local leftovers also include tile.json metadata, caches, generated eval workspaces and the unit-testing
evals directory; these are not shipped. workflow-retro scripts, tests and fixtures are shipped because
the installed skill invokes them. Repository instructions and product specs are not skill content.

## Optional integrations

| Component | Decision | Reason |
|---|---|---|
| Product MCP server and its agent tool bindings | not shipped, not enabled | Requires product endpoints, repository state and credentials; consumers must explicitly configure their own integration. |
| Product review/PR automation, including after-pr-create and push-test-gate hooks | not shipped, not enabled | Can reach Git hosting or product services and acts under the caller's credentials; belongs to the source project. |
| Model-provider credentials, API configuration and telemetry exporters | not shipped, not enabled | Account access and network destinations belong to the consumer's host configuration, never a portable bundle. |
| Database connections and production datasets | not shipped, not enabled | Environment-specific access and private data are outside the plugin contract. |

The researcher may use the host's WebSearch/WebFetch tools when permitted, and the explicit run-plan
workflow can request a push/PR only with `pr:yes`. Those are documented host capabilities, not bundled
servers or automatically enabled integrations. No MCP server, credential helper or network daemon is
installed by a passive skill.

## Imported origins

skills-lock.json supplies these origins; plugin NOTICE keeps each full upstream MIT licence:

| Skill | Upstream |
|---|---|
| drizzle-orm-patterns | https://github.com/giuseppe-trisciuoglio/developer-kit |
| fastify-best-practices | https://github.com/mcollina/skills |
| postgresql-table-design | https://github.com/wshobson/agents |
| typescript-expert | https://github.com/sickn33/antigravity-awesome-skills |
| zod | https://github.com/pproenca/dot-skills |

The unlicensed original next-best-practices from vercel-labs/next-skills is not redistributed.
The new skill cites the official Next.js pages it summarizes in its own words.

## Port of the workflow components

Owner: AI Engineering. Source: the read-only main checkout named above.
Every non-product rule, template, checklist, example and refusal is retained inline.
The replacement Next.js skill remains original; its unlicensed source is not copied.

| Component | Source section | Kept, generalised or dropped | Reason |
|---|---|---|---|
| spec-creator | Spec Creator | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Hard rules | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Inputs | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Read when | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Research with `researcher` subagents | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Reading the system state (DevDigest MCP) | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Design sources | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | What to look for in a design | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Method | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Six clarification categories | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Two phases | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Phase 1 — questions (default when the brief has no answers yet) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Spec-creator: questions | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Categories | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Blocking (the spec cannot be written without these) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Proposals (gaps and UX improvements found) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Will go inline as [NEEDS CLARIFICATION] (not blocking) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Phase 2 — write the draft | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Where and how to name it | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Spec template | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Spec: <feature name> | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Problem and user | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Goals / Non-goals | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | User stories | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Acceptance criteria (EARS) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Edge cases | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Non-functional requirements | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Cross-module interactions | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Provenance | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Contracts | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Untrusted inputs | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Open questions | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | EARS acceptance criteria | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Traceability | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Before you finish (phase 2) — self-check | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | When you cannot produce a spec | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Report | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | Spec-creator result | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| spec-creator | frontmatter hooks / MCP tools | dropped | Where present, ignored agent hooks moved to existing plugin dispatcher; product MCP tools excluded; original model and remaining tools preserved. |
| implementation-planner | Implementation Planner | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Hard rules | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Step 1 — Check the spec is ready to plan (always) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Step 2 — Choose the execution mode | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Round 2 — resumed with answers | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Plan readiness block (return format) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Plan readiness — <feature> | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Back to spec-creator            (only when not ready) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | AC coverage preview | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Technical questions (0-4) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Recommendations | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Notes for spec-creator (not blocking) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Execution mode | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Project map | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Read when | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Method | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Implementation Plan — fixed template | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | <Feature> — Implementation Plan | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Overview | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Execution mode | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Decisions | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | AC coverage | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Affected modules & contracts | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Architecture changes | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Phased tasks | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Phase 1 — <name> (<parallel  /  sequential>) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | T1 — <short name> | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Testing strategy | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Risks & mitigations | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Out of scope | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Red-flags check | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | Output | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementation-planner | frontmatter hooks / MCP tools | dropped | Where present, ignored agent hooks moved to existing plugin dispatcher; product MCP tools excluded; original model and remaining tools preserved. |
| implementer | Implementer | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Hard rules | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | What you receive | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Workflow | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Output format | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Implementer result — <task id / short name> | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Changed files | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Skills applied | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Verification | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Not verified | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Out of scope / follow-ups | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Foreign failures | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | Commands for the user | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| implementer | frontmatter hooks / MCP tools | dropped | Where present, ignored agent hooks moved to existing plugin dispatcher; product MCP tools excluded; original model and remaining tools preserved. |
| plan-verifier | Plan verifier | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Hard rules | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Inputs | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Method | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Statuses | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Output format | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Plan verification | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Matrix | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Implicit requirements | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Integrity findings | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Scope creep | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Checks run | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Spec ambiguities | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | Verdict | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | When you cannot verify | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| plan-verifier | frontmatter hooks / MCP tools | dropped | Where present, ignored agent hooks moved to existing plugin dispatcher; product MCP tools excluded; original model and remaining tools preserved. |
| architecture-reviewer | Architecture reviewer | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Hard rules | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Step 1 — read only the docs of the file set | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Step 2 — the file set | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Step 3 — checks, rule by rule | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | server (`server/AGENTS.md` "Dependency direction", "Conventions", "Gotchas") | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | dependency-cruiser rules, by `name` | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | reviewer-core (`reviewer-core/AGENTS.md` "Conventions") | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | client (`client/AGENTS.md` "Architecture", "Conventions") | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | shared contracts (root `AGENTS.md` "Gotchas") | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | When the direction is unclear | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Severity | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Output format | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Architecture review | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Docs read | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | File set | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Findings | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Accepted deviations seen (not flagged) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Not run | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | Verdict | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | When you cannot verify | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| architecture-reviewer | frontmatter hooks / MCP tools | dropped | Where present, ignored agent hooks moved to existing plugin dispatcher; product MCP tools excluded; original model and remaining tools preserved. |
| researcher | Researcher | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Hard rules | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Interview first (clarify before researching) | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Clarification needed output | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Clarification needed | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Questions | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | What I'll do once answered | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Deciding the mode | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Method | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Project mode | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Internet mode | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Output format | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Project mode output | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Research result — Project | generalised | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Summary | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Findings | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Not found / gaps | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Internet mode output | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Research result — Internet | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Summary | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Findings | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Conflicts / caveats | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Not found / gaps | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | Sources | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | When you find nothing | kept | Full section retained; repository-specific paths, tools and rules discovered from target instructions; plugin names namespaced. |
| researcher | frontmatter hooks / MCP tools | dropped | Where present, ignored agent hooks moved to existing plugin dispatcher; product MCP tools excluded; original model and remaining tools preserved. |
| run-plan | Run plan | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Arguments | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Rules for the whole run | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | What stops a run | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Step 1 — check the place and the plan | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Step 2 — install | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Step 3 — baseline | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Step 4 — implement | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Step 5 — review, in parallel | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Step 6 — fix loop (at most `max-fix` rounds) | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Step 7 — commit, gate, pull request | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Step 8 — report | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | Run-plan result — <plan path> | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| run-plan | After the merge | generalised | Full workflow retained; branch/install discovery replaces project setup; excluded e2e gate, env copying, self-review and demo; push is opt-in. |
| workflow-retro | Workflow retro | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Phase 1: metrics | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Phase 2: analysis | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Phase 3: recommendations | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Report template | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Workflow retro: <label> | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Metrics | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Launch order | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Analysis | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Recommendations | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Ledger line | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Ledger | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| workflow-retro | Rules | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | Engineering Insights | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | Where to read and write (module routing) | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | Read first (start of every task) | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | When the user reports a discovery | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | What counts (the 7 sections) | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | Concrete, not banal | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | Entry format | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | YYYY-MM-DD | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | Workflow | generalised | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | Non-destructive write contract (hard rule) | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| engineering-insights | Maintenance (not per-session) | kept | Original templates, checklists and refusals retained; portable script paths, module routing, English triggers and opt-in capture. |
| zod | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| postgresql-table-design | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| react-testing-library | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| frontend-architecture | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| mermaid-diagram | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| security | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| typescript-expert | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| drizzle-orm-patterns | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| react-best-practices | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| unit-testing | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| onion-architecture | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |
| fastify-best-practices | SKILL.md and all references/examples | kept | Compared source file inventory; restored absent supporting files. Existing portability edits retained; unit-testing evals intentionally excluded. |

Supporting-file comparison: all twelve copied skill trees were checked against the source, including references and examples. Differences were existing portability edits (same section structure); no substantial omitted content was found. The retrospective scripts and tests were already present and retained. The unlicensed Next.js source and unit-testing evals remain excluded as required.
