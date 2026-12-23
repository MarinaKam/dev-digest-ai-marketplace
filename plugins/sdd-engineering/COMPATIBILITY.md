# Compatibility

Requires Claude Code 2.1.269 or later and Node.js 22 or later for scripts.
Version-constrained plugin dependencies require Claude Code 2.1.110; the documented
`claude plugin eval` command requires 2.1.269, which sets this distribution's minimum.
See the [CLI changelog](https://code.claude.com/docs/en/changelog).
Tested CLI version: 2.1.347. The minimum itself has not been separately rehearsed.
Repository instructions take precedence over practice suggestions. No MCP server or credential is required.
Model access follows the agent frontmatter (Opus for specification and planning, Sonnet for implementation and review).

Version 1.1.0 adds requirement coverage; older specs without the table remain readable and
receive a requirement-to-criterion check by reading. Dependency ranges are unchanged.
