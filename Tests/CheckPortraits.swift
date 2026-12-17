import Foundation
import ImageIO

/// Decode every rendered representation without saving test output or touching a user session.
@main struct CheckPortraits {
  struct Person: Decodable { let photos: [String] }
  struct Seed: Decodable {
    let people: [Person]
    let me: Person
  }

  static func main() async throws {
    let web = URL(fileURLWithPath: "Web", isDirectory: true)
    let js = try String(contentsOf: web.appendingPathComponent("data/seed.js"), encoding: .utf8)
    let body = js.components(separatedBy: "window.SEED=")[1].trimmingCharacters(
      in: .whitespacesAndNewlines
    ).dropLast()
    let seed = try JSONDecoder().decode(Seed.self, from: Data(body.utf8))
    let renderer = PortraitRenderer(folder: web.appendingPathComponent("media"))
    let keys = ([seed.me] + seed.people).flatMap(\.photos).sorted()
    for bad in [
      "../me.jpg", "a.png#1", "#2.25", "@9", "+8.9", "portraits/a.jpg#01", "portraits/a.png#2",
      "file:///photo.jpg",
    ] {
      precondition(PortraitRenderer.frame(bad) == nil, bad)
    }
    for key in keys {
      guard let frame = PortraitRenderer.frame(key),
        let file = CGImageSourceCreateWithURL(
          web.appendingPathComponent("media").appendingPathComponent(frame.name) as CFURL, nil),
        let properties = CGImageSourceCopyPropertiesAtIndex(file, 0, nil) as? [CFString: Any],
        let width = properties[kCGImagePropertyPixelWidth] as? Int,
        let height = properties[kCGImagePropertyPixelHeight] as? Int
      else { fatalError("Missing dimensions for \(key)") }
      precondition(height >= 1024 && width / frame.columns >= 576, key)
      if frame.columns == 2 {
        precondition(width == 1536 && height == 1024, key)
      }
      for large in [false, true] {
        guard let data = await renderer.render(key, large: large),
          let src = CGImageSourceCreateWithData(data as CFData, nil),
          let image = CGImageSourceCreateImageAtIndex(src, 0, nil)
        else { fatalError("Unreadable portrait \(key)") }
        precondition(max(image.width, image.height) == (large ? 1440 : 464), key)
      }
    }
    print("Verified original dimensions, grid and full-screen renders for \(keys.count) portraits.")
  }
}
