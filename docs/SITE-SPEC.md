# Catalog site specification

- Status: draft, before review
- Scope: `site/`, `scripts/build-index.mjs`, `.github/workflows/pages.yml`
- Look: dark first, navy and blue, Roboto and Roboto Mono, one gold action per screen. The page names its author and links to the portfolio. The header mark and the tab icon are the author's own logo.

## 1. Purpose

A developer finds a plugin, skill or agent, reads what it does, and copies one install command.
Installation itself stays in the Claude Code CLI. The site is static: no backend, accounts, ratings or download counters. Visits are counted by an external service (section 8).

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
| `#/visits/off`, `#/visits/on` | stop or resume counting visits from this browser |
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
- S13. Usable at 375 px width, with labelled controls and visible focus. Every dropdown is the shared `Dropdown` component built on Radix Select, never a bare `<select>`.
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

## 8. Visit counting and feedback

- S18. Visits are counted with [GoatCounter](https://www.goatcounter.com/help/privacy). It uses no cookies. It holds the IP address and browser name in memory for up to 8 hours to avoid counting a person twice, and does not save the address.
- S19. The site sends the opened screen (`/`, `/search`, `/plugin/<name>`, `/artifact/<id>`, `/whats-new`, `/getting-started`), the screen width and, for the first screen only, the address the visitor came from without its query. GoatCounter derives country, browser and system from the request. Search text and unknown names are never sent. The counter dashboard is https://marie-kam.goatcounter.com, private to the owner.
- S20. Events: `copy-add-marketplace` and `copy-install-<plugin>` after a successful copy, `click-github`, `click-feedback`. A copied command is interest, not an installation.
- S21. Nothing is sent outside the two public addresses (GitHub Pages and `devdigest-marketplace.vercel.app`), so previews and local runs are not counted. Nothing is sent inside a frame, or from a browser that reports automation. A blocked or failed counter does not affect the catalog.
- S22. `#/visits/off` stops counting in the current browser on the address where it is opened, and stores that choice there. Browsers keep storage apart per address, so it has to be opened on each of the two. If the browser refuses to save it, the choice lasts until the tab is closed. If a saved choice cannot be read, nothing is counted. Nothing else about counting is stored in the browser.
- S23. "Leave feedback" in the footer and on plugin pages opens a public GitHub issue form with the plugin name filled in.
- S24. The plugins themselves send nothing.

## 9. Numbers for the owner

- S25. `#/stats` shows visits and downloads to the owner only. It is not in the menu, and its code and the public files hold no numbers. The server part (`site/api/stats/`, code in `site/server/`) runs on `devdigest-marketplace.vercel.app`; the GitHub Pages copy links there. Before each answer the server asks GitHub whose token it holds and reads no number until GitHub names the owner. Answers are not cached.
- S26. The owner signs in through a private GitHub App installed on this repository with one permission, Administration: read, which GitHub requires for download numbers. The sign-in uses state and PKCE. The GitHub token lives for at most 8 hours in an encrypted cookie that scripts cannot read; it is not stored on the server, and signing out withdraws it; if GitHub does not confirm that, the page says so and does not claim a sign-out. Any other account gets no session. Two secrets exist only in the production settings on Vercel: `STATS_GITHUB_SECRET` (client secret of the app) and `STATS_COUNTER_KEY` (GoatCounter key, "Read statistics" only). Without them the page says that it is not set up. Previews never get them. A failed sign-in says so in a visible message, and a refused secret has its own message; our own log line holds only a fixed reason, never a code, token or secret. Vercel's request log does show the one-time code of a sign-in to the owner of the project; it is spent at once and useless without the verifier in the cookie.
- S27. Downloads are GitHub clones of the last 14 days, all GitHub keeps. They come last and have no total, because most of them are probably programs: they jump on the days we push and almost stop on days without a push. GitHub does not say who downloads, so this is not proven. Known downloads of our own workflows are subtracted by estimate and the release day is marked. Website builds on Vercel and our own copies are not subtracted. Opened pages and copied install commands lead the page. Visits are counted since 2026-12-28 00:00 in Los Angeles, the time zone of the counter, after our own checks. The list of days starts with the first download. A counter that fails is asked once more; if one source stays down, the other is still shown.
