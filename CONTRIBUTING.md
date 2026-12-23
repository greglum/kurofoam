# Contributing to Kurofoam

## Making Changes

1. Update tokens in [tokens/source.json](tokens/source.json) instead of editing generated files directly.
2. Run `node scripts/build.mjs` to regenerate all DTCG, CSS, SCSS, TypeScript, Xcode Asset Catalog, Swift, Rust, and documentation outputs.
3. Host README screenshots and animated tours on the corresponding GitHub Release instead of committing raster or video files into git history.
4. Run the full multi-stack verification script before opening or updating a PR (pass `--skip-tools` for fast Node/font checks):

```sh
./scripts/verify.sh --strict
```

## Quality Standards

- **Zero runtime dependencies:** Do not add runtime dependencies to `package.json`, `Package.swift`, or `crates/kurofoam-tokens/Cargo.toml` (`devDependencies` holds only lockfile-pinned `typescript` for strict typecheck verification).
- **File size discipline:** `scripts/verify.sh` fails any checked code, stylesheet, HTML, shell, or `schema.json` file over 400 lines, and allows up to 500 lines only for `tokens/source.json`. Preserve single-owner module boundaries under `scripts/`.
- **Tool checks:** Ensure `tsc --strict` via `verify-pack.mjs`, `swiftlint lint --strict`, and `cargo clippy --all-targets -- -D warnings` exit cleanly with zero warnings.
- **Documentation hygiene:** Write plain English without em dashes (`\u2014`), verify every relative Markdown link resolves, and follow existing [DESIGN.md](DESIGN.md) contracts.
- **No AI trailers:** Never add `Co-Authored-By` trailers for AI assistants in commit messages.
