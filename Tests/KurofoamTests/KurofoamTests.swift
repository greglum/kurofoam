import SwiftUI
import XCTest
@testable import Kurofoam

#if canImport(AppKit) && !targetEnvironment(macCatalyst)
import AppKit
#endif

final class KurofoamTests: XCTestCase {
    private func linearize(_ channel: Double) -> Double {
        channel <= 0.04045 ? channel / 12.92 : pow((channel + 0.055) / 1.055, 2.4)
    }

    private func luminance(_ rgb: KurofoamRGB) -> Double {
        0.2126 * linearize(rgb.red) + 0.7152 * linearize(rgb.green) + 0.0722 * linearize(rgb.blue)
    }

    private func contrast(_ lhs: KurofoamRGB, _ rhs: KurofoamRGB) -> Double {
        let lumA = luminance(lhs)
        let lumB = luminance(rhs)
        return (max(lumA, lumB) + 0.05) / (min(lumA, lumB) + 0.05)
    }

    func testOceanicMatchesCanonicalPrimaryColors() {
        let light = KurofoamPalette.oceanic.lightValues
        XCTAssertEqual(Int((light.background.red * 255).rounded()), 0xF7)
        XCTAssertEqual(Int((light.background.green * 255).rounded()), 0xF5)
        XCTAssertEqual(Int((light.background.blue * 255).rounded()), 0xED)
        XCTAssertEqual(Int((light.primary.red * 255).rounded()), 0x17)
        XCTAssertEqual(Int((light.primary.green * 255).rounded()), 0x63)
        XCTAssertEqual(Int((light.primary.blue * 255).rounded()), 0x59)

        let dark = KurofoamPalette.oceanic.darkValues
        XCTAssertEqual(Int((dark.background.red * 255).rounded()), 0x09)
        XCTAssertEqual(Int((dark.background.green * 255).rounded()), 0x15)
        XCTAssertEqual(Int((dark.background.blue * 255).rounded()), 0x18)
        XCTAssertEqual(Int((dark.primary.red * 255).rounded()), 0x80)
        XCTAssertEqual(Int((dark.primary.green * 255).rounded()), 0xCE)
        XCTAssertEqual(Int((dark.primary.blue * 255).rounded()), 0xBC)
    }

    private typealias Role = KeyPath<KurofoamModeValues, KurofoamRGB>

    private struct ContrastCheck {
        let name: String
        let mode: KurofoamModeValues
        let textMin: Double
        let controlMin: Double
    }

    private func assertContrast(
        _ check: ContrastCheck,
        _ ink: Role,
        on ground: Role,
        atLeast minimum: Double,
        line: UInt = #line
    ) {
        XCTAssertGreaterThanOrEqual(
            contrast(check.mode[keyPath: ink], check.mode[keyPath: ground]),
            minimum,
            "\(check.name): \(ink) on \(ground)",
            line: line
        )
    }

    func testAllSurfaceModesAndAllRolesMeetWcagContrast() {
        let grounds: [Role] = [\.background, \.panel, \.surface, \.muted, \.elevated]
        let inks: [Role] = [
            \.foreground, \.mutedForeground, \.primary,
            \.accent, \.success, \.warning, \.danger, \.ai, \.warm
        ]
        for surface in KurofoamSurface.allCases {
            let palette = KurofoamPalette.palette(for: surface)
            let modes = [
                ("light", palette.lightValues, false),
                ("dark", palette.darkValues, false),
                ("light high contrast", palette.lightHighContrastValues, true),
                ("dark high contrast", palette.darkHighContrastValues, true)
            ]
            for (name, mode, isHighContrast) in modes {
                let check = ContrastCheck(
                    name: "\(surface.rawValue) \(name)",
                    mode: mode,
                    textMin: isHighContrast ? 7.0 : 4.5,
                    controlMin: isHighContrast ? 4.5 : 3.0
                )
                for ground in grounds {
                    for ink in inks {
                        assertContrast(check, ink, on: ground, atLeast: check.textMin)
                    }
                    assertContrast(check, \.input, on: ground, atLeast: check.controlMin)
                    assertContrast(check, \.ring, on: ground, atLeast: check.controlMin)
                }
                if isHighContrast {
                    assertContrast(check, \.borderStrong, on: \.surface, atLeast: check.controlMin)
                    assertContrast(check, \.borderStrong, on: \.background, atLeast: check.controlMin)
                }
                assertSemanticPairsAndSubtle(check)
            }
        }
    }

