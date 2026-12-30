// Draws the app icon: night forest tile, big moon, a glowing flower.
import AppKit
let out = CommandLine.arguments[1]
try? FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
func draw(_ px: Int) -> Data {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4,
                               hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let s = CGFloat(px), i = s * 0.1, r = NSRect(x: i, y: i, width: s - 2 * i, height: s - 2 * i), u = r.width
    let tile = NSBezierPath(roundedRect: r, xRadius: u * 0.225, yRadius: u * 0.225)
    NSGradient(colors: [NSColor(srgbRed: 0.11, green: 0.25, blue: 0.19, alpha: 1), NSColor(srgbRed: 0.02, green: 0.05, blue: 0.08, alpha: 1)])!.draw(in: tile, angle: 90)
    NSGraphicsContext.current?.saveGraphicsState(); tile.addClip()
    // moon + glow
    let mc = NSPoint(x: r.minX + u * 0.70, y: r.minY + u * 0.72)
    NSGradient(colors: [NSColor(srgbRed: 1, green: 0.96, blue: 0.82, alpha: 0.45), NSColor(srgbRed: 1, green: 0.96, blue: 0.82, alpha: 0)])!
        .draw(fromCenter: mc, radius: 0, toCenter: mc, radius: u * 0.32, options: [])
    NSColor(srgbRed: 0.99, green: 0.95, blue: 0.85, alpha: 1).setFill()
    NSBezierPath(ovalIn: NSRect(x: mc.x - u * 0.12, y: mc.y - u * 0.12, width: u * 0.24, height: u * 0.24)).fill()
    // hills
    NSColor(srgbRed: 0.04, green: 0.10, blue: 0.08, alpha: 1).setFill()
    let hill = NSBezierPath(); hill.move(to: NSPoint(x: r.minX, y: r.minY + u * 0.30))
    hill.curve(to: NSPoint(x: r.maxX, y: r.minY + u * 0.26), controlPoint1: NSPoint(x: r.minX + u * 0.35, y: r.minY + u * 0.40), controlPoint2: NSPoint(x: r.minX + u * 0.65, y: r.minY + u * 0.20))
    hill.line(to: NSPoint(x: r.maxX, y: r.minY)); hill.line(to: NSPoint(x: r.minX, y: r.minY)); hill.close(); hill.fill()
    // flower stem + leaves
    let fx = r.minX + u * 0.38, base = r.minY + u * 0.18, top = r.minY + u * 0.52
    let stem = NSBezierPath(); stem.move(to: NSPoint(x: fx, y: base)); stem.curve(to: NSPoint(x: fx, y: top), controlPoint1: NSPoint(x: fx + u * 0.05, y: base + u * 0.12), controlPoint2: NSPoint(x: fx - u * 0.03, y: top - u * 0.1))
    stem.lineWidth = u * 0.025; NSColor(srgbRed: 0.42, green: 0.70, blue: 0.50, alpha: 1).setStroke(); stem.lineCapStyle = .round; stem.stroke()
    NSColor(srgbRed: 0.44, green: 0.70, blue: 0.50, alpha: 1).setFill()
    for (dx, dy, a) in [(-0.06, 0.29, 30.0), (0.06, 0.38, -30.0)] {
        let t = NSAffineTransform(); t.translateX(by: fx + u * dx, yBy: r.minY + u * dy); t.rotate(byDegrees: a)
        let l = NSBezierPath(ovalIn: NSRect(x: -u * 0.06, y: -u * 0.022, width: u * 0.12, height: u * 0.044)); l.transform(using: t as AffineTransform); l.fill()
    }
    // glowing bloom
    let fc = NSPoint(x: fx, y: top)
    NSGradient(colors: [NSColor(srgbRed: 0.89, green: 0.73, blue: 0.35, alpha: 0.7), NSColor(srgbRed: 0.89, green: 0.73, blue: 0.35, alpha: 0)])!
        .draw(fromCenter: fc, radius: 0, toCenter: fc, radius: u * 0.2, options: [])
    NSColor(srgbRed: 0.93, green: 0.76, blue: 0.38, alpha: 1).setFill()
    for k in 0..<7 {
        let t = NSAffineTransform(); t.translateX(by: fc.x, yBy: fc.y); t.rotate(byDegrees: CGFloat(k) * 360 / 7)
        let p = NSBezierPath(ovalIn: NSRect(x: -u * 0.035, y: u * 0.01, width: u * 0.07, height: u * 0.1)); p.transform(using: t as AffineTransform); p.fill()
    }
    NSColor(srgbRed: 1, green: 0.96, blue: 0.8, alpha: 1).setFill()
    NSBezierPath(ovalIn: NSRect(x: fc.x - u * 0.03, y: fc.y - u * 0.03, width: u * 0.06, height: u * 0.06)).fill()
    // fireflies
    NSColor(srgbRed: 0.95, green: 1, blue: 0.7, alpha: 0.9).setFill()
    for (x, y) in [(0.62, 0.40), (0.78, 0.33), (0.22, 0.62), (0.55, 0.56)] {
        NSBezierPath(ovalIn: NSRect(x: r.minX + u * x, y: r.minY + u * y, width: u * 0.02, height: u * 0.02)).fill()
    }
    NSGraphicsContext.current?.restoreGraphicsState()
    NSGraphicsContext.restoreGraphicsState()
    return rep.representation(using: .png, properties: [:])!
}
for (n, px) in [("16x16", 16), ("16x16@2x", 32), ("32x32", 32), ("32x32@2x", 64), ("128x128", 128), ("128x128@2x", 256),
                ("256x256", 256), ("256x256@2x", 512), ("512x512", 512), ("512x512@2x", 1024)] {
    try! draw(px).write(to: URL(fileURLWithPath: "\(out)/icon_\(n).png"))
}
