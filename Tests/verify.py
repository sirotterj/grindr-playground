"""Check only the public, read-only fixture. Never open a tester's session."""

import json
import re
import sqlite3
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "Web"
MEDIA = WEB / "media"


def verify_file(name):
    assert MEDIA in (MEDIA / name).resolve().parents and (MEDIA / name).is_file(), name
    assert (MEDIA / name).stat().st_size > 0, name


def verify_bundle():
    """Validate artwork and offline resources outside the profile database."""
    for name in (
        "mask.svg",
        "flame.png",
        "edge-studio.png",
        "tap-motion.png",
        "woodwork.png",
        "skyline.webp",
        "pair.webp",
        "sans.woff2",
    ):
        verify_file(name)
    for directory in (WEB, ROOT / "Native"):
        for path in directory.rglob("*"):
            assert not path.is_symlink(), f"External dependency: {path}"
    for path in (WEB / "recovery.html", ROOT / "Native/Playground.icns"):
        assert path.is_file() and path.stat().st_size > 0, path
    icons = ROOT / "Native/Assets.xcassets/AppIcon.appiconset"
    for item in json.loads((icons / "Contents.json").read_text())["images"]:
        path = icons / item["filename"]
        with path.open("rb") as image:
            assert struct.unpack(">II", image.read(24)[16:]) == (1024, 1024), path
    street_map = (WEB / "data/nyc.js").read_text().split("window.NYC=", 1)[1]
    assert len(json.loads(street_map.strip().rstrip(";"))["tiles"]) == 36


def photo(name):
    """The native test also decodes every original and verifies its dimensions."""
    assert re.fullmatch(r"(?:portraits/)?[a-z0-9-]+\.(?:png|jpg)(?:#[01])?", name), name
    file, marker, _ = name.partition("#")
    assert not marker or file.startswith("portraits/"), name
    verify_file(file)
    with (MEDIA / file).open("rb") as source:
        header = source.read(8)
    if file.endswith(".png"):
        assert header == b"\x89PNG\r\n\x1a\n", name
    else:
        assert header.startswith(b"\xff\xd8\xff"), name


def check_compact_views(seed, data):
    """Exercise persisted edits in memory. Never customize the seed on disk."""
    state = dict(data)
    del state["people"]
    state["castChanges"] = {"sam": {"star": True, "restriction": "blocked"}}
    with sqlite3.connect(":memory:") as db:
        seed.backup(db)
        db.execute("UPDATE sessions SET body=? WHERE id=1", (json.dumps(state),))
        assert db.execute("SELECT count(*) FROM profiles").fetchone()[0] == 200
        assert db.execute("SELECT count(*) FROM photos").fetchone()[0] == 411
        assert db.execute("SELECT id FROM favorites WHERE id='sam'").fetchone()
        assert db.execute(
            "SELECT kind FROM restrictions WHERE id='sam'"
        ).fetchone() == ("blocked",)