    private func assertSemanticPairsAndSubtle(_ check: ContrastCheck) {
        let solidPairs: [(Role, Role)] = [
            (\.primaryForeground, \.primary),
            (\.primaryForeground, \.primaryHover),
            (\.accentForeground, \.accent),
            (\.accentForeground, \.accentHover),
            (\.successForeground, \.success),
            (\.warningForeground, \.warning),
            (\.dangerForeground, \.danger),
            (\.dangerForeground, \.dangerHover),
            (\.aiForeground, \.ai),
            (\.warmForeground, \.warm)
        ]
        for (fg, bg) in solidPairs {
            assertContrast(check, fg, on: bg, atLeast: check.textMin)
        }
        let subtlePairs: [(Role, Role)] = [
            (\.primary, \.primarySubtle),
            (\.accent, \.accentSubtle),
            (\.success, \.successSubtle),
            (\.warning, \.warningSubtle),
            (\.danger, \.dangerSubtle),
            (\.ai, \.aiSubtle),
            (\.warm, \.warmSubtle)
        ]
        for (ink, subtleBg) in subtlePairs {
            assertContrast(check, \.foreground, on: subtleBg, atLeast: check.textMin)
            assertContrast(check, ink, on: subtleBg, atLeast: check.textMin)
        }
        let charts: [Role] = [\.chart1, \.chart2, \.chart3, \.chart4, \.chart5]
        for chart in charts {
            assertContrast(check, chart, on: \.background, atLeast: check.controlMin)
            assertContrast(check, chart, on: \.surface, atLeast: check.controlMin)
        }
    }

    func testMetricsDensityAndCardContract() {
        XCTAssertEqual(KurofoamDensity.comfortable.cardPadding, 16)
        XCTAssertEqual(KurofoamDensity.compact.cardPadding, 12)
        XCTAssertEqual(KurofoamDensity.comfortable.bodyFontSize, 14)
        XCTAssertEqual(KurofoamDensity.compact.bodyFontSize, 13)
        XCTAssertEqual(KurofoamDensity.comfortable.controlHeight, 36)
        XCTAssertEqual(KurofoamDensity.compact.controlHeight, 32)
        XCTAssertEqual(KurofoamDensity.comfortable.tableHeadHeight, 40)
        XCTAssertEqual(KurofoamDensity.compact.tableHeadHeight, 32)
        XCTAssertEqual(KurofoamDensity.comfortable.tableCellVerticalPadding, 12)
        XCTAssertEqual(KurofoamDensity.compact.tableCellVerticalPadding, 8)
        XCTAssertEqual(KurofoamSpacing.md, 16)
        XCTAssertEqual(KurofoamSpacing.space10, 40)
        XCTAssertEqual(KurofoamBorder.hairline, 1)
        XCTAssertEqual(KurofoamCardStyle.cornerRadius(for: .oceanic), 20)
        XCTAssertEqual(KurofoamCardStyle.cornerRadius(for: .slate), 12)
        XCTAssertEqual(KurofoamCardStyle.cornerRadius(for: .oceanic, override: 6), 6)
        XCTAssertEqual(KurofoamCardStyle.cornerRadius(for: .slate, override: 0), 0)
        XCTAssertTrue(KurofoamCardStyle.showsShadow(surface: .oceanic, colorScheme: .light))
        XCTAssertFalse(KurofoamCardStyle.showsShadow(surface: .oceanic, colorScheme: .dark))
        XCTAssertFalse(KurofoamCardStyle.showsShadow(surface: .slate, colorScheme: .light))
        XCTAssertFalse(KurofoamCardStyle.showsShadow(surface: .slate, colorScheme: .dark))
        XCTAssertFalse(KurofoamCardStyle.usesStrongBorder(surface: .oceanic, contrast: .standard, elevated: true))
        XCTAssertTrue(KurofoamCardStyle.usesStrongBorder(surface: .slate, contrast: .standard, elevated: true))
        XCTAssertFalse(KurofoamCardStyle.usesStrongBorder(surface: .slate, contrast: .standard, elevated: false))
        XCTAssertTrue(KurofoamCardStyle.usesStrongBorder(surface: .oceanic, contrast: .increased, elevated: false))
    }

