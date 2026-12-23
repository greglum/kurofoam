import SwiftUI
import XCTest
@testable import Kurofoam

#if canImport(AppKit) && !targetEnvironment(macCatalyst)
import AppKit
#endif

@MainActor
final class KurofoamButtonStyleTests: XCTestCase {
    private func render(_ view: some View) throws -> CGImage {
        let renderer = ImageRenderer(content: view)
        renderer.scale = 1
        return try XCTUnwrap(renderer.cgImage)
    }

    /// Reads one pixel as sRGB red, green, blue, and alpha. The origin is the top left corner.
    private func pixel(_ image: CGImage, x: Int, y: Int) throws -> [Double] {
        var bytes = [UInt8](repeating: 0, count: 4)
        try bytes.withUnsafeMutableBytes { buffer in
            let context = try XCTUnwrap(CGContext(
                data: buffer.baseAddress,
                width: 1,
                height: 1,
                bitsPerComponent: 8,
                bytesPerRow: 4,
                space: XCTUnwrap(CGColorSpace(name: CGColorSpace.sRGB)),
                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
            ))
            let bounds = CGRect(x: -x, y: y - image.height + 1, width: image.width, height: image.height)
            context.draw(image, in: bounds)
        }
        return bytes.map { Double($0) / 255 }
    }

    func testButtonFillIsAtLeastTheDensityControlHeight() throws {
        #if os(iOS)
        let heights = [(KurofoamDensity.comfortable, 44), (.compact, 44)]
        #else
        let heights = [(KurofoamDensity.comfortable, 36), (.compact, 32)]
        #endif
        for (density, expected) in heights {
            // A 1pt label keeps text metrics from hiding a missing minimum.
            let image = try render(
                Button {} label: { Color.clear.frame(width: 8, height: 1) }
                    .buttonStyle(KurofoamButtonStyle(role: .primary))
                    .kurofoamDensity(density)
            )
            XCTAssertEqual(image.height, expected, "\(density) button height")
            let topEdge = try pixel(image, x: image.width / 2, y: 1)
            XCTAssertEqual(topEdge[3], 1, accuracy: 0.02, "\(density) fill must reach the full height")
        }
    }

    func testPrimaryButtonFollowsSurfaceAndColorSchemeFromEnvironment() throws {
        let image = try render(
            Button("Save") {}
                .buttonStyle(KurofoamButtonStyle(role: .primary))
                .kurofoamSurface(.slate)
                .environment(\.colorScheme, .dark)
        )
        let fill = try pixel(image, x: 5, y: image.height / 2)
        // The system Increase Contrast setting decides which Slate dark primary applies.
        let slateDark = [KurofoamPalette.slate.darkValues, KurofoamPalette.slate.darkHighContrastValues].map(\.primary)
        XCTAssertTrue(
            slateDark.contains { primary in
                zip(fill, [primary.red, primary.green, primary.blue]).allSatisfy { abs($0 - $1) < 0.02 }
            },
            "Expected the Slate dark primary fill, got \(fill)"
        )
    }

    func testQuietButtonGainsAnEdgeOnlyInHighContrast() {
        for surface in KurofoamSurface.allCases {
            let palette = KurofoamPalette.palette(for: surface)
            for colorScheme in [ColorScheme.light, .dark] {
                for isPressed in [false, true] {
                    let message = "\(surface) \(colorScheme) pressed: \(isPressed)"
                    let border = { (contrast: ColorSchemeContrast) in
                        KurofoamButtonStyle.resolvedColors(
                            role: .quiet,
                            palette: palette,
                            colorScheme: colorScheme,
                            contrast: contrast,
                            isPressed: isPressed
                        ).border
                    }
                    let strong = palette.color(\.borderStrong, colorScheme: colorScheme, contrast: .increased)
                    XCTAssertEqual(border(.standard), .clear, message)
                    XCTAssertEqual(border(.increased), strong, message)
                }
            }
        }
    }
    #if canImport(AppKit) && !targetEnvironment(macCatalyst)
    func testQuietButtonTakesClicksInItsPadding() throws {
        var clicks = 0
        let host = NSHostingView(
            rootView: Button("Save") { clicks += 1 }.buttonStyle(KurofoamButtonStyle(role: .quiet))
        )
        host.frame = CGRect(origin: .zero, size: host.fittingSize)
        // SwiftUI only delivers clicks to an ordered window, so keep it transparent and off screen.
        let window = KeyWindow(contentRect: host.frame, styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.alphaValue = 0
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -20000, y: -20000))
        window.orderFrontRegardless()
        defer { window.orderOut(nil) }
        host.layoutSubtreeIfNeeded()

        try click(window, at: CGPoint(x: host.frame.midX, y: host.frame.midY))
        waitUntil { clicks >= 1 }
        try XCTSkipIf(clicks == 0, "This environment does not deliver synthetic clicks, even to the button label")
        try click(window, at: CGPoint(x: 5, y: host.frame.midY))
        waitUntil { clicks >= 2 }
        XCTAssertEqual(clicks, 2, "A click in the padding must press the button")
    }

    private func waitUntil(_ condition: () -> Bool) {
        let deadline = Date().addingTimeInterval(2)
        while !condition(), Date() < deadline {
            RunLoop.main.run(until: Date().addingTimeInterval(0.01))
        }
    }

    private func click(_ window: NSWindow, at point: CGPoint) throws {
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            window.sendEvent(try XCTUnwrap(NSEvent.mouseEvent(
                with: type,
                location: point,
                modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime,
                windowNumber: window.windowNumber,
                context: nil,
                eventNumber: 1,
                clickCount: 1,
                pressure: type == .leftMouseDown ? 1 : 0
            )))
        }
    }
    #endif
}

#if canImport(AppKit) && !targetEnvironment(macCatalyst)
private final class KeyWindow: NSWindow {
    override var isKeyWindow: Bool { true }
}
#endif
