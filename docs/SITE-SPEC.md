# Catalog site specification

- Status: draft, before review
- Scope: `site/`, `scripts/build-index.mjs`, `.github/workflows/pages.yml`
- Look: dark first, navy and blue, Roboto and Roboto Mono, one gold action per screen. The page names its author and links to the portfolio. The header mark and the tab icon are the author's own logo.

## 1. Purpose

A developer finds a plugin, skill or agent, reads what it does, and copies one install command.
Installation itself stays in the Claude Code CLI. The site is static: no backend, accounts, ratings or download counters.

## 2. Index

- S1. `scripts/build-index.mjs` (Node) reads the catalog, plugin manifests, README, CHANGELOG, COMPATIBILITY and the frontmatter and body of every skill, agent and hook, and writes `site/public/index.json`, `releases.json`, `stats.json` and `bodies/<id>.json`.
- S2. The repository is the only data source. Nothing on the site is typed in by hand, and an empty catalog builds and renders an empty state.
- S3. An index entry holds: id, kind, name, plugin, version, owner, description, keywords, compatibility, dependencies, component list, tools (agents), source path, install command.
- S4. Generated files and `site/dist/` are not committed. The index is rebuilt before `dev` and `build`.
- S5. A malformed manifest or frontmatter fails the build and names the file.

## 3. Screens (hash routes)

| Route | Content |
|---|---|
| `#/` | hero with search, keyword chips, count tiles, the plugins, what is new |
| `#/search?q=&kind=&keyword=&owner=&plugin=&sort=` | result cards, facets, sort by relevance, name or date; the state lives in the URL |
| `#/plugin/<name>` | version, owner, compatibility, dependencies with links, contents, README, changelog, install command |
| `#/artifact/<id>` | description, parent plugin, how to call it, tools, body |
| `#/whats-new` | releases from the changelogs |
| `#/getting-started` | add the marketplace, install, update, roll back, each with a copy button |

An unknown route or id shows a not-found state with a way back.

## 4. Behaviour

- S6. Search runs in the browser with MiniSearch over name, description, keywords, README and component bodies, with prefix and fuzzy matching; a name match ranks above a body match.
- S7. The install command on every card and page is `/plugin install <plugin>@dev-digest-ai-marketplace`. For a skill or an agent it installs the parent plugin and says so. Copying shows a confirmation, and a failed copy says so.
- S8. Markdown is rendered with `marked` and always passed through `DOMPurify`. A test feeds a script tag, an event handler and a `javascript:` link.
- S9. `Ctrl/Cmd+K` opens a command palette that works from the keyboard. Escape closes it and returns the focus.
- S10. Dark theme by default, light theme on request, remembered in the browser.
- S11. Loading, load error (with retry), no results and empty catalog are separate states.
- S12. All interface strings are in one file, `site/src/i18n/en.ts`.
- S13. Usable at 375 px width, with labelled controls and visible focus.
- S14. Not in this version: dependency graph drawing, collections, RSS, semantic search.

## 5. Build and deployment

- S15. React, TypeScript, Vite in `site/`, with its own lock file. `npm run dev`, `build`, `preview`, `test`, `typecheck`.
- S16. The site build is its own job in the pull request checks. `pages.yml` rebuilds the index and the site on every push to `main` and publishes `site/dist` through GitHub Actions.
- S17. The base path works both at `/dev-digest-ai-marketplace/` and locally.

## 6. Acceptance criteria

- SC1. The counts on the home page equal the files in `plugins/`; version and dependencies equal the manifests (a test compares them).
- SC2. Searching for `architecture` returns the reviewer agent, the architecture plugin and the architecture skills.
- SC3. The copied command installs the plugin.
- SC4. Every route in section 3 opens from a pasted link on the published site.
- SC5. The published site shows the version from `main` after a release without manual steps.

## 7. Decisions after review

- One artifact per plugin, per `SKILL.md`, per agent file and per `hooks/hooks.json`. Supporting files are not counted.
- "Nothing typed in by hand" (S2) is about catalog data. Interface text lives in `en.ts`.
- Release dates come from changelog headings (`## 1.0.0 - 2026-12-22`). An entry without a date sorts last, then by name.
- The install command works after the marketplace is added, so the detail page and Getting started show both steps.
- Only the main catalog feeds the public index.
