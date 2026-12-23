import SwiftUI

private struct KurofoamSurfaceKey: EnvironmentKey {
    static let defaultValue: KurofoamSurface = .oceanic
}

private struct KurofoamDensityKey: EnvironmentKey {
    static let defaultValue: KurofoamDensity = .comfortable
}

public extension EnvironmentValues {
    var kurofoamSurface: KurofoamSurface {
        get { self[KurofoamSurfaceKey.self] }
        set { self[KurofoamSurfaceKey.self] = newValue }
    }

    var kurofoamDensity: KurofoamDensity {
        get { self[KurofoamDensityKey.self] }
        set { self[KurofoamDensityKey.self] = newValue }
    }
}

public extension KurofoamPalette {
    static func palette(for surface: KurofoamSurface) -> KurofoamPalette {
        switch surface {
        case .oceanic: .oceanic
        case .slate: .slate
        }
    }
}

public extension Color {
    static var kurofoam: KurofoamPalette { .oceanic }
    static var kurofoamSlate: KurofoamPalette { .slate }
}

/// Pure, testable card layout and surface contract rules shared by Kurofoam views.
public enum KurofoamCardStyle {
    public static func cornerRadius(for surface: KurofoamSurface, override: CGFloat? = nil) -> CGFloat {
        if let override { return override }
        switch surface {
        case .oceanic: return KurofoamRadius.card
        case .slate: return KurofoamRadius.workbenchCard
        }
    }

    public static func showsShadow(surface: KurofoamSurface, colorScheme: ColorScheme) -> Bool {
        surface == .oceanic && colorScheme == .light
    }

    public static func padding(for density: KurofoamDensity) -> CGFloat {
        density.cardPadding
    }

    public static func usesStrongBorder(
        surface: KurofoamSurface,
        contrast: ColorSchemeContrast,
        elevated: Bool
    ) -> Bool {
        contrast == .increased || (surface == .slate && elevated)
    }
}

public enum KurofoamButtonRole: Sendable {
    case primary
    case secondary
    case quiet
    case danger
}

public enum KurofoamBadgeTone: Sendable {
    case neutral
    case primary
    case accent
    case success
    case warning
    case danger
    case ai
    case warm
}

private struct KurofoamCardModifier: ViewModifier {
    @Environment(\.kurofoamSurface) private var surface
    @Environment(\.kurofoamDensity) private var density
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    let elevated: Bool
    let cornerRadius: CGFloat?

    func body(content: Content) -> some View {
        let palette = KurofoamPalette.palette(for: surface)
        let radius = KurofoamCardStyle.cornerRadius(for: surface, override: cornerRadius)
        let fill = palette.color(elevated ? \.elevated : \.surface, colorScheme: colorScheme, contrast: contrast)
        let strokeKey: KeyPath<KurofoamModeValues, KurofoamRGB> = KurofoamCardStyle.usesStrongBorder(
            surface: surface,
            contrast: contrast,
            elevated: elevated
        ) ? \.borderStrong : \.border
        let strokeColor = palette.color(strokeKey, colorScheme: colorScheme, contrast: contrast)
        let hasShadow = KurofoamCardStyle.showsShadow(surface: surface, colorScheme: colorScheme)
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)

        content
            .padding(KurofoamCardStyle.padding(for: density))
            .background(fill, in: shape)
            .overlay(shape.strokeBorder(strokeColor, lineWidth: KurofoamBorder.hairline))
            .shadow(
                color: hasShadow ? Color.black.opacity(elevated ? 0.08 : 0.04) : .clear,
                radius: hasShadow ? (elevated ? 12 : 8) : 0,
                y: hasShadow ? (elevated ? 4 : 2) : 0
            )
    }
}

private struct KurofoamTintModifier: ViewModifier {
    @Environment(\.kurofoamSurface) private var surface
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast

    func body(content: Content) -> some View {
        let palette = KurofoamPalette.palette(for: surface)
        content.tint(palette.color(\.primary, colorScheme: colorScheme, contrast: contrast))
    }
}