def main():
    verify_bundle()
    with sqlite3.connect(
        (WEB / "data/demo.sqlite").as_uri() + "?mode=ro", uri=True
    ) as db:
        assert db.execute("PRAGMA integrity_check").fetchone() == ("ok",)
        views = [
            v for (v,) in db.execute("SELECT name FROM sqlite_master WHERE type='view'")
        ]
        counts = {
            v: db.execute('SELECT count(*) FROM "' + v + '"').fetchone()[0]
            for v in views
        }
        assert counts["profiles"] == 200 and counts["photos"] == 411
        assert (
            counts["messages"] == 141
            and counts["conversations"] == 18
            and counts["right_now"] == 52
            and counts["albums"] == 61
        )
        assert (
            counts["restrictions"] == 1 and counts["recaps"] == counts["conversations"]
        )
        body, revision = db.execute(
            "SELECT body,revision FROM sessions WHERE id=1"
        ).fetchone()
        assert revision == 0
        data = json.loads(body)
        check_compact_views(db, data)
        posts = [post["text"].strip() for post in data["now"].values()]
        assert all(posts) and len(set(posts)) == len(posts), "Repeated Right Now copy"
        assert data == json.loads(
            (WEB / "data/seed.js").read_text().split("window.SEED=", 1)[1].strip()[:-1]
        )
    people = [data["me"]] + data["people"]
    ids = {p["id"] for p in people}
    assert len(ids) == len(people) == 200
    assert not any(data["flags"].values()) and data["me"]["id"] == "me"
    assert len(data["hoods"]) == 14 and set(data["recents"]) <= set(data["hoods"])
    assets = set()
    for p in people:
        assert {
            "hiv",
            "tested",
            "health",
            "vaccines",
            "instagram",
            "x",
            "facebook",
            "spotify",
            "gender",
            "pronouns",
            "chatPrefs",
            "edgeInsights",
        } <= set(p), p["id"]
        for key in ["response", "initiation"]:
            assert 0 <= p["edgeInsights"][key] <= 100
        assert 18 <= p["age"] <= 99 and 2 <= len(p["photos"]) <= 5
        assert len(p["tags"]) <= 10 and len(p["tribes"]) <= 3 and len(p["into"]) <= 3
        assert p["bio"] and len(p["bio"]) <= 255
        if p["id"] != "me":
            assert len(p["xy"]) == 2
        for name in p["photos"]:
            photo(name)
            assert name not in assets, (name, p["id"])
            assets.add(name)
    assert len(assets) == counts["photos"]
    thumbs = json.loads(
        (WEB / "data/previews.js")
        .read_text()
        .split("window.PREVIEWS=", 1)[1]
        .strip()[:-1]
    )
    assert set(thumbs) == assets and len(set(thumbs.values())) == len(assets)
    for p in people:
        for i, asset in enumerate(p["photos"]):
            assert thumbs[asset] == f"{p['id']}-{i}.jpg"
            verify_file("thumbs/" + thumbs[asset])
    for k in ("albums", "threads", "now", "reels", "mediaVideos", "recentChats"):
        assert set(data[k]) <= ids, k
    assert set(data["sharedAlbums"]) <= set(data["albums"])
    owners = {p["id"]: p["photos"] for p in people}
    for uid, album in data["albums"].items():
        assert set(album) <= set(owners[uid]), uid
        assert album
        for name in album:
            photo(name)
    for item in data["events"]:
        assert item["id"] in ids
    for uid, t in data["threads"].items():
        assert all(m["from"] in ("me", uid) and m["text"] for m in t["items"])
    assert len(data["reels"]) == 5
    for uid, item in data["reels"].items():
        assert item["poster"] == owners[uid][1] == uid + "-alt.jpg"
        assert item["video"] == data["mediaVideos"][uid] == uid + ".mp4"
    videos = set(data["mediaVideos"].values()) | {
        v["video"] for v in data["reels"].values()
    }
    assert len(videos) == 6
    for name in videos:
        verify_file(name)
        with (MEDIA / name).open("rb") as f:
            assert f.read(12)[4:8] == b"ftyp"
    with (MEDIA / "tap-motion.png").open("rb") as f:
        assert struct.unpack(">II", f.read(24)[16:]) == (12 * 192, 8 * 306)
    html = (WEB / "index.html").read_text()
    assert "connect-src 'none'" in html
    for src in re.findall(r'<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"', html):
        assert (WEB / src).is_file(), src
    for css in WEB.rglob("*.css"):
        for url in re.findall(r"url\(([^)]+)\)", css.read_text()):
            assert (css.parent / url.strip("'\"")).is_file(), url
    for path in WEB.rglob("*"):
        if path.suffix in (".js", ".html", ".css"):
            src = path.read_text()
            assert not re.search(
                r"(?:fetch\(|XMLHttpRequest|new WebSocket|/Users/|/Volumes/)", src
            ), path
    print(
        "SQLite and browser seed agree. Verified %d views, %d profiles, %d gallery entries, %d albums and %d videos."
        % (len(views), len(people), len(assets), counts["albums"], len(videos))
    )


if __name__ == "__main__":
    main()
