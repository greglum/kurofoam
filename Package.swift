// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Kurofoam",
    platforms: [
        .macOS(.v15),
        .iOS(.v18)
    ],
    products: [
        .library(
            name: "Kurofoam",
            targets: ["Kurofoam"]
        ),
        .library(
            name: "Shelfwake",
            targets: ["Shelfwake"]
        )
    ],
    targets: [
        .target(
            name: "Kurofoam",
            resources: [
                .process("Resources")
            ]
        ),
        .target(
            name: "Shelfwake",
            dependencies: ["Kurofoam"]
        ),
        .testTarget(
            name: "KurofoamTests",
            dependencies: ["Kurofoam", "Shelfwake"]
        )
    ]
)
