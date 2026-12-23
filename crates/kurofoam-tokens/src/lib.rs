//! Zero-dependency, `#![no_std]` design tokens for the Kurofoam design system.
#![no_std]
#![forbid(unsafe_code)]

pub mod generated_palettes;
pub mod generated_scales;

pub use generated_palettes::{OCEANIC, SLATE};
pub use generated_scales::{
    DENSITY_COMFORTABLE, DENSITY_COMPACT, DensityMetrics, border, motion, radius, space,
};

/// Single sRGB color token with hex integer (GPUI `gpui::rgb(token.hex)` ready), CSS string, and channels.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ColorToken {
    pub name: &'static str,
    pub hex_str: &'static str,
    pub hex: u32,
    pub rgb: [u8; 3],
    pub srgb: [f32; 3],
}

impl ColorToken {
    /// Builds a token from its CSS role name, `#rrggbb` string, and `0x00RRGGBB` value at compile time.
    ///
    /// # Panics
    ///
    /// Panics if `hex` is above `0x00FF_FFFF`. In a `const` context this is a compile error.
    #[must_use]
    pub const fn new(name: &'static str, hex_str: &'static str, hex: u32) -> Self {
        assert!(hex <= 0x00FF_FFFF, "hex must use the 0x00RRGGBB layout");
        let [_, r, g, b] = hex.to_be_bytes();
        let rgb = [r, g, b];
        Self {
            name,
            hex_str,
            hex,
            rgb,
            srgb: [rgb[0] as f32 / 255.0, rgb[1] as f32 / 255.0, rgb[2] as f32 / 255.0],
        }
    }
}

/// Complete 40-role semantic palette for one surface appearance mode.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Palette {
    pub background: ColorToken,
    pub panel: ColorToken,
    pub surface: ColorToken,
    pub muted: ColorToken,
    pub elevated: ColorToken,
    pub foreground: ColorToken,
    pub muted_foreground: ColorToken,
    pub border: ColorToken,
    pub border_strong: ColorToken,
    pub input: ColorToken,
    pub primary: ColorToken,
    pub primary_hover: ColorToken,
    pub primary_foreground: ColorToken,
    pub primary_subtle: ColorToken,
    pub accent: ColorToken,
    pub accent_hover: ColorToken,
    pub accent_foreground: ColorToken,
    pub accent_subtle: ColorToken,
    pub ring: ColorToken,
    pub success: ColorToken,
    pub success_foreground: ColorToken,
    pub success_subtle: ColorToken,
    pub warning: ColorToken,
    pub warning_foreground: ColorToken,
    pub warning_subtle: ColorToken,
    pub danger: ColorToken,
    pub danger_hover: ColorToken,
    pub danger_foreground: ColorToken,
    pub danger_subtle: ColorToken,
    pub ai: ColorToken,
    pub ai_foreground: ColorToken,
    pub ai_subtle: ColorToken,
    pub warm: ColorToken,
    pub warm_foreground: ColorToken,
    pub warm_subtle: ColorToken,
    pub chart1: ColorToken,
    pub chart2: ColorToken,
    pub chart3: ColorToken,
    pub chart4: ColorToken,
    pub chart5: ColorToken,
}

/// Four-appearance palette bundle for a single surface (`Oceanic` or `Slate`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct SurfaceSet {
    pub light: Palette,
    pub dark: Palette,
    pub light_high_contrast: Palette,
    pub dark_high_contrast: Palette,
}

/// Curated Kurofoam surface identity.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Surface {
    Oceanic,
    Slate,
}

/// Supported luminance and accessibility contrast modes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Appearance {
    Light,
    Dark,
    LightHighContrast,
    DarkHighContrast,
}

/// Returns the four-mode set for a surface in `O(1)` time.
#[must_use]
pub const fn surface_set(surface: Surface) -> &'static SurfaceSet {
    match surface {
        Surface::Oceanic => &OCEANIC,
        Surface::Slate => &SLATE,
    }
}

/// Returns the exact semantic palette for a `(Surface, Appearance)` pair in `O(1)` time.
#[must_use]
pub const fn palette(surface: Surface, appearance: Appearance) -> &'static Palette {
    let set = surface_set(surface);
    match appearance {
        Appearance::Light => &set.light,
        Appearance::Dark => &set.dark,
        Appearance::LightHighContrast => &set.light_high_contrast,
        Appearance::DarkHighContrast => &set.dark_high_contrast,
    }
}

fn linearize(channel: f64) -> f64 {
    if channel <= 0.04045 {
        channel / 12.92
    } else {
        let base = (channel + 0.055) / 1.055;
        // Approximate base^2.4 via range-reduced natural log and 28-term exp series in pure no_std.
        pow_2_4(base)
    }
}

