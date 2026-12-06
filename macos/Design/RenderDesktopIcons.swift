import AppKit

// One export manifest, exact pixel dimensions, and aspect-fit geometry.
// PNG is used because WKWebView file URLs cannot reliably load file-backed masks.
let folder = URL(fileURLWithPath: CommandLine.arguments[1])
let manifest = URL(fileURLWithPath: CommandLine.arguments[2])
let symbols = try JSONDecoder().decode([String: String].self, from: Data(contentsOf: manifest))
try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
for file in try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil) where file.pathExtension == "png" {
    try FileManager.default.removeItem(at: file)
}
let pixels = 96
let canvas = CGFloat(20)
for (key, name) in symbols.sorted(by: { $0.key < $1.key }) {
    let configuration = NSImage.SymbolConfiguration(pointSize: 18, weight: .regular)
        .applying(.init(paletteColors: [NSColor(calibratedRed: 36/255, green: 110/255, blue: 104/255, alpha: 1)]))
    guard let symbol = NSImage(systemSymbolName: name, accessibilityDescription: nil)?.withSymbolConfiguration(configuration),
          let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
          let context = NSGraphicsContext(bitmapImageRep: bitmap) else { fatalError("Cannot render SF Symbol: \(name)") }
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = context
    context.cgContext.scaleBy(x: CGFloat(pixels)/canvas, y: CGFloat(pixels)/canvas)
    let scale = min(18/symbol.size.width, 18/symbol.size.height)
    let size = NSSize(width: symbol.size.width*scale, height: symbol.size.height*scale)
    symbol.draw(in: NSRect(x: (canvas-size.width)/2, y: (canvas-size.height)/2, width: size.width, height: size.height))
    NSGraphicsContext.restoreGraphicsState()
    guard let png = bitmap.representation(using: .png, properties: [:]) else { fatalError("Cannot encode \(name)") }
    try png.write(to: folder.appendingPathComponent(key + ".png"))
}