    func testMotionHelpersHonorReduceMotion() {
        XCTAssertNotNil(KurofoamMotion.calm(reduceMotion: false))
        XCTAssertNil(KurofoamMotion.calm(reduceMotion: true))
        XCTAssertNotNil(KurofoamMotion.completionSpring(reduceMotion: false))
        XCTAssertNil(KurofoamMotion.completionSpring(reduceMotion: true))
    }

    func testModeLookupsResolveAllFourQuadrants() {
        let palette = KurofoamPalette.oceanic
        let modes = KurofoamModeSet(
            light: palette.lightValues,
            dark: palette.darkValues,
            lightHighContrast: palette.lightHighContrastValues,
            darkHighContrast: palette.darkHighContrastValues
        )
        for (isDark, isHighContrast, expected) in [
            (false, false, palette.lightValues.primary),
            (true, false, palette.darkValues.primary),
            (false, true, palette.lightHighContrastValues.primary),
            (true, true, palette.darkHighContrastValues.primary)
        ] {
            let message = "dark: \(isDark), high contrast: \(isHighContrast)"
            let values = palette.values(dark: isDark, highContrast: isHighContrast)
            XCTAssertEqual(values.primary.red, expected.red, accuracy: 0.0001, message)
            let resolved = KurofoamPalette.resolveRGB(
                modes: modes,
                keyPath: \.primary,
                isDark: isDark,
                isHighContrast: isHighContrast
            )
            XCTAssertEqual(resolved.red, expected.red, accuracy: 0.0001, message)
            let color = palette.color(
                \.primary,
                colorScheme: isDark ? .dark : .light,
                contrast: isHighContrast ? .increased : .standard
            )
            XCTAssertEqual(Double(color.resolve(in: EnvironmentValues()).red), expected.red, accuracy: 0.005, message)
        }
    }

    func testCustomPaletteUsesModesWithoutAssetCollision() {
        let slate = KurofoamPalette.slate
        let modes = KurofoamModeSet(
            light: slate.lightValues,
            dark: slate.darkValues,
            lightHighContrast: slate.lightHighContrastValues,
            darkHighContrast: slate.darkHighContrastValues
        )
        let custom = KurofoamPalette(modes: modes)
        let darkEnv = {
            var env = EnvironmentValues()
            env.colorScheme = .dark
            return env
        }()
        let viaProp = custom.primary.resolve(in: darkEnv)
        // On macOS the dynamic color also follows the system Increase Contrast setting.
        #if canImport(AppKit) && !targetEnvironment(macCatalyst)
        let isHighContrast = NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast
        #else
        let isHighContrast = false
        #endif
        let viaExplicit = custom.color(
            \.primary,
            colorScheme: .dark,
            contrast: isHighContrast ? .increased : .standard
        ).resolve(in: darkEnv)
        XCTAssertEqual(Double(viaProp.red), Double(viaExplicit.red), accuracy: 0.005)
        XCTAssertEqual(Double(viaProp.green), Double(viaExplicit.green), accuracy: 0.005)
        XCTAssertEqual(Double(viaProp.blue), Double(viaExplicit.blue), accuracy: 0.005)
        let oceanic = KurofoamPalette.oceanic.primary.resolve(in: darkEnv)
        XCTAssertGreaterThan(abs(viaProp.blue - oceanic.blue), 0.02, "Custom palette resolved the Oceanic primary")
    }
}

