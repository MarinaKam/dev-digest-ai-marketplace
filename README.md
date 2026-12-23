# Engineering plugin marketplace

Four versioned Claude Code plugins for specification, implementation, research and review.
Owner: AI Engineering. [Browse the catalog](https://marinakam.github.io/dev-digest-ai-marketplace/).

| Plugin | Purpose |
|---|---|
| sdd-engineering | Spec, plan, implementation, review and acceptance verification |
| engineering-paved-path | 13 focused engineering practice skills |
| research-tools | Read-only researcher with source citations |
| architecture-review | Read-only review against written repository architecture rules |

```text
sdd-engineering@1.1.2
├── engineering-paved-path@^1.0.0
├── research-tools@^1.0.0
└── architecture-review@^1.0.0
    └── engineering-paved-path@^1.0.0
```

## Quick start

See [minimum versions and tested compatibility](docs/PLUGIN-GUIDELINES.md#minimum-versions) for Claude Code and Node.js requirements. In your target repository, start Claude Code and run slash commands inside its session.
Run commands beginning with `claude` or `npm` in your shell:

```text
/plugin marketplace add MarinaKam/dev-digest-ai-marketplace
/plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
/reload-plugins
```

Then ask: "Use sdd-engineering:spec-creator to specify trimming whitespace from display labels.
Ask about unclear behavior before writing the spec."

The default spec location is `docs/specs/`; plans go to `docs/plans/`.
See the [complete workflow](plugins/sdd-engineering/README.md).
Installing sdd-engineering brings the three dependencies. Each version is a git tag of this repository.

## Update and rollback

```text
/plugin marketplace update dev-digest-ai-marketplace
/plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
/reload-plugins
```

Record all four versions after an update. Rollback removes the consumer and dependencies,
adds the separately published stable catalog, then installs and reloads from it.
The stable channel is the reviewed [`channels/stable/marketplace.json`](channels/stable/marketplace.json)
file on `main`, with four 1.0.0 tag and commit pins. Add it from your shell:

```sh
claude plugin marketplace add https://raw.githubusercontent.com/MarinaKam/dev-digest-ai-marketplace/main/channels/stable/marketplace.json
```
Follow [the release and rollback steps](docs/RELEASES.md).

## Auto-update

Auto-update is off by default for this marketplace. To opt in for the project, merge this entry
into the target repository's `.claude/settings.json` (preserve its other settings):

```json
{
  "extraKnownMarketplaces": {
    "dev-digest-ai-marketplace": {
      "source": { "source": "github", "repo": "MarinaKam/dev-digest-ai-marketplace" },
      "autoUpdate": true
    }
  }
}
```

Accept the workspace trust dialog, then check `/plugin` → Marketplaces → this marketplace.
Run `/reload-plugins` to load an updated copy in an existing session.
See the [official setting reference](https://code.claude.com/docs/en/settings-reference#extraknownmarketplaces).

## Develop

See [CONTRIBUTING.md](CONTRIBUTING.md), [plugin guidelines](docs/PLUGIN-GUIDELINES.md),
[security boundaries](docs/SECURITY.md) and [reuse inventory](docs/REUSE-INVENTORY.md).
Run `npm run lint`, `npm test`, and `npm run evals:dry-run`. CI never calls a model.
The [cost experiment](docs/COST-BASELINE.md) holds measured numbers before and after one optimization;
behavior eval results are in the [release evidence](docs/RELEASES.md#evidence).
