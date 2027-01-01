# LetsDate

@AGENTS.md

`AGENTS.md` holds the loop, the landing rules, the layout and the invariants. `REVIEW.md` holds what a review checks. This file holds only what
Claude Code needs on top.

## Rules

- Run the loop without being asked: `start-work` before the first edit, `review-code` after the last one, `finish-work` before saying
  anything is done. Say in one line which step you are on.
- Look up a library, framework or service in its current docs (Context7, Microsoft Learn) before you code against it.
- Larger tasks go to their builder agent. Small ones are built in the main session.
- Ask questions as a choice of options with a recommendation first.
- Apply `unslop` to every commit message, plan, doc and comment.

## Agents

| Agent | Role | Model |
|---|---|---|
| `feature-planner` | drafts plans, read-only | fable |
| `backend-architect` | `Backend/`: services, tables, migrations, chat hubs, API | opus |
| `frontend-developer` | `Frontend/`: pages, theme, chat client | opus |
| `clean-code-architect` | refactoring, tests and docs across folders | opus |
| `devops-automator` | `Docker/` and `.github/` | opus |
| `deepdive` | finds root causes, read-only | fable |
| `security-vulnerability-scanner` | security audit, read-only | fable |

An API change goes from `backend-architect` to `frontend-developer`, with the generated client. A finding of `deepdive` or the scanner goes to the
builder that owns the file, then to `review-code`.
