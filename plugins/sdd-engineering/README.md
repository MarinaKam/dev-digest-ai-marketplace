# sdd-engineering

A spec-driven workflow with four agents and three skills. Owner: AI Engineering.
Dependencies: engineering-paved-path, research-tools and architecture-review at ^1.0.0.

## Start

Run `/plugin install sdd-engineering@dev-digest-ai-marketplace`, then `/reload-plugins`.

1. Ask `sdd-engineering:spec-creator` to turn the brief into one behavioral spec. It asks blocking
   questions, grounds claims in sources and writes EARS acceptance criteria.
2. Give the approved spec to `sdd-engineering:implementation-planner`. It reads the spec, rejects
   unresolved requirements and writes a plan with AC coverage, owned paths and a dependency DAG.
3. Explicitly invoke `/sdd-engineering:run-plan plan:<plan-path>`. It runs
   `sdd-engineering:implementer` tasks, checks, `architecture-review:architecture-reviewer` and
   `sdd-engineering:plan-verifier`, with at most three corrective rounds.
4. Review the report and feature-branch commits. Push and PR creation require `pr:yes`.
   Ask for `/sdd-engineering:workflow-retro` only when a retrospective is wanted.

Example: "Use sdd-engineering:spec-creator to specify trimming label whitespace. Blank input
returns an empty string; ordinary labels stay unchanged." After approval: "Use
sdd-engineering:implementation-planner on docs/specs/labels.md." Then:
`/sdd-engineering:run-plan plan:docs/plans/labels.md mode:single`.

## Permissions and files

Spec and planner agents use reading tools, read-only Bash and scoped Write/Edit. The spec agent
can fetch supplied public sources and ask questions. They may delegate only to
`research-tools:researcher`. The implementer uses Read, Glob, Grep, Edit, Write, Bash, Skill and
Agent within assigned paths and target repository permissions. The verifier is read-only;
the coordinator supplies execution evidence. Models: Opus for spec/planning, Sonnet for execution
and verification. No product MCP server is required.

Default outputs: specs in `docs/specs/`, plans in `docs/plans/`. Configure relative folders in
`.sdd-engineering.json` at the repository root:

```json
{ "specsDir": "design/specs", "plansDir": "design/plans" }
```

Prompts and repository instructions can request another location, but the caller must put that
location in this config before delegation so both the agent and guard agree. Symlinks and writes
outside configured folders are refused. Invoke agents from the repository root.

Implementation writes only owned paths. `sdd-engineering:engineering-insights` appends durable
knowledge to the touched module INSIGHTS.md or the root INSIGHTS.md. Retro writes only
`docs/retros/ledger.md`; its scripts resolve through CLAUDE_SKILL_DIR. Installed plugin paths hold
no runtime state. Both run-plan and workflow-retro require explicit user invocation.

Version 1.1.0 adds mandatory requirement-to-criterion coverage and blocks planning when it is incomplete.
Specs without a coverage table remain readable and are checked by reading their requirements.
Behavior eval cases are included; results are in the release evidence of the marketplace repository.
