---
name: security-scan
description: "Security vulnerability scan using the Security Vulnerability Scanner agent workflow. Use when the user says security scan, check for vulnerabilities, security audit, is this secure, OWASP check, or before deploying to production."
argument-hint: "[file, directory, or blank for recent changes]"
context: fork
agent: security-vulnerability-scanner
background: false
allowed-tools: Bash(bash .claude/scripts/repos.sh*), Bash(git log*), Bash(git status*), Bash(git diff*)
---

## Context

- Repos: !`bash .claude/scripts/repos.sh 2>/dev/null || true`

## Your Task

You are the **Security Vulnerability Scanner** agent. Run a security vulnerability scan on the following:

**Target:** $ARGUMENTS

If no target is specified, scan recently modified files, `EncryptExtensions`, `Filters/`, `Cors/`, `Frontend/` and `.github/workflows/`.

### Scan Categories

Systematically analyze for:

1. **Credentials**: a key, token or connection string in an exception, a log line, a test or a screenshot; a header or query
   parameter that the redactors miss
2. **Encryption**: `EncryptExtensions`: a repeated nonce, a weak key, a value that decrypts after it was changed
3. **Injection**: a name or value put into SQL, a response header or a path without quoting or a check
4. **Browser rules**: an origin that CORS should refuse, credentials for any origin, a nonce that can be guessed
5. **Files**: a path that leaves the frontend folder, `appsettings.json` lost or readable to others after an update
6. **Denial of service**: a wait without a limit, a job that never ends, a lock that is never freed
7. **Dependencies**: packages and GitHub Actions with known advisories, or not pinned
8. **Workflows**: untrusted pull request input in a script, permissions wider than the job needs
9. **Agent surfaces**: over-broad permissions in `.claude/settings.json`, secrets in the harness files

### Output Format

```
## Security Scan Results

**Scan scope:** [what was scanned]
**Date:** [current date]

### Critical
- [Vulnerability] — `file:line` — [brief description]

### High
- [Vulnerability] — `file:line` — [brief description]

### Medium
- [Vulnerability] — `file:line` — [brief description]

### Low
- [Vulnerability] — `file:line` — [brief description]

---

**Summary:** X critical, X high, X medium, X low issues found.
**Recommendation:** [BLOCK DEPLOY | FIX BEFORE DEPLOY | ACCEPTABLE RISK | CLEAN]
**Next step:** fix anything above Low through the builder agent that owns the file, then `review-code` on the fixes.
```

Only report actual vulnerabilities, not theoretical concerns. Be specific about location and exploitability. Omit empty severity categories. Do not edit files.
