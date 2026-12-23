import SwiftUI
import XCTest
@testable import Kurofoam
@testable import Shelfwake

final class KurofoamCompatTests: XCTestCase {
    @MainActor
    @available(*, deprecated)
    func testShelfwakeCompatAliasesRemainCompatible() {
        XCTAssertEqual(Color.shelfwakeSlate.lightValues.primary.green, Color.kurofoamSlate.lightValues.primary.green)
        XCTAssertEqual(Color.shelfwake.lightValues.primary.red, Color.kurofoam.lightValues.primary.red)
        XCTAssertEqual(ShelfwakeRadius.xs, 4)
        XCTAssertEqual(ShelfwakeRadius.sm, 6)
        XCTAssertEqual(ShelfwakeRadius.md, 8)
        XCTAssertEqual(ShelfwakeRadius.lg, 12)
        for (isDark, isHighContrast, expected) in [
            (false, false, 0.48),
            (true, false, 0.90),
            (false, true, 0.36),
            (true, true, 0.95)
        ] {
            let kelp = ShelfwakePalette.resolveRGB(
                light: (red: 0.48, green: 0.27, blue: 0.17),
                dark: (red: 0.90, green: 0.66, blue: 0.54),
                lightHC: (red: 0.36, green: 0.19, blue: 0.11),
                darkHC: (red: 0.95, green: 0.76, blue: 0.66),
                isDark: isDark,
                isHighContrast: isHighContrast
            )
            XCTAssertEqual(
                kelp.red,
                expected,
                accuracy: 0.001,
                "dark: \(isDark), high contrast: \(isHighContrast)"
            )
        }
        // Compile-only: the deprecated view modifiers must keep existing.
        _ = Text("Compat").shelfwakeCard().shelfwakeSurface(.slate)
    }

    @available(*, deprecated)
    func testShelfwakeSurfaceEnvironmentBridgesBothWays() {
        for surface in KurofoamSurface.allCases {
            var written = EnvironmentValues()
            written.shelfwakeSurface = surface
            XCTAssertEqual(written.kurofoamSurface, surface)
            var read = EnvironmentValues()
            read.kurofoamSurface = surface
            XCTAssertEqual(read.shelfwakeSurface, surface)
        }
    }

    @available(*, deprecated)
    func testLegacyModeValuesKeepRolesModesAndFallbacks() {
        let palette = ShelfwakePalette(
            light: legacySampleMode(1),
            dark: legacySampleMode(2),
            lightHighContrast: legacySampleMode(3),
            darkHighContrast: legacySampleMode(4)
        )
        // Same order as the role numbers in `legacySampleMode`.
        let direct: [KeyPath<KurofoamModeValues, KurofoamRGB>] = [
            \.background, \.panel, \.surface, \.muted, \.elevated,
            \.foreground, \.mutedForeground, \.border, \.input,
            \.primary, \.primaryHover, \.primaryForeground,
            \.accent, \.accentForeground, \.ring,
            \.success, \.successForeground, \.warning, \.warningForeground,
            \.danger, \.dangerForeground, \.ai, \.aiForeground
        ]
        let fallbacks: [(KeyPath<KurofoamModeValues, KurofoamRGB>, KeyPath<KurofoamModeValues, KurofoamRGB>)] = [
            (\.borderStrong, \.input),
            (\.primarySubtle, \.muted), (\.accentSubtle, \.muted), (\.successSubtle, \.muted),
            (\.warningSubtle, \.muted), (\.dangerSubtle, \.muted), (\.aiSubtle, \.muted), (\.warmSubtle, \.muted),
            (\.accentHover, \.accent), (\.dangerHover, \.danger),
            (\.warm, \.warning), (\.warmForeground, \.warningForeground),
            (\.chart1, \.primary), (\.chart2, \.accent), (\.chart3, \.warning),
            (\.chart4, \.ai), (\.chart5, \.success)
        ]
        for (mode, values) in [
            (1, palette.lightValues),
            (2, palette.darkValues),
            (3, palette.lightHighContrastValues),
            (4, palette.darkHighContrastValues)
        ] {
            for (index, role) in direct.enumerated() {
                let rgb = values[keyPath: role]
                XCTAssertEqual(rgb.red, Double(index + 1) / 100, accuracy: 0.0001, "\(role) in mode \(mode)")
                XCTAssertEqual(rgb.green, Double(mode) / 10, accuracy: 0.0001, "\(role) in mode \(mode)")
            }
            for (role, source) in fallbacks {
                let message = "\(role) falls back to \(source) in mode \(mode)"
                let rgb = values[keyPath: role]
                XCTAssertEqual(rgb.red, values[keyPath: source].red, accuracy: 0.0001, message)
                XCTAssertEqual(rgb.green, Double(mode) / 10, accuracy: 0.0001, message)
            }
        }
    }

    /// Encodes the role in `red` and the mode in `green`, so a swapped role or mode is visible.
    @available(*, deprecated)
    private func legacySampleMode(_ mode: Int) -> ShelfwakeModeValues {
        let sample = { (role: Int) -> ShelfwakeRGB in (Double(role) / 100, Double(mode) / 10, 0.3) }
        return ShelfwakeModeValues(
            background: sample(1), panel: sample(2), surface: sample(3), muted: sample(4), elevated: sample(5),
            foreground: sample(6), mutedForeground: sample(7), border: sample(8), input: sample(9),
            primary: sample(10), primaryHover: sample(11), primaryForeground: sample(12),
            accent: sample(13), accentForeground: sample(14), ring: sample(15),
            success: sample(16), successForeground: sample(17), warning: sample(18), warningForeground: sample(19),
            danger: sample(20), dangerForeground: sample(21), ai: sample(22), aiForeground: sample(23)
        )
    }
}
