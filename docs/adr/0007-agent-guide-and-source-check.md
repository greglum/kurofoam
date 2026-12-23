# ADR 0007: Generated agent guide and source check

- **Status:** Accepted (2026-12-23, Kurofoam v0.6.0)
- **Decision owner:** Greg Lum

## Context

Agents build much of the UI that uses Kurofoam. The old guidance was one long `DESIGN.md` with no full class list, no Swift API list, and nothing to run afterward. [The research note](../research/agent-ready-design-systems.md) covers what other teams measured.

## Decision

1. **One hand-written source.** `agents/usage.json` holds the rules and one line per class and Swift API. `scripts/emit-agents.mjs` turns it into `skills/kurofoam/`. The build fails if a shipped class is undocumented, or a documented class or Swift API does not exist.
2. **A complete class list.** `web/patterns.css` adds the page layout, type, navigation, menu, and form pieces that agents otherwise invent. `specimen/patterns.html` proves a full screen needs no custom CSS.
3. **One command.** `kurofoam check <paths>` reports raw colors, unknown classes and tokens, retired names, and ruled-out styling. It reads its class list from the shipped CSS. Exit codes separate clean (0), findings (1), and could not check (2).

## Rejected

- **MCP server:** a second thing to run and version, with no gain shown over files and a command at this size.
- **YAML tokens in `DESIGN.md`:** a second copy of the token source.
- **Bare `npx kurofoam`:** if the package is not installed, npm looks up that unscoped name, which this project does not own.

## Limits

- The check uses patterns, not a parser. It cannot judge hierarchy, layout, or copy.
- A color assigned to a custom property in a stylesheet counts as a definition, so the check will not stop an app from defining its own palette.
- Kurofoam has no supported way for an app to add its own brand palette. [ADR 0008](0008-one-brand-no-app-palettes.md) records that decision.

## One small test

On 2026-12-22, fresh agents using the same model (Claude Sonnet) built the same order-packing page from one brief. Each had only an installed package and a short `AGENTS.md`.

| | v0.5.0 with its `DESIGN.md` | First guide | Revised guide |
| --- | --- | --- | --- |
| Custom CSS declarations | 208 | 36 | 34 |
| Custom CSS bytes | 7,152 | 1,172 | 1,302 |
| `kurofoam check` findings | 0 | 0 | 0 |
| axe violations over five views | 0 | 0 | 0 |
| Page overflow at 320px | None | None | None |
| Agent tokens | 117,516 | 111,324 | 112,336 |
| Agent time | 3m 48s | 7m 11s | 8m 40s |

Together, the guide and `patterns.css` cut invented CSS by about 84% and token use by about 4%. The test cannot separate the two. They did not make agents faster: both guided runs took about twice as long. Both ran the check and wrote their own script tests.

The first guided page also looked worse than the unguided one. `--kf-gap` was inherited, so one wide page gap spread to every group inside it. Fixing that, and adding a page shape and spacing rules, gave the revised result. The agents also found that component `display` rules defeated the `hidden` attribute.

This is one run per version, judged by the author. It shows less invention, not better design in general.