// High-precision e^(2.4 * ln(x)) in pure `#![no_std]` arithmetic without `std::f64::powf`.
fn pow_2_4(value: f64) -> f64 {
    if value <= 0.0 {
        return 0.0;
    }
    let mut mantissa = value;
    let mut exponent = 0_i32;
    while mantissa >= 2.0 {
        mantissa *= 0.5;
        exponent += 1;
    }
    while mantissa < 1.0 {
        mantissa *= 2.0;
        exponent -= 1;
    }
    let ratio = (mantissa - 1.0) / (mantissa + 1.0);
    let ratio_sq = ratio * ratio;
    let mut ln_sum = ratio;
    let mut ln_term = ratio;
    let mut odd_denom = 3_u32;
    while odd_denom <= 23 {
        ln_term *= ratio_sq;
        ln_sum += ln_term / f64::from(odd_denom);
        odd_denom += 2;
    }
    let ln_value = 2.0 * ln_sum + f64::from(exponent) * core::f64::consts::LN_2;
    let scaled = 2.4 * ln_value;
    let mut exp_sum = 1.0;
    let mut exp_term = 1.0;
    let mut step = 1_u32;
    while step <= 28 {
        exp_term *= scaled / f64::from(step);
        exp_sum += exp_term;
        step += 1;
    }
    exp_sum
}

/// Computes WCAG 2.2 relative luminance for a `ColorToken`.
#[must_use]
pub fn relative_luminance(token: ColorToken) -> f64 {
    let r = linearize(f64::from(token.rgb[0]) / 255.0);
    let g = linearize(f64::from(token.rgb[1]) / 255.0);
    let b = linearize(f64::from(token.rgb[2]) / 255.0);
    0.2126 * r + 0.7152 * g + 0.0722 * b
}

/// Computes WCAG 2.2 contrast ratio between two `ColorToken` entries (`1.0`..`21.0`).
#[must_use]
pub fn contrast_ratio(lhs: ColorToken, rhs: ColorToken) -> f64 {
    let l1 = relative_luminance(lhs);
    let l2 = relative_luminance(rhs);
    let (hi, lo) = if l1 > l2 { (l1, l2) } else { (l2, l1) };
    (hi + 0.05) / (lo + 0.05)
}

#[cfg(test)]
mod tests {
    use super::*;

    const BLACK: ColorToken = ColorToken::new("black", "#000000", 0x0000_0000);
    const WHITE: ColorToken = ColorToken::new("white", "#ffffff", 0x00FF_FFFF);

    fn assert_close(actual: f64, expected: f64, label: &str) {
        let difference = if actual > expected { actual - expected } else { expected - actual };
        assert!(difference < 1e-8, "{label}: got {actual}, expected {expected}");
    }

    fn assert_contrast(mode: (Surface, Appearance), fg: ColorToken, bg: ColorToken, min: f64) {
        let ratio = contrast_ratio(fg, bg);
        assert!(ratio >= min, "{mode:?}: {} on {} is {ratio:.2}, needs {min}", fg.name, bg.name);
    }

    #[test]
    #[should_panic(expected = "0x00RRGGBB")]
    fn color_token_rejects_a_set_top_byte() {
        let _ = ColorToken::new("invalid", "#112233", 0xFF11_2233);
    }

    // Expected values come from an independent `x ** 2.4` calculation of the WCAG 2.2 formula.
    #[test]
    fn luminance_math_matches_reference_values() {
        for (value, expected) in [
            (0.1, 0.003_981_071_705_534_974),
            (0.25, 0.035_896_823_593_657_35),
            (0.5, 0.189_464_570_813_799_78),
            (0.75, 0.501_356_941_302_938_5),
            (1.0, 1.0),
        ] {
            assert_close(pow_2_4(value), expected, "pow_2_4");
        }
        for (token, expected) in [
            (BLACK, 0.0),
            (WHITE, 1.0),
            (ColorToken::new("red", "#ff0000", 0x00FF_0000), 0.2126),
            (ColorToken::new("green", "#00ff00", 0x0000_FF00), 0.7152),
            (ColorToken::new("blue", "#0000ff", 0x0000_00FF), 0.0722),
            (ColorToken::new("mid gray", "#808080", 0x0080_8080), 0.215_860_500_113_899_26),
            // These two grays sit on either side of the 0.04045 sRGB linear threshold.
            (ColorToken::new("linear side", "#0a0a0a", 0x000A_0A0A), 0.003_035_269_835_488_375),
            (ColorToken::new("curve side", "#0b0b0b", 0x000B_0B0B), 0.003_346_535_763_899_161),
        ] {
            assert_close(relative_luminance(token), expected, token.name);
        }
        let gray = ColorToken::new("gray", "#777777", 0x0077_7777);
        assert_close(contrast_ratio(BLACK, WHITE), 21.0, "black on white");
        assert_close(contrast_ratio(WHITE, BLACK), 21.0, "white on black");
        assert_close(contrast_ratio(gray, WHITE), 4.478_089_453_577_214, "gray on white");
    }