#if canImport(AppKit) && !targetEnvironment(macCatalyst)
final class KurofoamMacAppKitTests: XCTestCase {
    private func assertColorsetAvailable(_ name: String) {
        if NSColor(named: NSColor.Name(name), bundle: KurofoamPalette.resourceBundle) != nil {
            return
        }
        // CLI swift test builds without actool may bundle raw .xcassets rather than Assets.car.
        let xcassets = KurofoamPalette.resourceBundle.url(forResource: "Kurofoam", withExtension: "xcassets")
        let contents = xcassets?
            .appendingPathComponent("\(name).colorset")
            .appendingPathComponent("Contents.json")
        XCTAssertTrue(
            contents.map { FileManager.default.fileExists(atPath: $0.path) } ?? false,
            "Missing colorset resource \(name) in Kurofoam bundle"
        )
    }

    func testMacAppKitAssetLookupAndFallbackResolveCleanly() throws {
        assertColorsetAvailable("kf_primary")
        assertColorsetAvailable("kf_slate_primary")

        let oceanic = KurofoamPalette.oceanic
        let slate = KurofoamPalette.slate
        let customFallback = KurofoamPalette(
            modes: KurofoamModeSet(
                light: slate.lightValues,
                dark: slate.darkValues,
                lightHighContrast: slate.lightHighContrastValues,
                darkHighContrast: slate.darkHighContrastValues
            )
        )
        // `NSAppearance(named:)` returns plain Aqua or Dark Aqua for the accessibilityHighContrast names,
        // so only the system Increase Contrast setting can reach the high contrast values here.
        let hc = NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast
        for (color, expected) in [
            (oceanic.primary, oceanic.values(dark: false, highContrast: hc).primary),
            (slate.primary, slate.values(dark: false, highContrast: hc).primary),
            (customFallback.primary, slate.values(dark: false, highContrast: hc).primary)
        ] {
            try assertAppKitColor(color, appearanceName: .aqua, expected: expected)
        }
        for (color, expected) in [
            (oceanic.primary, oceanic.values(dark: true, highContrast: hc).primary),
            (slate.primary, slate.values(dark: true, highContrast: hc).primary),
            (customFallback.primary, slate.values(dark: true, highContrast: hc).primary)
        ] {
            try assertAppKitColor(color, appearanceName: .darkAqua, expected: expected)
        }
        let env = EnvironmentValues()
        for (cs, ct, exp) in [
            (ColorScheme.light, ColorSchemeContrast.standard, slate.lightValues.primary),
            (.dark, .standard, slate.darkValues.primary),
            (.light, .increased, slate.lightHighContrastValues.primary),
            (.dark, .increased, slate.darkHighContrastValues.primary)
        ] {
            let r = slate.color(\.primary, colorScheme: cs, contrast: ct).resolve(in: env)
            XCTAssertEqual(Double(r.red), exp.red, accuracy: 0.005)
            XCTAssertEqual(Double(r.green), exp.green, accuracy: 0.005)
            XCTAssertEqual(Double(r.blue), exp.blue, accuracy: 0.005)
        }
    }

    private func assertAppKitColor(
        _ color: Color,
        appearanceName: NSAppearance.Name,
        expected: KurofoamRGB
    ) throws {
        let appearance = try XCTUnwrap(NSAppearance(named: appearanceName))
        var out: NSColor?
        appearance.performAsCurrentDrawingAppearance {
            out = NSColor(color).usingColorSpace(.sRGB)
        }
        let srgb = try XCTUnwrap(out)
        XCTAssertEqual(srgb.redComponent, expected.red, accuracy: 0.005)
        XCTAssertEqual(srgb.greenComponent, expected.green, accuracy: 0.005)
        XCTAssertEqual(srgb.blueComponent, expected.blue, accuracy: 0.005)
    }
}
#endif
