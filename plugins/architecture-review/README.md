# architecture-review

Review changed files against written repository architecture rules.

Owner: AI Engineering.

Install from the marketplace with `/plugin install architecture-review@dev-digest-ai-marketplace`, then `/reload-plugins`.

Give `architecture-review:architecture-reviewer` the changed file list and intent. It uses Read, Glob and Grep only. It writes nothing and cites repository rules; missing rules are reported explicitly.
