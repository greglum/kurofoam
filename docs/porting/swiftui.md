# Porting Kurofoam to SwiftUI (macOS 15+ and iOS 18+)

## 1. Add the Swift Package

In `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/greglum/kurofoam.git", from: "0.6.0")
]
```

Or in XcodeGen `project.yml`:

```yaml
packages:
  Kurofoam:
    url: https://github.com/greglum/kurofoam.git
    from: 0.6.0
```

Link product `Kurofoam` (or keep `Shelfwake` temporarily during incremental v0.1 migration; it preserves `ShelfwakeRadius` `.xs`/`.sm`/`.md`/`.lg` and the four-tuple `resolveRGB` overload).

## 2. Apply Surfaces, Density, and Cards

Preserve native system navigation bars, toolbars, tab bars, and sheets so automatic Liquid Glass on macOS 26 / iOS 26 (when built with Xcode 26; deployment minimum remains macOS 15+ / iOS 18+) behaves natively. Apply Kurofoam surfaces and cards to content surfaces, and use native SwiftUI typography (Dynamic Type via `.font(.body)`, `.font(.headline)`) and native `TextField` controls:

```swift
import SwiftUI
import Kurofoam

struct PlannerPanel: View {
    var body: some View {
        VStack(alignment: .leading, spacing: KurofoamSpacing.sm) {
            Text("Weekly Objective")
                .font(.headline)
                .kurofoamDisplayText()

            Text("32h scheduled")
                .kurofoamMonospacedDigits()
                .foregroundStyle(Color.kurofoamSlate.mutedForeground)

            HStack(spacing: KurofoamSpacing.xs) {
                Button("Save") {}
                    .buttonStyle(KurofoamButtonStyle(role: .primary))
                Button("Cancel") {}
                    .buttonStyle(KurofoamButtonStyle(role: .secondary))
            }

            KurofoamBadge("Verified", tone: .success)
        }
        .kurofoamCard()
        .kurofoamTint()
        .kurofoamSurface(.slate)
        .kurofoamDensity(.compact)
    }
}
```

## 3. High-Contrast, Metrics, and Motion

- Asset Catalog colorsets (`kf_*` and `kf_slate_*`) adapt automatically to Light, Dark, and macOS/iOS Increased Contrast.
- Use `KurofoamPalette.slate.color(\.primary, colorScheme: colorScheme, contrast: contrast)` when rendering custom Canvas or CoreGraphics layers inside SwiftUI.
- Layout and motion metrics live on `KurofoamSpacing` (4pt scale including `space10`), `KurofoamBorder`, `KurofoamRadius`, `KurofoamDensity` (`bodyFontSize`, `cardPadding`, `rowVerticalPadding`, `controlVerticalPadding`, `controlHorizontalPadding`, `controlHeight`, `tableHeadHeight`, `tableCellVerticalPadding`), and `KurofoamMotion.calm(reduceMotion:)` / `completionSpring(reduceMotion:)`.
- `.kurofoamCard()` applies a 1pt continuous border (`borderStrong` on elevated `.slate` cards or under `.increased` contrast), `20pt` radius with light-mode shadow on `.oceanic`, and `12pt` radius with zero drop shadows on `.slate` and `.oceanic` Dark.
- For coding agents, see [skills/kurofoam/references/swift.md](../../skills/kurofoam/references/swift.md) and run `kurofoam check <paths>`, which also checks `.swift` files.
