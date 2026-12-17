import Foundation
import SQLite3

final class LocalStore {
  private var db: OpaquePointer?
  convenience init(source: URL) throws {
    let fm = FileManager.default
    let support = try fm.url(
      for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
    let folder = support.appendingPathComponent("GrindrPlayground", isDirectory: true)
    try fm.createDirectory(at: folder, withIntermediateDirectories: true)
    let dest = folder.appendingPathComponent("session-v2.sqlite")
    let existing = fm.fileExists(atPath: dest.path)
    if !existing {
      // Stage the new schema and migrate the session before publishing it.
      // An interrupted first launch leaves the previous database untouched.
      let temp = folder.appendingPathComponent(UUID().uuidString + ".sqlite")
      defer { try? fm.removeItem(at: temp) }
      try fm.copyItem(at: source, to: temp)
      try fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: temp.path)
      let previous = folder.appendingPathComponent("session-v1.sqlite")
      if fm.fileExists(atPath: previous.path) {
        let old = try LocalStore(opening: previous, readOnly: true)
        let next = try LocalStore(opening: temp)
        guard try next.write(old.sessionBody()) == .saved else {
          throw CocoaError(.fileWriteUnknown)
        }
      }
      try fm.moveItem(at: temp, to: dest)
    }
    try self.init(opening: dest)
    if existing, let package = try? LocalStore(opening: source, readOnly: true),
      let seed = package.read()
    {
      // Older compact sessions already read the new profiles from WebKit.
      // Keep the SQL views in sync without replacing edits in sessions.
      refreshCast(from: seed)
    }
  }

  private func refreshCast(from seed: String) {
    let sql = """
      INSERT INTO cast_defaults(id, data)
      SELECT json_extract(value,'$.id'), value FROM json_each(?,'$.people')
      WHERE json_type(value,'$.id') = 'text'
      ON CONFLICT(id) DO UPDATE SET data=excluded.data
      WHERE cast_defaults.data <> excluded.data
      """
    var st: OpaquePointer?
    defer { sqlite3_finalize(st) }
    let transient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)
    guard sqlite3_prepare_v2(db, sql, -1, &st, nil) == SQLITE_OK,
      sqlite3_bind_text(st, 1, seed, -1, transient) == SQLITE_OK,
      sqlite3_step(st) == SQLITE_DONE
    else {
      // This is a derived index. The next launch retries if the file was busy.
      NSLog("Could not refresh the bundled profile index (%d)", sqlite3_errcode(db))
      return
    }
  }
  init(opening url: URL, readOnly: Bool = false) throws {
    let access = readOnly ? SQLITE_OPEN_READONLY : SQLITE_OPEN_READWRITE
    guard sqlite3_open_v2(url.path, &db, access | SQLITE_OPEN_FULLMUTEX, nil) == SQLITE_OK
    else { throw CocoaError(.fileReadUnknown) }
    sqlite3_busy_timeout(db, 200)
  }
  deinit { sqlite3_close(db) }
  func read() -> String? {
    var st: OpaquePointer?
    defer { sqlite3_finalize(st) }
    guard sqlite3_prepare_v2(db, "SELECT body FROM sessions WHERE id=1", -1, &st, nil) == SQLITE_OK,
      sqlite3_step(st) == SQLITE_ROW, let value = sqlite3_column_text(st, 0)
    else { return nil }
    return String(cString: value)
  }
  func sessionBody() throws -> String {
    guard let body = read(),
      let value = try JSONSerialization.jsonObject(with: Data(body.utf8)) as? [String: Any],
      value["version"] as? Int == 1,
      value["me"] is [String: Any], value["threads"] is [String: Any]
    else { throw CocoaError(.fileReadCorruptFile) }
    return body
  }

  func write(_ value: String) -> SaveStatus {
    var st: OpaquePointer?
    defer { sqlite3_finalize(st) }
    let sql =
      "UPDATE sessions SET body=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=1"
    let transient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)
    guard sqlite3_prepare_v2(db, sql, -1, &st, nil) == SQLITE_OK,
      sqlite3_bind_text(st, 1, value, -1, transient) == SQLITE_OK,
      sqlite3_step(st) == SQLITE_DONE, sqlite3_changes(db) == 1
    else {
      return SaveStatus.failure(sqlite3_errcode(db), systemError: sqlite3_system_errno(db))
    }
    return .saved
  }
}

enum SaveStatus {
  case saved, storageFull, unavailable

  static func failure(_ code: Int32, systemError: Int32) -> SaveStatus {
    // Opening a rollback journal on a full volume can report CANTOPEN or IOERR.
    let journalFailure = code == SQLITE_CANTOPEN || code == SQLITE_IOERR
    return code == SQLITE_FULL || (journalFailure && systemError == ENOSPC)
      ? .storageFull : .unavailable
  }
}

/// WebKit sends complete snapshots. After a failed write only the newest one
/// needs to survive, including across a WebKit content process restart.
@MainActor final class SessionWriter {
  private let write: (String) -> SaveStatus
  private let notify: (SaveStatus) -> Void
  private var retry: Task<Void, Never>?
  private var delay = 1
  private(set) var pending: String?

  init(write: @escaping (String) -> SaveStatus, notify: @escaping (SaveStatus) -> Void) {
    self.write = write
    self.notify = notify
  }

  func submit(_ body: String) {
    pending = body
    if retry == nil { flush() }
  }

  func flush() {
    guard let body = pending else { return }
    let recovering = retry != nil
    retry?.cancel()
    retry = nil
    let status = write(body)
    if status == .saved {
      pending = nil
      delay = 1
      if recovering { notify(.saved) }
      return
    }
    if !recovering { notify(status) }
    let seconds = delay
    delay = min(delay * 2, 30)
    retry = Task { [weak self] in
      try? await Task.sleep(nanoseconds: UInt64(seconds) * 1_000_000_000)
      guard !Task.isCancelled else { return }
      self?.flush()
    }
  }
}