public struct KurofoamButtonStyle: ButtonStyle {
    @Environment(\.kurofoamSurface) private var surface
    @Environment(\.kurofoamDensity) private var density
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.isEnabled) private var isEnabled
    public let role: KurofoamButtonRole

    public init(role: KurofoamButtonRole = .secondary) {
        self.role = role
    }

    public func makeBody(configuration: Configuration) -> some View {
        let palette = KurofoamPalette.palette(for: surface)
        let colors = Self.resolvedColors(
            role: role,
            palette: palette,
            colorScheme: colorScheme,
            contrast: contrast,
            isPressed: configuration.isPressed
        )
        let shape = RoundedRectangle(cornerRadius: KurofoamRadius.control, style: .continuous)

        return configuration.label
            .font(.body.weight(.medium))
            .padding(.vertical, density.controlVerticalPadding)
            .padding(.horizontal, density.controlHorizontalPadding)
            .frame(minHeight: minimumHeight)
            .foregroundStyle(colors.foreground)
            .background(colors.background, in: shape)
            .overlay(shape.strokeBorder(colors.border, lineWidth: KurofoamBorder.hairline))
            .contentShape(shape)
            .opacity(isEnabled ? 1 : 0.55)
    }

    private var minimumHeight: CGFloat {
        #if os(iOS)
        // Touch targets stay at least 44pt in both densities.
        return max(44, density.controlHeight)
        #else
        return density.controlHeight
        #endif
    }

    static func resolvedColors(
        role: KurofoamButtonRole,
        palette: KurofoamPalette,
        colorScheme: ColorScheme,
        contrast: ColorSchemeContrast,
        isPressed: Bool
    ) -> (background: Color, foreground: Color, border: Color) {
        let resolve = { (path: KeyPath<KurofoamModeValues, KurofoamRGB>) in
            palette.color(path, colorScheme: colorScheme, contrast: contrast)
        }
        switch role {
        case .primary:
            let bg = resolve(isPressed ? \.primaryHover : \.primary)
            return (bg, resolve(\.primaryForeground), bg)
        case .secondary:
            let bg = resolve(isPressed ? \.muted : \.surface)
            return (bg, resolve(\.foreground), resolve(\.input))
        case .quiet:
            let bg = isPressed ? resolve(\.muted) : Color.clear
            let border = contrast == .increased ? resolve(\.borderStrong) : Color.clear
            return (bg, resolve(\.mutedForeground), border)
        case .danger:
            let bg = resolve(isPressed ? \.dangerHover : \.danger)
            return (bg, resolve(\.dangerForeground), bg)
        }
    }
}

public struct KurofoamBadge: View {
    private typealias KeyPathPair = (
        bg: KeyPath<KurofoamModeValues, KurofoamRGB>,
        fg: KeyPath<KurofoamModeValues, KurofoamRGB>
    )

    @Environment(\.kurofoamSurface) private var surface
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    private let text: String
    private let tone: KurofoamBadgeTone
    private let solid: Bool

    public init(_ text: String, tone: KurofoamBadgeTone = .neutral, solid: Bool = false) {
        self.text = text
        self.tone = tone
        self.solid = solid
    }

    public var body: some View {
        let palette = KurofoamPalette.palette(for: surface)
        let pair = badgePair(palette: palette)
        Text(text)
            .font(.caption.weight(.medium))
            .padding(.vertical, 3)
            .padding(.horizontal, 8)
            .foregroundStyle(pair.foreground)
            .background(pair.background, in: Capsule())
    }

    private func badgePair(palette: KurofoamPalette) -> (background: Color, foreground: Color) {
        let keys = solid ? solidBadgePaths() : subtleBadgePaths()
        return (
            palette.color(keys.bg, colorScheme: colorScheme, contrast: contrast),
            palette.color(keys.fg, colorScheme: colorScheme, contrast: contrast)
        )
    }

    private func solidBadgePaths() -> KeyPathPair {
        switch tone {
        case .neutral: return (\.muted, \.foreground)
        case .primary: return (\.primary, \.primaryForeground)
        case .accent: return (\.accent, \.accentForeground)
        case .success: return (\.success, \.successForeground)
        case .warning: return (\.warning, \.warningForeground)
        case .danger: return (\.danger, \.dangerForeground)
        case .ai: return (\.ai, \.aiForeground)
        case .warm: return (\.warm, \.warmForeground)
        }
    }

    private func subtleBadgePaths() -> KeyPathPair {
        switch tone {
        case .neutral: return (\.muted, \.foreground)
        case .primary: return (\.primarySubtle, \.primary)
        case .accent: return (\.accentSubtle, \.accent)
        case .success: return (\.successSubtle, \.success)
        case .warning: return (\.warningSubtle, \.warning)
        case .danger: return (\.dangerSubtle, \.danger)
        case .ai: return (\.aiSubtle, \.ai)
        case .warm: return (\.warmSubtle, \.warm)
        }
    }
}

public extension View {
    func kurofoamSurface(_ surface: KurofoamSurface) -> some View {
        environment(\.kurofoamSurface, surface)
    }

    func kurofoamDensity(_ density: KurofoamDensity) -> some View {
        environment(\.kurofoamDensity, density)
    }

    func kurofoamCard(elevated: Bool = false, cornerRadius: CGFloat? = nil) -> some View {
        modifier(KurofoamCardModifier(elevated: elevated, cornerRadius: cornerRadius))
    }

    func kurofoamMonospacedDigits() -> some View {
        monospacedDigit()
    }

    func kurofoamDisplayText() -> some View {
        fontDesign(.rounded)
    }

    func kurofoamTint() -> some View {
        modifier(KurofoamTintModifier())
    }
}
