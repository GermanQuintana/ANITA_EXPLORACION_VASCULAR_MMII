import AppKit

let out = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
for size in [16, 32, 128, 256, 512] {
  for scale in [1, 2] {
    let px = size * scale
    let image = NSBitmapImageRep(
      bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4,
      hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: image)!
    let ctx = NSGraphicsContext.current!.cgContext
    let f = CGFloat(px) / 48
    ctx.translateBy(x: 4 * f, y: 44 * f)
    ctx.scaleBy(x: f, y: -f)
    ctx.setShadow(
      offset: CGSize(width: 0, height: -f * 0.5), blur: f,
      color: NSColor.black.withAlphaComponent(0.25).cgColor)
    ctx.addPath(
      CGPath(
        roundedRect: CGRect(x: 0, y: 0, width: 40, height: 40), cornerWidth: 9, cornerHeight: 9,
        transform: nil))
    ctx.setFillColor(NSColor(srgbRed: 0.13, green: 0.39, blue: 0.94, alpha: 1).cgColor)
    ctx.fillPath()
    ctx.setShadow(offset: .zero, blur: 0, color: nil)
    ctx.setLineWidth(2.7)
    ctx.setLineCap(.round)
    func p(_ x: Int, _ y: Int) -> CGPoint { CGPoint(x: x, y: y) }
    ctx.setStrokeColor(NSColor.white.withAlphaComponent(0.65).cgColor)
    ctx.move(to: p(21, 22))
    ctx.addCurve(to: p(30, 17), control1: p(22, 19), control2: p(27, 21))
    ctx.move(to: p(20, 17))
    ctx.addCurve(to: p(13, 9), control1: p(20, 13), control2: p(15, 14))
    ctx.strokePath()
    ctx.setStrokeColor(NSColor.white.cgColor)
    ctx.move(to: p(19, 32))
    ctx.addCurve(to: p(21, 15), control1: p(19, 25), control2: p(23, 22))
    ctx.addLine(to: p(19, 8))
    ctx.move(to: p(21, 19))
    ctx.addCurve(to: p(29, 9), control1: p(21, 13), control2: p(28, 14))
    ctx.move(to: p(20, 26))
    ctx.addCurve(to: p(10, 14), control1: p(18, 19), control2: p(11, 22))
    ctx.strokePath()
    NSGraphicsContext.restoreGraphicsState()
    let suffix = scale == 2 ? "@2x.png" : ".png"
    try image.representation(using: .png, properties: [:])!.write(
      to: out.appendingPathComponent("icon_\(size)x\(size)" + suffix))
  }
}
