# Phase 1 — deployment safety and Windows compatibility
Baseline: c040afd9771ce4f4cb22907ed5016b688cfd8550. Main remains unchanged.
## Implemented
- Read-only deployment preflight: blocks non-loopback bind, invalid port, unsupported Node and unknown configuration; flags approval and dependency posture. Does not launch the server or execute security tools.
- Existing doctor uses Windows where.exe instead of Unix which on Windows; Unix behavior unchanged.
- Six dependency-free regression tests for normal, unsafe and unknown configuration and redaction.
## Use
From repository root: `node scripts/deployment-preflight.mjs` or add `--json`.
Run tests: `node --test scripts/test-deployment-preflight.mjs`.
The preflight is advisory, not an enforced runtime security boundary. On Node versions without util.parseEnv, an existing .env blocks rather than guessing. Process environment takes precedence.
## Verification
Linux Node 24.22.3: six tests passed; default CLI exit 0; wildcard bind exit 1. Baseline artifact checks 24/24. No live mission, provider, or server started. Native Windows not verified; dependencies not installed.
## Outstanding
Native Windows target verification; review authentication boundary, credential handling, durable audit and cancellation semantics before any shared deployment. No new offensive capability, automatic installation, scope expansion or engine changes. Existing server remains unauthenticated; do not expose it.
## AI handover
Continue this branch, inspect diff and status before edits. Preserve main and existing tests. First verify Windows preflight and doctor output; then design and test an authenticated local control boundary without changing mission behavior. Do not merge without owner approval.
