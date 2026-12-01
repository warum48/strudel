import Foundation
import Vision
import AppKit

let args = CommandLine.arguments
guard args.count > 1 else { print("usage: ocr <image>"); exit(1) }
let url = URL(fileURLWithPath: args[1])
guard let img = NSImage(contentsOf: url), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { exit(2) }

let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.usesLanguageCorrection = false
request.recognitionLanguages = ["en-US"]
let handler = VNImageRequestHandler(cgImage: cg, options: [:])
do { try handler.perform([request]) } catch { print("ERR \(error)"); exit(3) }

guard let obs = request.results else { exit(4) }
let items: [(Double, Double, String)] = obs.compactMap { o in
    guard let c = o.topCandidates(1).first else { return nil }
    let b = o.boundingBox
    return (Double(1.0 - b.midY), Double(b.midX), c.string)
}
for item in items.sorted(by: { abs($0.0 - $1.0) > 0.008 ? $0.0 < $1.0 : $0.1 < $1.1 }) {
    print(String(format: "%.4f %.4f\t%@", item.0, item.1, item.2))
}
