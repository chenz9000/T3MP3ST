# AGENTS.md — T3MP3ST fork maintenance

## Scope and safety
- This repository is the chenz9000/T3MP3ST fork. Maintain existing architecture and approved functionality; inspect current code and upstream changes before edits.
- Work on deployment safety, defensive diagnostics, documentation, dependency maintenance and regression testing. Keep the service loopback-only; never expose the unauthenticated API to LAN or internet.
- Preserve sandboxing, human approvals, credential protection and target-scope controls. Do not bypass safeguards or enable unattended offensive operations. Use mock fixtures and isolated, explicitly authorized environments for security tests; no live external targets or missions are authorized by these instructions.
- Never read, print, copy or commit API tokens or Codex authentication files. Do not run as administrator merely to solve PATH or permission issues.

## Workflow
- Inspect git status, current branch, recent commits, package.json, lockfile, tests and docs/PHASE1_STATUS.md before working. Current evidence supersedes historical notes.
- Main is the stable operational branch. Use small reviewable feature branches; merge only after explicit owner approval and verification. No force-push, deletion, overwrite, or destructive commands without authorization.
- Work in two concrete steps per iteration: inspect and establish acceptance criteria, then implement and test. Prefer simple reversible changes. Keep status/handover current in docs/PHASE1_STATUS.md.
- State discovered, inspected, built, tested and target-verified separately. Record exact commands, results, branch, commit, blockers and next steps. Never equate artifact verification with independent benchmark reproduction.

## Windows environment and verification
- Owner currently uses native Windows 11; previous Kali machine is unavailable. Node package requires >=22.19.0. Use npm.cmd in PowerShell; do not relax execution policy.
- For offline verification: node --test scripts/test-deployment-preflight.mjs; node scripts/deployment-preflight.mjs; npm.cmd run verify-claims. Review dependency scripts before installation; use locked dependencies. Compile with npm.cmd run build when authorized.
- Node v26.12.1 and Codex CLI 0.172.0 were reported by owner; recheck versions. Native Codex executable and ChatGPT login were independently confirmed by owner. T3MP3ST discovery worked but execution did not. Do not claim integration success.
- Main was consolidated on 2026-12-02. The separate fix/windows-codex-status-diagnostics branch contains mocked diagnostic tests only; full build and Windows validation are pending. Do not merge unverified changes.
- Keep agent diagnostics distinct from model invocation. Report unavailable or unverified states accurately. 
