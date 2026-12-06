import AppKit

let root = URL(fileURLWithPath: CommandLine.arguments[1])
let icons = URL(fileURLWithPath: CommandLine.arguments[2])
let manifest = URL(fileURLWithPath: CommandLine.arguments[3])
let symbols = try JSONDecoder().decode([String:String].self, from: Data(contentsOf: manifest))
var bytes = 0
for name in symbols.keys.sorted() {
    let url = root.appendingPathComponent("symbols/\(name).png")
    let data = try Data(contentsOf: url)
    guard let bitmap = NSBitmapImageRep(data: data), bitmap.pixelsWide == 96, bitmap.pixelsHigh == 96, bitmap.hasAlpha else { fatalError("Invalid symbol export: \(name)") }
    var opaque = 0, clear = 0
    for x in 0..<96 { for y in 0..<96 {
        let alpha = bitmap.colorAt(x:x,y:y)!.alphaComponent
        if alpha > 0.1 { opaque += 1 }
        if alpha < 0.01 { clear += 1 }
        if x == 0 || y == 0 || x == 95 || y == 95 { precondition(alpha < 0.01, "Clipped symbol: \(name)") }
    }}
    precondition(opaque > 50 && clear > 1000, "Blank or opaque symbol: \(name)")
    bytes += data.count
}
for size in [16,32,128,256,512] { for scale in [1,2] {
    let suffix = scale == 2 ? "@2x" : ""
    let file = icons.appendingPathComponent("icon_\(size)x\(size)\(suffix).png")
    let bitmap = NSBitmapImageRep(data: try Data(contentsOf: file))!
    precondition(bitmap.pixelsWide == size*scale && bitmap.pixelsHigh == size*scale, "Wrong Dock icon dimensions")
}}
for (file, size) in [("appcycle.png",64),("appcycle@2x.png",128)] {
    let data = try Data(contentsOf: root.appendingPathComponent("brand/\(file)"))
    let bitmap = NSBitmapImageRep(data:data)!
    precondition(bitmap.pixelsWide == size && bitmap.pixelsHigh == size && bitmap.hasAlpha, "Wrong brand export")
    bytes += data.count
}
print("Verified \(symbols.count) nonblank transparent symbols, 10 exact-size Dock exports, 2 brand exports; UI asset payload: \(bytes) bytes.")
