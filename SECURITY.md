# Security Policy

## Reporting a Vulnerability

If you discover a security issue in Kurofoam (such as XSS in the theme bootstrap script, unsafe URL/HTML handling, supply-chain drift, or secret exposure), contact the maintainer directly via GitHub security advisories or private email listed in commit metadata (`greg.lum@pm.me`) instead of opening a public issue.

## Security Design and Trust Boundaries

- **Zero runtime dependency surface:** `@greglum/kurofoam`, Swift module `Kurofoam`, and Rust crate `kurofoam-tokens` declare zero third-party runtime dependencies (`devDependencies` pins only `typescript` in `package-lock.json` for CI verification).
- **Safe Rust:** `crates/kurofoam-tokens` enforces `#![forbid(unsafe_code)]` at compile time.
- **FOUC Init Script (`createKurofoamInitScript`):** Validates `storageKey` against `^[a-zA-Z0-9._:-]{1,64}$`, validates default surface/theme/contrast/density values against frozen allowlists, and serializes configuration via `JSON.stringify` without dynamic `eval` or HTML interpolation.
- **DOM Safety:** Files under `web/` and `specimen/` avoid `innerHTML`, `outerHTML`, `document.write`, and `eval()`, and `test/tokens.test.mjs` asserts that no file under `web/` or `specimen/` uses `.innerHTML` or `eval()`.
- **Secrets and CI Pinning:** Automated workflows enforce `gitleaks`, CodeQL, `zizmor`, `actionlint`, prohibited 1Password (`op` URI scheme) secret checks, and GitHub Actions pinned to full 40-character commit SHAs. Every workflow sets top-level `permissions: {}` and grants only the per-job scopes needed (`contents: read` in CI, plus `security-events: write`, `id-token: write`, `issues: write`, and `pull-requests: write` only on the security, Scorecard, hygiene, and AI review jobs that require them).
