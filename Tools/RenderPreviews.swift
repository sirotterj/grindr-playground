import Foundation

/// Prewarm the grid and map from the very same renderer as the full-page viewer.
/// Only use the fictional fixture. Runtime user-created content is never read.
@main struct RenderPreviews {
  struct Profile: Decodable {
    let id: String
    let photos: [String]
  }
  struct Fixture: Decodable {
    let me: Profile
    let people: [Profile]
  }
  static func main() async throws {
    let web = URL(fileURLWithPath: "Web", isDirectory: true)
    let source = try String(contentsOf: web.appendingPathComponent("data/seed.js"), encoding: .utf8)
    let json = source.components(separatedBy: "window.SEED=")[1].trimmingCharacters(
      in: .whitespacesAndNewlines
    ).dropLast()
    let seed = try JSONDecoder().decode(Fixture.self, from: Data(json.utf8))
    let renderer = PortraitRenderer(folder: web.appendingPathComponent("media"))
    let folder = web.appendingPathComponent("media/thumbs")
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    var index = [String: String]()
    for p in [seed.me] + seed.people {
      precondition(p.id.range(of: "^[a-z0-9]+$", options: .regularExpression) != nil)
      for (offset, key) in p.photos.enumerated() {
        guard let data = await renderer.render(key, large: false) else {
          fatalError("Bad preview key \(key)")
        }
        let name = "\(p.id)-\(offset).jpg"
        try data.write(to: folder.appendingPathComponent(name), options: .atomic)
        index[key] = name
      }
    }
    let js = try JSONSerialization.data(
      withJSONObject: index, options: [.sortedKeys, .withoutEscapingSlashes])
    try
      ("// Generated grid, map and gallery preview index\nwindow.PREVIEWS="
      + String(decoding: js, as: UTF8.self) + ";\n").write(
        to: web.appendingPathComponent("data/previews.js"), atomically: true, encoding: .utf8)
    print("Prepared \(index.count) local thumbnails.")
  }
}
