"""Test the release client without opening or deleting a tester's app container."""

import json
import plistlib
from pathlib import Path
import sqlite3
from subprocess import PIPE, run
from tempfile import TemporaryDirectory
import time
from uuid import uuid4


def command(*args):
    return run(args, check=True, stdout=PIPE, text=True).stdout.strip()


def launch(device, bundle, *, lock_on_open=False):
    """Wait for JavaScript to write a compact session through the native bridge."""
    folder = Path(
        command("xcrun", "simctl", "get_app_container", device, bundle, "data")
    )
    db = folder / "Library/Application Support/GrindrPlayground/session-v2.sqlite"
    if lock_on_open:
        # Hold a real read lock across startup, then let the client recover.
        with sqlite3.connect(db) as locked:
            locked.execute("BEGIN EXCLUSIVE")
            command("xcrun", "simctl", "launch", device, bundle)
            time.sleep(3)
    else:
        command("xcrun", "simctl", "launch", device, bundle)
    deadline = time.monotonic() + 40
    while time.monotonic() < deadline:
        if db.exists():
            try:
                with sqlite3.connect(db.as_uri() + "?mode=ro", uri=True) as conn:
                    body = conn.execute(
                        "SELECT body FROM sessions WHERE id=1"
                    ).fetchone()[0]
                state = json.loads(body)
                if (
                    state.get("startedAt")
                    and state.get("sawLabs")
                    and "castChanges" in state
                ):
                    command("xcrun", "simctl", "terminate", device, bundle)
                    return db, state
            except sqlite3.OperationalError:
                pass  # The database can still be getting copied on first launch.
        time.sleep(0.25)
    raise TimeoutError("The client did not persist an initialized session")


def check(device, app):
    bundle = "local.hackathon.grindrplayground.reinstallcheck." + uuid4().hex
    plist = app / "Info.plist"
    command("plutil", "-replace", "CFBundleIdentifier", "-string", bundle, plist)
    command(
        "plutil", "-replace", "CFBundleDisplayName", "-string", "Install Check", plist
    )
    command("codesign", "--force", "--sign", "-", app)
    command("codesign", "--verify", "--deep", "--strict", app)

    def install():
        command("xcrun", "simctl", "install", device, app)
        installed = command(
            "xcrun", "simctl", "get_app_container", device, bundle, "app"
        )
        command("diff", "-qr", "-x", ".DS_Store", "Web", Path(installed) / "Web")
        with (Path(installed) / "Info.plist").open("rb") as stream:
            icon = plistlib.load(stream)["CFBundleIcons"]["CFBundlePrimaryIcon"]
        assert icon["CFBundleIconName"] == "AppIcon"
        assert (Path(installed) / "Assets.car").stat().st_size > 0
        assert any(Path(installed).glob("AppIcon*.png"))
        db, state = launch(device, bundle)
        assert not state["castChanges"] and not any(state["flags"].values())
        assert len(state["threads"]) == 18 and len(state["now"]) == 52
        return db, state

    try:
        db, clean = install()
        assert clean["sawLabs"] is True
        changed = dict(clean)
        changed["me"] = dict(clean["me"], name="Install Check")
        changed["castChanges"] = {"sam": {"star": True, "restriction": "blocked"}}
        changed["drafts"] = {"milo": {"draft": "Keep this draft"}}
        changed["flags"] = dict(clean["flags"], wingman=True)
        # Older sessions without a clock anchor force a fresh write on launch.
        del changed["startedAt"]
        with sqlite3.connect(db) as conn:
            conn.execute(
                "UPDATE sessions SET body=? WHERE id=1", (json.dumps(changed),)
            )
        # Emulate the old database layout. The first upgrade and an ordinary
        # restart must retain edits while keeping the SQL views queryable.
        db.rename(db.with_name("session-v1.sqlite"))
        _, reloaded = launch(device, bundle)
        for key in ("castChanges", "drafts", "me", "flags"):
            assert changed[key] == reloaded[key], key
        with sqlite3.connect(db) as conn:
            assert conn.execute("SELECT count(*) FROM profiles").fetchone() == (200,)
            assert conn.execute("SELECT count(*) FROM photos").fetchone() == (411,)
            assert conn.execute(
                "SELECT kind FROM restrictions WHERE id='sam'"
            ).fetchone() == ("blocked",)
            assert conn.execute("SELECT id FROM favorites WHERE id='sam'").fetchone()
        # A read of the previous row would give a false positive. Require the
        # client to initialize a fresh clock, then verify the new save.
        with sqlite3.connect(db) as conn:
            conn.execute(
                "UPDATE sessions SET body=json_remove(body, '$.startedAt') WHERE id=1"
            )
            conn.execute(
                "UPDATE cast_defaults SET data=json_set(data,'$.name','Old name') WHERE id='alex'"
            )
        _, existing = launch(device, bundle, lock_on_open=True)
        assert existing["sawLabs"] is True
        with sqlite3.connect(db) as conn:
            assert conn.execute(
                "SELECT name FROM profiles WHERE id='alex'"
            ).fetchone() == ("George",)
            assert conn.execute(
                "SELECT kind FROM restrictions WHERE id='sam'"
            ).fetchone() == ("blocked",)

        assert existing["startedAt"] > reloaded["startedAt"]
        assert existing["drafts"] == changed["drafts"]
        print(
            "PASS  Migration and locked relaunch retained edits, favorites, blocks, drafts and flags."
        )
        command("xcrun", "simctl", "uninstall", device, bundle)
        assert not db.exists(), "Old database still present"
        new_db, restored = install()
        assert new_db != db
        for key in (
            "me",
            "settings",
            "threads",
            "now",
            "flags",
            "castChanges",
            "drafts",
        ):
            assert restored.get(key) == clean.get(key), key
        print(
            "PASS  Fresh install restored the bundled data. All installed assets match source."
        )
    finally:
        run(["xcrun", "simctl", "uninstall", device, bundle], check=False)


if __name__ == "__main__":
    command("./build-simulator.sh")
    phone = command("sh", "Tools/simulator-device.sh")
    command("xcrun", "simctl", "bootstatus", phone, "-b")
    with TemporaryDirectory(dir="build") as staging:
        candidate = Path(staging) / "InstallCheck.app"
        # Only this temporary copy receives the isolated bundle identifier.
        release = "build/Simulator/Playground.app"
        if run(["cp", "-cR", release, candidate], stderr=PIPE).returncode:
            command("ditto", release, candidate)
        check(phone, candidate)
