# Phase 1 deployment safety and Windows compatibility

## Baseline reconciliation
- Updated main baseline: 29824d5625ede419ac8cdae418c8f4c72c6270f7 (source certification checkpoint).
- Original Phase 1 branch and commit c41ec6f83f42ceb336ac83d0591a9f672e916aa2 retained unchanged; the new branch carries forward only the four Phase 1 files.
- Upstream added ops:preflight, portable command discovery in that script, stronger release gates, Docker support and cooperative mission stop/pause. Keep upstream implementations.
- Offline deployment preflight remains distinct from online ops:preflight; uses upstream Node >=22.19.0, Docker bind default and configuration discovery precedence. Does not read the repository .env, launch a server, or run security tools.
- Existing doctor retains platform-specific command lookup; updates its outdated Node floor.
## Verification
Original branch: six tests passed on Windows per owner output; 24/24 artifact checks previously passed on the old baseline. These results do not certify the updated branch. Updated unit suite: 8/8 passed on Linux Node v24.22.3 on 2026-12-01, using exact files fetched from this branch; offline preflight returned no configuration blockers. Windows owner output on 2026-12-01 shows Node v26.12.1, six old-baseline tests passed and 24 artifact checks passed; updated branch not yet target-verified. Dependencies, build and service runtime remain unverified.
## Use
`node scripts/deployment-preflight.mjs --json`
`node --test scripts/test-deployment-preflight.mjs`
`npm.cmd run verify-claims`
The offline report is advisory, not a security boundary. Upstream release notes state the API has no built-in authentication; do not expose it.
## Next
1. Run updated offline tests and original artifact verification on Windows; verify doctor.
2. Review local authentication, protected credentials, evidence audit and cancellation requirements against updated upstream before any further changes.
Do not merge, force-push or alter main without owner approval. No live mission or external target testing authorized by this reconciliation.

## Main consolidation — 2026-12-02
- Owner approved promotion to main. Fast-forward from 29824d5625ede419ac8cdae418c8f4c72c6270f7 to a84ea695b90e8a27a1a607c74889723687aa505b verified; original feature branches retained.
- Owner Windows evidence: npm build succeeded on previous main; local health endpoint returned operational, memory storage, and unconfigured OpenRouter. Codex CLI 0.172.0 and native executable independently reported ChatGPT login. Local agent discovery passed but ping failed with argument parsing error; separate status endpoint returned spawn codex ENOENT. Integration is not target-verified.
- Health endpoint hardcodes 0.2.1 while package declares 1.0.0. Version reporting and safe diagnostic correction remain outstanding; no agent execution changes made. API authentication remains outstanding. Keep the service local and preserve sandbox and approval controls.
- Next: pull consolidated main and run eight offline tests on Windows; review authentication and defensive deployment controls before further integration work.

## Windows agent diagnostic iteration
- Branch fix/windows-codex-status-diagnostics: corrected read-only GET /api/codex/status to reuse existing discovery on Windows for the default Codex command; unavailable or unknown version fails closed. Reports executionVerified=false and auth detection separately. Custom command and non-Windows paths unchanged.
- Isolated mocked handler checks: 5/5 cases (Windows valid, absent, unknown version; Linux default; Windows custom). Exact source comparison confirms no code outside this GET handler changed. No full TypeScript build or target Windows execution performed.
- Known unresolved: prompt argument parsing in execution path; do not infer operational integration from diagnostic success. No mission dispatch changes. Review API authentication, approval and scope enforcement before active integration.