    #[test]
    fn canonical_colors_and_hex_channels_match() {
        let light = palette(Surface::Oceanic, Appearance::Light);
        assert_eq!(light.background.hex, 0x00F7_F5ED);
        assert_eq!(light.background.hex_str, "#f7f5ed");
        assert_eq!(light.background.rgb, [0xF7, 0xF5, 0xED]);
        for (channel, expected) in light.background.srgb.into_iter().zip([0.968_627, 0.960_784, 0.929_412]) {
            assert!((expected - 1e-5..expected + 1e-5).contains(&channel), "srgb {channel}, expected {expected}");
        }
        assert_eq!(light.primary.hex, 0x0017_6359);
        assert_eq!(palette(Surface::Slate, Appearance::Dark).primary.hex, 0x006C_D6CC);
    }

    #[test]
    fn all_eight_modes_meet_wcag_aa_and_aaa_high_contrast() {
        let surfaces = [Surface::Oceanic, Surface::Slate];
        let modes = [
            (Appearance::Light, 4.5, 3.0, false),
            (Appearance::Dark, 4.5, 3.0, false),
            (Appearance::LightHighContrast, 7.0, 4.5, true),
            (Appearance::DarkHighContrast, 7.0, 4.5, true),
        ];
        for surface in surfaces {
            for (appearance, text_min, ctrl_min, is_hc) in modes {
                let p = palette(surface, appearance);
                let mode = (surface, appearance);
                let grounds = [p.background, p.panel, p.surface, p.muted, p.elevated];
                let inks = [
                    p.foreground,
                    p.muted_foreground,
                    p.primary,
                    p.accent,
                    p.success,
                    p.warning,
                    p.danger,
                    p.ai,
                    p.warm,
                ];
                for bg in grounds {
                    for fg in inks {
                        assert_contrast(mode, fg, bg, text_min);
                    }
                    assert_contrast(mode, p.input, bg, ctrl_min);
                    assert_contrast(mode, p.ring, bg, ctrl_min);
                }
                if is_hc {
                    assert_contrast(mode, p.border_strong, p.surface, ctrl_min);
                    assert_contrast(mode, p.border_strong, p.background, ctrl_min);
                }
                for (fg, bg) in [
                    (p.primary_foreground, p.primary),
                    (p.primary_foreground, p.primary_hover),
                    (p.accent_foreground, p.accent),
                    (p.accent_foreground, p.accent_hover),
                    (p.success_foreground, p.success),
                    (p.warning_foreground, p.warning),
                    (p.danger_foreground, p.danger),
                    (p.danger_foreground, p.danger_hover),
                    (p.ai_foreground, p.ai),
                    (p.warm_foreground, p.warm),
                ] {
                    assert_contrast(mode, fg, bg, text_min);
                }
                for (ink, subtle) in [
                    (p.primary, p.primary_subtle),
                    (p.accent, p.accent_subtle),
                    (p.success, p.success_subtle),
                    (p.warning, p.warning_subtle),
                    (p.danger, p.danger_subtle),
                    (p.ai, p.ai_subtle),
                    (p.warm, p.warm_subtle),
                ] {
                    assert_contrast(mode, p.foreground, subtle, text_min);
                    assert_contrast(mode, ink, subtle, text_min);
                }
                for chart in [p.chart1, p.chart2, p.chart3, p.chart4, p.chart5] {
                    assert_contrast(mode, chart, p.background, ctrl_min);
                    assert_contrast(mode, chart, p.surface, ctrl_min);
                }
            }
        }
    }

    #[test]
    fn scale_and_density_constants_match_contract() {
        assert_eq!(space::S4, 16);
        assert_eq!(space::S10, 40);
        assert_eq!(border::HAIRLINE, 1);
        assert_eq!(radius::LG, 12);
        assert_eq!(DENSITY_COMFORTABLE.card_pad_px, 16);
        assert_eq!(DENSITY_COMPACT.card_pad_px, 12);
        assert_eq!(DENSITY_COMFORTABLE.control_height_px, 36);
        assert_eq!(DENSITY_COMPACT.control_height_px, 32);
        assert_eq!(DENSITY_COMFORTABLE.table_head_height_px, 40);
        assert_eq!(DENSITY_COMPACT.table_head_height_px, 32);
        assert_eq!(DENSITY_COMFORTABLE.table_cell_pad_y_px, 12);
        assert_eq!(DENSITY_COMPACT.table_cell_pad_y_px, 8);
        assert_eq!(motion::DURATION_BASE_MS, 180);
    }
}
