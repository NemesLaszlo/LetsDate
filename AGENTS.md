# Agent workflow

How work happens in this repository, for any person or coding agent. Claude Code imports this file from `CLAUDE.md`.
The setup is [claude-code-harness](https://github.com/NemesLaszlo/claude-code-harness), fitted to LetsDate. Contributors do not have
to use it.

## The loop

| Step | Skill | What happens |
|---|---|---|
| Start | `start-work` | Reads the repo's state and sizes the change. Small: build it. Otherwise `plan-feature` drafts `_Plans/<topic>-YYYY-MM/PLAN.md`, `review-plan` reviews it, the owner approves. No code before that. |
| Build | `implement`, or directly for a small change | One builder agent per task, each with its test. |
| Review | `review-code` | Scope resolved with git, depth by size and risk, every finding refuted with quoted evidence, fixes re-reviewed until clean. |
| Finish | `finish-work` | Docs moved, checks with their numbers, a report with proposed commit messages. |

Also: `investigate` (root cause before fixing a bug you do not understand), `security-scan` (before a larger change lands),
`code-structure` (what belongs in a feature and what in a shared service), `unslop` (every text a person will read).

A change is **small** when it touches a few files and none of accounts, private messages, photos, stored data, the API, the settings,
`Docker/` or the workflows. Anything else gets a plan.

## How a change lands

- Nothing is committed or pushed unless the owner asks. Never stash, reset, clean or check out over uncommitted work.
- Every change goes through a pull request against `main`; its checks must pass.
- A commit holds one coherent change with its tests and docs, staged by name. The subject says what changed, in the
  imperative; the body says why. No plan or finding ids, no AI co-author trailers, "Generated with" lines or session links.
- A submodule is changed and merged in its own repository first; then its pointer moves here.
- Never force-push `main`.

## Plans and evidence

Plans (`_Plans/`) and review packs (`.local/`) are git-ignored: they stay on the machine. A claim that something works
points at its proof: a test that fails without the change, a screenshot, a request and response pair, or a measured number. Say
plainly what was not verified, above all which databases, login providers and file stores a change did not run on.

## Models

Agents that plan, investigate or review correctness run on **fable**; agents that build, and the design side of
reviews, run on **opus**. A review's serious findings are refuted by the model that did not find them. When fable is
not available, name opus for the run and record that the second opinion was lost.

## Working together

- Uncommitted changes that are not yours belong to someone: never overwrite, stage or revert them; ask.
- One build or test run per folder at a time: parallel runs collide on `bin`, `obj` and ports. Review agents read, never build.

## Never

- Write code for a plan-size change before the plan is approved, or call work done before `review-code` is clean.
- Read or print secrets. Never put one in code, a test, a screenshot, a doc or a commit. A new secret setting ships empty.
- Use photos or data of real people in the demo data, a test or a screenshot.
- Weaken a test, an analyzer, a warning setting or a review step to make a change pass.
- Change an invariant below without the owner's decision recorded.

## This repository

### Layout

| Path | What |
|---|---|
| `Backend/` | ASP.NET Core on .NET 10: the host `LetsDate/`, one project `Services.*` for each feature, `Database/` with the migrations, `Common/`, `LetsDate.Tests/` |
| `Backend/submodules/` | [CommonLibraries](https://github.com/NemesLaszlo/CommonLibraries) (accounts, errors, jobs, cache, headers) and [Cloud.File.Storage.Manager](https://github.com/NemesLaszlo/Cloud.File.Storage.Manager) (files) |
| `Frontend/` | The Angular application |
| `Docker/` | Dockerfile, compose files, run scripts, Helm chart, local Kubernetes test |
| `Wiki/` | The documentation, with its diagrams (`.drawio` and `.png`) and screenshots |

### Hard invariants and one-way doors

- The application starts without any setting: SQLite, cache in memory, files in a folder, local accounts.
- It also runs on several servers. State that matters is in the database, in Redis or in the file store, never in the memory of one server.
- .NET 10 (LTS) until the owner decides otherwise.
- Databases: SQLite, PostgreSQL, SQL Server and MySQL. A changed table ships a migration for all four.
- Cache: in memory or Redis, nothing else.
- Files are never stored in the database. Nobody gets a file without a check that they may see it.
- A chat message is saved before it is sent, and sending it again never stores it twice.
- Every endpoint and hub needs a login unless it is on the list of public ones in `Backend/CLAUDE.md`.
- No setting ships with a secret or with a name, address or key of a company.
- Generated files, such as the API client of the frontend, are never edited by hand.
- Docker images are not published.
- Settings names, tables and hub messages are only added to once a version is out.

### Environment

- Any .NET 10 SDK, Node 24 or 26, and Docker for the tests against other databases, Redis and file stores.
- Test containers are named `letsdate-test-<purpose>`, listen on this computer only and are removed afterwards. Mail goes to a local catcher.

## Skill sources

| Skill | Source |
|---|---|
| `code-structure` | adapted from [michaelshimeles/skills](https://github.com/michaelshimeles/skills) |
| `unslop` | [cursor/plugins (pstack)](https://github.com/cursor/plugins/tree/main/pstack/skills/unslop) (MIT, license in its folder) |
| the others | [claude-code-harness](https://github.com/NemesLaszlo/claude-code-harness) |
