"""Keep photos, album ownership and video posters tied to one fictional profile ID."""

# These galleries predate the per-profile JPEG export and retain their original PNGs.
ORIGINALS = {
    "sam": "sam",
    "alex": "alex",
    "ben": "ben",
    "ren": "ren",
    "tim": "tim",
    "dan": "dan",
    "joel": "joel",
    "sol": "sol",
    "p083": "gus",
    "p109": "niko",
    "p066": "wayne",
    "p102": "mo",
    "p063": "blake",
    "p125": "gabriel",
    "p082": "perry",
    "p159": "ethan",
    "p088": "bear",
    "p008": "surfer",
    "p167": "runner",
}
ALBUM_OWNERS = {
    "sam",
    "alex",
    "dan",
    "leo",
    "nico",
    "matt",
    "kai",
    "ari",
    "luca",
    "mack",
    "j",
    "rafa",
}


def pair(asset):
    """Each source contains two 768 × 1024 frames, addressed left to right."""
    return [f"portraits/{asset}#{side}" for side in range(2)]


def gallery(uid, reels):
    if uid in reels:
        # The middle image is a frame from this person's own clip.
        first, last = (
            ["portraits/finn.png", "portraits/finn-second.png"]
            if uid == "finn"
            else pair(f"{uid}-heat.png")
        )
        return [first, reels[uid]["poster"], last]
    if uid in ORIGINALS:
        return pair(f"{ORIGINALS[uid]}.png")
    photos = pair(f"{uid}.jpg")
    if uid in ("matt", "kai", "beau"):
        photos += pair(f"{uid}2.jpg")[: 1 if uid == "beau" else 2]
    return photos


def add_galleries(seed):
    seed["galleryRev"] = 6
    seed["me"]["photos"] = pair("me.jpg") + ["theo-alt.jpg"]
    seed["albums"] = {"me": seed["me"]["photos"].copy()}
    for p in seed["people"]:
        uid = p["id"]
        p["photos"] = gallery(uid, seed["reels"])
        if uid in ORIGINALS or uid in seed["reels"]:
            p["face"] = True
        if uid in ("sam", "ben", "sol", "eli"):
            p["face"] = False
        # A gallery and a shared album are separate choices.
        extra_album = (
            uid.startswith("p") and uid[1:].isdigit() and int(uid[1:]) % 4 == 0
        )
        if uid in ALBUM_OWNERS or uid in seed["reels"] or extra_album:
            photos = p["photos"].copy()
            if extra_album or uid in ("sam", "alex", "matt", "kai", "dan"):
                photos.reverse()
            seed["albums"][uid] = photos
    seed["sharedAlbums"] = [
        "me",
        "trailmix",
        "finn",
        "leo",
        "milo",
        "nico",
        "sunday",
        "matt",
        "rafa",
    ]
    seed["recentChats"] = ["matt", "milo", "finn"]
    seed["mediaVideos"] = {
        "me": "theo.mp4",
        **{uid: item["video"] for uid, item in seed["reels"].items()},
    }
