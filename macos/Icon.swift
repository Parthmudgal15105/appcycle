import AppKit
let output = CommandLine.arguments[1]
for size in [16,32,128,256,512] {
    for scale in [1,2] {
        let pixels = size * scale
        guard let rep = NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:pixels,pixelsHigh:pixels,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0),
              let context = NSGraphicsContext(bitmapImageRep:rep) else { fatalError("Cannot render app icon") }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = context
        let p = CGFloat(pixels)
        let rect = NSRect(x:p*0.08,y:p*0.08,width:p*0.84,height:p*0.84)
        NSColor(calibratedRed:0.055,green:0.12,blue:0.125,alpha:1).setFill()
        NSBezierPath(roundedRect:rect,xRadius:p*0.19,yRadius:p*0.19).fill()
        let text = "a" as NSString
        text.draw(at:NSPoint(x:p*0.29,y:p*0.18),withAttributes:[.font:NSFont.systemFont(ofSize:p*0.62,weight:.bold),.foregroundColor:NSColor(calibratedRed:0.525,green:0.812,blue:0.761,alpha:1)])
        let arrow = "↗" as NSString
        arrow.draw(at:NSPoint(x:p*0.57,y:p*0.54),withAttributes:[.font:NSFont.systemFont(ofSize:p*0.25,weight:.medium),.foregroundColor:NSColor(calibratedRed:0.525,green:0.812,blue:0.761,alpha:1)])
        NSGraphicsContext.restoreGraphicsState()
        let suffix = scale == 2 ? "@2x" : ""
        try rep.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"\(output)/icon_\(size)x\(size)\(suffix).png"))
    }
}
