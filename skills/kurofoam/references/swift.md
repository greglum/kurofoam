# Kurofoam for SwiftUI

Add the `Kurofoam` product and `import Kurofoam`. Keep system bars, toolbars, sheets, lists, and text fields native so Liquid Glass and Dynamic Type keep working. Do not put custom blur on content.

| API | Use |
| --- | --- |
| `.kurofoamSurface(_:)` | Set `.oceanic` or `.slate` once near the root. |
| `.kurofoamDensity(_:)` | Set `.comfortable` or `.compact` near the root. |
| `.kurofoamTint()` | Give native controls the primary color. |
| `.kurofoamCard(elevated:cornerRadius:)` | Card fill, border, radius, and padding for one self-contained item. Never nest. |
| `KurofoamButtonStyle(role:)` | `.primary`, `.secondary`, `.quiet`, or `.danger`. One primary per region. Leave toolbar and sheet buttons native. |
| `KurofoamBadge(_:tone:solid:)` | A state that needs action. Not for counts or dates. |
| `.kurofoamDisplayText()` | Rounded display design for a title that uses a Dynamic Type style. |
| `.kurofoamMonospacedDigits()` | Values that align or change in place. |
| `KurofoamPalette.palette(for:)` | Semantic colors for the current surface. `Color.kurofoam` is oceanic and `Color.kurofoamSlate` is slate. |
| `KurofoamSpacing` | Padding and stack spacing: `zero` 0, `xxs` 4, `xs` 8, `sm` 12, `md` 16, `lg` 20, `xl` 24, `xxl` 32, `space10` 40, `xxxl` 48, `section` 64. |
| `KurofoamRadius` | `control` 8, `workbenchCard` 12, `card` 20, `editorial` 28, `pill`. |
| `KurofoamMotion.calm(reduceMotion:)` | Animation for a user-triggered change. Pass `accessibilityReduceMotion`. |

```swift
VStack(alignment: .leading, spacing: KurofoamSpacing.sm) {
    Text("Evening walk").font(.headline)
    Text("6:30 PM, 25 minutes").font(.subheadline).foregroundStyle(.secondary)
    Button("Start walk", action: start).buttonStyle(KurofoamButtonStyle(role: .primary))
}
.kurofoamCard()
.kurofoamSurface(.oceanic)
```

Use text styles such as `.headline` instead of fixed sizes, keep tap targets at 44pt or more, and give icon-only buttons an accessibility label.
