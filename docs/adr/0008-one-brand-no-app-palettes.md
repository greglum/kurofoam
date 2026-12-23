# ADR 0008: One brand, no app palettes

- **Status:** Accepted (2026-12-23, Kurofoam v0.6.0)
- **Decision owner:** Greg Lum

## Context

Kurofoam ships one brand in two surfaces and four appearances. The build checks every color pair for contrast and every chart set for separation.

Some apps have their own approved palette. The question was whether such an app should be able to load that palette into Kurofoam and keep the components, the agent guide, and the checks.

## Decision

Not yet. An app uses a Kurofoam surface as it is, or it does not use Kurofoam for color.

1. Kurofoam adds no theme file, override API, or extra surface for an app's brand.
2. An app that redefines a Kurofoam color in its own stylesheet is outside the contract. The contrast and chart checks do not cover that color.
3. An app with its own palette keeps it. Its `DESIGN.md` wins on color, and the agent workflow, the layout rules, and `kurofoam check` still apply.

## Why

- No app needs it today. The apps that use Kurofoam use its surfaces unchanged.
- The checks are the point of the system. A palette that skips them would carry the Kurofoam name without what the name promises.
- A safe version needs a palette compiler that apps can run, a public Swift palette type, and room in two budgets that are nearly spent: core CSS size and package size. That is a release of its own.

## Revisit when

An app is ready to adopt Kurofoam's components and needs its own colors. The likely design is a palette file with the same roles and appearances, checked by the same gates, and emitted as CSS and Swift.
