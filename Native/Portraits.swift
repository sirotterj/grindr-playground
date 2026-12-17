import CoreImage
import Foundation
import WebKit

/// Render individual gallery frames at display size. Never write back to the photo library or bundle.
actor PortraitRenderer {
  struct Frame {
    let name: String
    let column: Int
    let columns: Int
  }

  private let folder: URL
  private let context = CIContext(options: [.cacheIntermediates: false])
  private let cache = NSCache<NSString, NSData>()
  private let color = CGColorSpace(name: CGColorSpace.sRGB)!
  private var lastSource: (name: String, image: CIImage)?

  init(folder: URL) {
    self.folder = folder
    cache.totalCostLimit = 24 * 1024 * 1024
  }

  // Only the media directory and its portrait subdirectory are valid sources.
  static func frame(_ key: String) -> Frame? {
    let parts = key.split(separator: "#", omittingEmptySubsequences: false)
    guard (1...2).contains(parts.count) else { return nil }
    let name = String(parts[0])
    guard
      name.range(
        of: #"^(?:portraits/)?[a-z0-9-]+\.(?:jpg|png|webp)$"#, options: .regularExpression
      ) != nil
    else { return nil }
    if parts.count == 1 { return Frame(name: name, column: 0, columns: 1) }
    guard name.hasPrefix("portraits/"), parts[1] == "0" || parts[1] == "1" else { return nil }
    return Frame(name: name, column: parts[1] == "1" ? 1 : 0, columns: 2)
  }

  /// Crop the selected frame before filtering to avoid sampling its neighbor.
  func render(_ key: String, large: Bool) -> Data? {
    if Task.isCancelled { return nil }
    return autoreleasepool { renderFrame(key, large: large) }
  }

  private func renderFrame(_ key: String, large: Bool) -> Data? {
    let cacheID = ((large ? "full:" : "grid:") + key) as NSString
    if let hit = cache.object(forKey: cacheID) { return hit as Data }
    guard let frame = Self.frame(key) else { return nil }
    if lastSource?.name != frame.name {
      let url = folder.appendingPathComponent(frame.name)
      guard let source = CIImage(contentsOf: url, options: [.applyOrientationProperty: true]) else {
        return nil
      }
      lastSource = (frame.name, source)
    }
    guard let source = lastSource?.image else { return nil }
    let width = source.extent.width / CGFloat(frame.columns)
    let height = source.extent.height
    let rect = CGRect(
      x: CGFloat(frame.column) * width, y: 0,
      width: width, height: height)
    let inset: CGFloat = frame.columns > 1 ? 2 : 0
    let crop = rect.insetBy(dx: inset, dy: inset).integral
    let sample = source.cropped(to: crop).transformed(
      by: CGAffineTransform(translationX: -crop.minX, y: -crop.minY))
    let edge: CGFloat = large ? 1440 : 464
    let scale = edge / max(crop.width, crop.height)
    let target = CGRect(
      x: 0, y: 0, width: (crop.width * scale).rounded(), height: (crop.height * scale).rounded())
    let scaled = sample.clampedToExtent()
      .applyingFilter(
        "CILanczosScaleTransform",
        parameters: [kCIInputScaleKey: scale, kCIInputAspectRatioKey: 1.0]
      )
      .cropped(to: target)
    // Slightly wider radius for a low-resolution source. Avoid sharpening chroma noise.
    let radius = min(3.2, max(1.0, scale * 0.84))
    let sharp = scaled.clampedToExtent().applyingFilter(
      "CISharpenLuminance",
      parameters: [
        kCIInputSharpnessKey: large ? 0.46 : 0.31, kCIInputRadiusKey: radius,
      ]
    ).cropped(to: target)
    guard
      let data = context.jpegRepresentation(
        of: sharp, colorSpace: color,
        options: [
          CIImageRepresentationOption(rawValue: "kCGImageDestinationLossyCompressionQuality"): 0.93
        ])
    else { return nil }
    cache.setObject(data as NSData, forKey: cacheID, cost: data.count)
    return data
  }
}

/// The WebKit bridge accepts only bundled portrait keys. A canceled page must never
/// receive a response, including when the user quickly swipes between profiles.
@MainActor final class PortraitScheme: NSObject, WKURLSchemeHandler {
  private let renderer: PortraitRenderer
  private var requests: [ObjectIdentifier: Task<Void, Never>] = [:]

  init(folder: URL) { renderer = PortraitRenderer(folder: folder) }

  func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
    guard let url = task.request.url, ["full", "grid"].contains(url.host ?? ""),
      let key = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: {
        $0.name == "asset"
      })?.value
    else {
      task.didFailWithError(URLError(.badURL))
      return
    }
    let id = ObjectIdentifier(task)
    requests[id] = Task { @MainActor [renderer, weak self] in
      let data = await renderer.render(key, large: url.host == "full")
      guard !Task.isCancelled else { return }
      self?.requests.removeValue(forKey: id)
      guard let data else {
        task.didFailWithError(URLError(.fileDoesNotExist))
        return
      }
      task.didReceive(
        URLResponse(
          url: url, mimeType: "image/jpeg", expectedContentLength: data.count, textEncodingName: nil
        ))
      task.didReceive(data)
      task.didFinish()
    }
  }

  func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
    requests.removeValue(forKey: ObjectIdentifier(task))?.cancel()
  }
}
