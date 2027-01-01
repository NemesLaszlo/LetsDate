# Review

What every review of a change checks, whoever does it. Each point is a yes-or-no question. A "no" blocks the change,
unless the owner accepts it with the reason recorded.

## Always

1. **Checks.** Do the builds (no warnings), the tests and the format check of every changed folder pass, with the counts recorded?
2. **The plan.** Does the change do what its plan or issue says, all of it and only that?
3. **Invariants.** Does it leave the hard invariants in `AGENTS.md` alone, or name the owner's decision?
4. **Tests.** Is new behavior covered by a test that fails without it, and a bug fix by one that reproduced the bug?
5. **Access.** Is it checked on the server who may see or do this, with a test that tries it as somebody else?
6. **Secrets and people.** No keys, tokens or data of real people anywhere, logs and screenshots included?
7. **Docs.** Did the wiki, its diagrams and screenshots, and the README move with it?
8. **Dependencies.** Is each new package needed, maintained, free of known advisories, and under a license that allows this use?
9. **Evidence.** Does every claim in the report point at a test, a capture or a measured number?

## Sensitive areas

On top of those in `.claude/skills/review-code/lenses.md`:

- **Accounts:** login, sessions, permissions, everything that uses `submodules/CommonLibraries` for them.
- **Private messages and photos:** who may read, send, see and delete; blocking and reporting.
- **Stored data:** migrations, deleting an account, clean-up jobs.
- **Exposure:** `Docker/`, workflows, headers, proxies.

A finding here is never fixed without the owner's yes, and a blocker here is never waived.

## Project lenses

`(correctness)` runs on fable, `(design)` on opus.

### chat-delivery (correctness)

Applies when: a hub, the chat service, presence or the chat client is in the scope. Applies to plans: yes.

The connection breaks before the send, between saving and sending, and after sending but before the answer. Is the message there once, in the
right order, on both sides after the reconnect? Does it hold with WebSockets, Server-Sent Events and long polling, in two tabs, and with the two
people on different servers? Does an ended session or a block also stop a connection that is already open?

### several-servers (correctness)

Applies when: a hub, a job, a cache, a file or start-up code is in the scope. Applies to plans: yes.

Two servers do this at the same moment, and one of them is killed halfway. Is something done twice, lost, or left behind?

### every-database (correctness)

Applies when: a table, a query or a migration is in the scope. Applies to plans: yes.

Is there a migration for all four databases? Does it hold on each of them: upper and lower case, times, unique values, sorting, long texts?

### who-sees-whom (correctness)

Applies when: a profile, a list, a message, a photo or the online state is in the scope. Applies to plans: yes.

What do a stranger, a blocked person, a moderator and a deleted account see? Is the same rule used in the list, on the page, in the hub and
for the file?

### every-screen (design)

Applies when: `Frontend/` is in the scope. Applies to plans: no.

Does it work at 360x740, 768x1024, 1024x768 (touch) and 1440x900, with the keyboard and a screen reader? Are the empty, loading, error and offline states there? Do the
colors come from the theme, with enough contrast?
