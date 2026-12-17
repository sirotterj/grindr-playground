import Foundation
import SQLite3

@main struct CheckSessionStore {
  @MainActor static func main() async throws {
    // Never open a real installation. Hold a separate write lock on a scratch DB.
    let directory = FileManager.default.temporaryDirectory
      .appendingPathComponent(UUID().uuidString, isDirectory: true)
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    defer { try? FileManager.default.removeItem(at: directory) }
    let url = directory.appendingPathComponent("test.sqlite")
    var lock: OpaquePointer?
    precondition(sqlite3_open(url.path, &lock) == SQLITE_OK)
    defer { sqlite3_close(lock) }
    func sql(_ query: String) {
      precondition(sqlite3_exec(lock, query, nil, nil, nil) == SQLITE_OK)
    }
    sql(
      "CREATE TABLE sessions(id INTEGER PRIMARY KEY, body TEXT, revision INTEGER, updated_at TEXT)")
    sql("INSERT INTO sessions VALUES (1, 'base', 0, NULL)")
    let store = try LocalStore(opening: url)
    var notices: [SaveStatus] = []
    let writer = SessionWriter(write: store.write) { notices.append($0) }
    let sample = #"{"version":1,"me":{},"threads":{}}"#
    precondition(store.write(sample) == .saved)
    sql("BEGIN EXCLUSIVE")
    precondition((try? store.sessionBody()) == nil)
    sql("ROLLBACK")
    let restored = try store.sessionBody()
    precondition(restored == sample)
    precondition(store.write("base") == .saved)
    precondition((try? store.sessionBody()) == nil)
    sql("BEGIN IMMEDIATE")
    writer.submit("older")
    writer.submit("newest 🔥")
    precondition(notices == [.unavailable])
    precondition(writer.pending == "newest 🔥" && store.read() == "base")
    sql("ROLLBACK")
    try await Task.sleep(nanoseconds: 1_400_000_000)
    precondition(writer.pending == nil && store.read() == "newest 🔥")
    precondition(notices == [.unavailable, .saved])
    sql("DELETE FROM sessions")
    precondition(store.write("missing row") == .unavailable)
    precondition(SaveStatus.failure(SQLITE_FULL, systemError: 0) == .storageFull)
    precondition(SaveStatus.failure(SQLITE_CANTOPEN, systemError: ENOSPC) == .storageFull)
    precondition(SaveStatus.failure(SQLITE_IOERR, systemError: ENOSPC) == .storageFull)
    precondition(SaveStatus.failure(SQLITE_BUSY, systemError: 0) == .unavailable)

    // Exercise repeated disk-full retries and a foreground flush before the timer.
    notices.removeAll()
    var attempts: [String] = []
    var full = true
    let delayed = SessionWriter(write: {
      attempts.append($0)
      return full ? .storageFull : .saved
    }) { notices.append($0) }
    delayed.submit("first")
    delayed.flush()
    for i in 1...100 { delayed.submit("edit \(i)") }
    precondition(delayed.pending == "edit 100" && notices == [.storageFull])
    full = false
    delayed.flush()
    delayed.submit("last")
    precondition(notices == [.storageFull, .saved] && delayed.pending == nil)
    precondition(attempts == ["first", "first", "edit 100", "last"])
    print(
      "Session recovery passed. exclusive read lock, write lock, automatic retry, low storage and newest edits."
    )
  }
}
