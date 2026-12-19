import SwiftUI
@_exported import Kurofoam

@available(*, deprecated, renamed: "KurofoamSurface")
public typealias ShelfwakeSurface = KurofoamSurface

@available(*, deprecated, renamed: "KurofoamPalette")
public typealias ShelfwakePalette = KurofoamPalette

@available(*, deprecated, renamed: "KurofoamModeValues")
public typealias ShelfwakeModeValues = KurofoamModeValues

@available(*, deprecated, renamed: "KurofoamModeSet")
public typealias ShelfwakeModeSet = KurofoamModeSet

@available(*, deprecated, renamed: "KurofoamRGB")
public typealias ShelfwakeRGB = KurofoamRGB

@available(*, deprecated, renamed: "KurofoamSpacing")
public typealias ShelfwakeSpacing = KurofoamSpacing

@available(*, deprecated, renamed: "KurofoamRadius")
public typealias ShelfwakeRadius = KurofoamRadius

@available(*, deprecated, renamed: "KurofoamMotion")
public typealias ShelfwakeMotion = KurofoamMotion

public extension KurofoamRadius {
    @available(*, deprecated, renamed: "controlXs")
    static var xs: CGFloat { controlXs }

    @available(*, deprecated, renamed: "controlSm")
    static var sm: CGFloat { controlSm }

    @available(*, deprecated, renamed: "control")
    static var md: CGFloat { control }

    @available(*, deprecated, renamed: "workbenchCard")
    static var lg: CGFloat { workbenchCard }
}

public extension KurofoamModeValues {
    @available(*, deprecated, message: "Use the 40-role KurofoamModeValues initializer.")
    init(
        background: KurofoamRGB,
        panel: KurofoamRGB,
        surface: KurofoamRGB,
        muted: KurofoamRGB,
        elevated: KurofoamRGB,
        foreground: KurofoamRGB,
        mutedForeground: KurofoamRGB,
        border: KurofoamRGB,
        input: KurofoamRGB,
        primary: KurofoamRGB,
        primaryHover: KurofoamRGB,
        primaryForeground: KurofoamRGB,
        accent: KurofoamRGB,
        accentForeground: KurofoamRGB,
        ring: KurofoamRGB,
        success: KurofoamRGB,
        successForeground: KurofoamRGB,
        warning: KurofoamRGB,
        warningForeground: KurofoamRGB,
        danger: KurofoamRGB,
        dangerForeground: KurofoamRGB,
        ai: KurofoamRGB,
        aiForeground: KurofoamRGB
    ) {
        self.init(
            background: background,
            panel: panel,
            surface: surface,
            muted: muted,
            elevated: elevated,
            foreground: foreground,
            mutedForeground: mutedForeground,
            border: border,
            borderStrong: input,
            input: input,
            primary: primary,
            primaryHover: primaryHover,
            primaryForeground: primaryForeground,
            primarySubtle: muted,
            accent: accent,
            accentHover: accent,
            accentForeground: accentForeground,
            accentSubtle: muted,
            ring: ring,
            success: success,
            successForeground: successForeground,
            successSubtle: muted,
            warning: warning,
            warningForeground: warningForeground,
            warningSubtle: muted,
            danger: danger,
            dangerHover: danger,
            dangerForeground: dangerForeground,
            dangerSubtle: muted,
            ai: ai,
            aiForeground: aiForeground,
            aiSubtle: muted,
            warm: warning,
            warmForeground: warningForeground,
            warmSubtle: muted,
            chart1: primary,
            chart2: accent,
            chart3: warning,
            chart4: ai,
            chart5: success
        )
    }
}

public extension KurofoamPalette {
    @available(*, deprecated, message: "Use init(surfacePrefix:modes:) with KurofoamModeSet.")
    init(
        surfacePrefix: String? = nil,
        light: KurofoamModeValues,
        dark: KurofoamModeValues,
        lightHighContrast: KurofoamModeValues,
        darkHighContrast: KurofoamModeValues
    ) {
        self.init(
            surfacePrefix: surfacePrefix,
            modes: KurofoamModeSet(
                light: light,
                dark: dark,
                lightHighContrast: lightHighContrast,
                darkHighContrast: darkHighContrast
            )
        )
    }

    @available(*, deprecated, message: "Use resolveRGB(modes:keyPath:isDark:isHighContrast:).")
    // swiftlint:disable:next function_parameter_count
    static func resolveRGB(
        light: KurofoamRGB,
        dark: KurofoamRGB,
        lightHC: KurofoamRGB,
        darkHC: KurofoamRGB,
        isDark: Bool,
        isHighContrast: Bool
    ) -> KurofoamRGB {
        switch (isDark, isHighContrast) {
        case (true, true): darkHC
        case (false, true): lightHC
        case (true, false): dark
        case (false, false): light
        }
    }
}

public extension EnvironmentValues {
    @available(*, deprecated, renamed: "kurofoamSurface")
    var shelfwakeSurface: KurofoamSurface {
        get { kurofoamSurface }
        set { kurofoamSurface = newValue }
    }
}

public extension Color {
    @available(*, deprecated, renamed: "kurofoam")
    static var shelfwake: KurofoamPalette { .oceanic }

    @available(*, deprecated, renamed: "kurofoamSlate")
    static var shelfwakeSlate: KurofoamPalette { .slate }
}

public extension View {
    @available(*, deprecated, renamed: "kurofoamSurface(_:)")
    func shelfwakeSurface(_ surface: KurofoamSurface) -> some View {
        kurofoamSurface(surface)
    }

    @available(*, deprecated, renamed: "kurofoamCard(elevated:cornerRadius:)")
    func shelfwakeCard(elevated: Bool = false, cornerRadius: CGFloat? = nil) -> some View {
        kurofoamCard(elevated: elevated, cornerRadius: cornerRadius)
    }

    @available(*, deprecated, renamed: "kurofoamMonospacedDigits()")
    func shelfwakeMonospacedDigits() -> some View {
        kurofoamMonospacedDigits()
    }

    @available(*, deprecated, renamed: "kurofoamDisplayText()")
    func shelfwakeDisplayText() -> some View {
        kurofoamDisplayText()
    }

    @available(*, deprecated, renamed: "kurofoamTint()")
    func shelfwakeTint() -> some View {
        kurofoamTint()
    }
}
