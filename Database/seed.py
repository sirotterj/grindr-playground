"""Build a deterministic, offline demo from fictional adult characters."""

import json
import sqlite3
from pathlib import Path

from cast import populate
from conversations import add_histories
from details import add_details
from experiments import add_scenarios
from galleries import add_galleries

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "Web"
CAST = [
    (
        "sam",
        "After 6",
        31,
        "Lifting after work. Catch me on the way out.",
        "Gym,House,Running",
    ),
    (
        "trailmix",
        "Trail mix",
        35,
        "That’s Otis in the water. Usually out by the dog beach.",
        "Dogs,Hiking,Coffee",
    ),
    ("alex", "Alex", 30, "Two tickets to the late show. You in?", "Films,Pizza,Trivia"),
    (
        "ben",
        "🗽",
        34,
        "Early gym, late dinner. In town until Sunday.",
        "Gym,Travel,Dinner",
    ),
    (
        "finn",
        "😎",
        29,
        "Usually by the water. Better at flirting than serving.",
        "Volleyball,Swimming,Beach",
    ),
    (
        "ren",
        "Ren",
        28,
        "Will trade book recommendations for dumplings.",
        "Reading,Art,Cooking",
    ),
    (
        "tim",
        "Waterfront",
        38,
        "Out on my bike. Let’s find an easy ride.",
        "Cycling,Outdoors,Coffee",
    ),
    (
        "sunday",
        "Sunday",
        33,
        "New to town. On the water most weekends.",
        "Boats,House,Friends",
    ),
    (
        "dan",
        "D",
        45,
        "Two rescue dogs. One good espresso machine.",
        "Dogs,Coffee,Design",
    ),
    ("joel", "Joël", 51, "Architect. Here for the afternoon.", "Art,Travel,Design"),
    ("milo", "Milo", 31, "Pistachio gelato and a walk?", "Food,Swimming,Records"),
    (
        "sol",
        "Sun ☀️",
        36,
        "Ask me about the bookstore on Bedford.",
        "Reading,Beach,Films",
    ),
    (
        "leo",
        "Leo",
        30,
        "Volleyball, then patio beers. Can bring a plus one.",
        "Volleyball,Friends,House",
    ),
    (
        "nico",
        "Nico",
        28,
        "Just moved here. Which coffee shop is actually good?",
        "Coffee,Reading,Travel",
    ),
    (
        "matt",
        "Matt",
        34,
        "Text me when you’re a block away. Always up for a gig.",
        "Records,Live music,Friends",
    ),
    ("kai", "Kai", 29, "Barista off the clock. Say more than hey.", "Coffee,Art,Films"),
    (
        "eli",
        "By the river",
        39,
        "Long walks and even longer conversations.",
        "Outdoors,Hiking,Swimming",
    ),
    (
        "dev",
        "Dev",
        32,
        "Game on Saturday. Watching the playoffs after.",
        "Rugby,Gym,Friends",
    ),
    (
        "ari",
        "Ari",
        27,
        "Looking for a dance floor with a good sound system.",
        "Dancing,House,Travel",
    ),
    (
        "luca",
        "Luca",
        37,
        "Neighbourhood food tours, usually on foot.",
        "Food,Travel,Outdoors",
    ),
    (
        "mack",
        "Mack",
        42,
        "Making a new table. Send a good playlist.",
        "Design,Records,Cooking",
    ),
    (
        "j",
        "Jay",
        30,
        "Dinner for two or trivia for six. Either works.",
        "Trivia,Pizza,Dinner",
    ),
    (
        "rafa",
        "Rafa",
        35,
        "Painting all week. Want to see a show this weekend?",
        "Art,Cooking,Live music",
    ),
    ("beau", "Beau", 32, "Gallery day.", "Art,Design"),
]

people = []
for i, (uid, name, age, bio, tags) in enumerate(CAST):
    people.append(
        dict(
            id=uid,
            name=name,
            age=age,
            bio=bio,
            tags=tags.split(","),
            distance=[43, 76, 98, 108, 121, 180, 186, 221, 244, 276, 288, 302][i]
            if i < 12
            else 324 + (i - 12) * 179,
            online=i % 4 in (0, 1) or uid in ("matt", "milo", "leo"),
            fresh=i % 3 == 1,
            star=uid in ("alex", "matt", "nico", "milo"),
            height=166 + i * 7 % 31,
            weight=65 + i * 11 % 47,
            position=[
                "Vers Top",
                "Bottom",
                "Versatile",
                "Side",
                "Top",
                "Vers Bottom",
                "Not Specified",
            ][i % 7],
            body=["Muscular", "Average", "Slim", "Stocky", "Toned", "Large"][i % 6],
            relationship=[
                "Single",
                "Open Relationship",
                "Partnered",
                "Single",
                "Dating",
                "Single",
                "Married",
                "Not Specified",
                "Committed",
                "Engaged",
                "Exclusive",
            ][i % 11],
            tribes=[
                [
                    "Jock",
                    "Rugged",
                    "Clean-Cut",
                    "Leather",
                    "Twink",
                    "Geek",
                    "Discreet",
                    "Otter",
                    "Bear",
                    "Daddy",
                    "Sober",
                ][i % 11]
            ],
            into=[["Bear", "Jock", "Otter", "Geek", "Daddy", "Twink"][i % 6], "Rugged"],
            looking=[
                ["Fun", "Friends", "Dates", "Chat", "Networking", "Relationship"][
                    i % 6
                ],
                "Chat" if i % 6 != 3 else "Friends",
            ],
            meet=[
                ["My Place", "Your Place", "Coffee Shop", "Bar", "Restaurant"][i % 5]
            ],
            nsfw=["Not At First", "Yes Please", "Never"][i % 3],
            face=i not in (0, 3, 6, 11, 16),
            health=[],
            seen=i * 6 + 2,
            **({"restriction": "blocked"} if uid == "beau" else {}),
        )
    )

me = dict(
    id="me",
    name="Theo",
    age=32,
    bio="I collect old soul records and know a good taco spot. Looking for a gig buddy.",
    tags=["Records", "Live music", "Coffee", "Dogs"],
    height=180,
    weight=82,
    body="Average",
    position="Versatile",
    relationship="Single",
    ethnicity="Do Not Show",
    tribes=["Otter", "Geek"],
    into=["Bear", "Jock"],
    looking=["Friends", "Dates", "Chat"],
    meet=["Coffee Shop", "Bar"],
    nsfw="Not At First",
    chatPrefs=["Face pics first please"],
    gender=["Man"],
    pronouns=["He/Him/His"],
    health=[],
    vaccines=[],
    hiv="Do Not Show",
    tested="",
    reminders="Off",
    instagram="",
    x="",
    facebook="",
    spotify="",
    trip="",
    showAge=True,
    showTribes=True,
    showPosition=True,
    online=True,
)

threads = {}


def thread(uid, lines, summary, reply, time, unread=0, met=False, contender=False):
    items = [
        dict(text=line[1:], time=time, **{"from": "me" if line[0] == ">" else uid})
        for line in lines
    ]
    threads[uid] = dict(
        items=items,
        summary=summary,
        reply=reply,
        unread=unread,
        met=met,
        contender=contender,
    )


thread(
    "matt",
    [
        "<Still got those tickets?",
        ">Yep! Two spots left.",
        "<I can meet you at the door at 8.",
    ],
    "You saved him a ticket. He suggested meeting at the door at 8.",
    "Sounds good. I’ll text you when I get there.",
    "19:42",
    1,
    True,
    True,
)
thread(
    "finn",
    [
        "<Caught you looking 👀",
        ">Where should I be looking?",
        "<Court 2, down by the water!",
    ],
    "You both got caught looking. He’s at court 2 by the water.",
    "You’ll know it’s me. I’ll be the one staring back.",
    "18:36",
    1,
    False,
    True,
)
thread(
    "trailmix",
    [
        "<Want to join our walk?",
        ">I’m in!",
        ">Finishing my coffee first",
        ">Which side of the dock?",
    ],
    "He invited you for a walk and you asked which side of the dock to meet on.",
    "South side. Otis is already in the water!",
    "17:10",
)
thread(
    "milo",
    [
        "<Pistachio or chocolate?",
        ">Both, obviously.",
        "<Ha. There’s a new place on the corner.",
    ],
    "He mentioned a new gelato shop after you picked both flavors.",
    "Meet me outside in ten?",
    "16:48",
    0,
    True,
)
thread(
    "leo",
    [">Sundays still work?", "<Always. Bring a friend if you want."],
    "Sundays still work for him. You can bring a friend.",
    "Let’s do it. Want me to ask the others?",
    "15:30",
)
thread(
    "nico",
    ["<New here. Any good coffee shops?", ">I’ll show you my favorite sometime."],
    "He’s new in town and you offered to show him your coffee spot.",
    "Saturday morning works for me!",
    "13:25",
)
thread(
    "rafa",
    ["<Going to the opening on Friday?", ">Yep, around 6."],
    "You’re both interested in Friday’s opening. You mentioned 6.",
    "I’m wearing a green jacket. See you there.",
    "12:19",
)
thread(
    "sunday",
    [">Back in town?", "<Yep. Would love to go sailing again."],
    "He’s back and would like another sailing day.",
    "I’m free this weekend.",
    "11:03",
    0,
    True,
)

events = [
    dict(kind="view", id=p["id"], minutes=i * 16 + 1, count=1 + i % 3)
    for i, p in enumerate(people[1:17])
]
events += [
    dict(kind="received", id=uid, minutes=2 + i * 19)
    for i, uid in enumerate(
        ["alex", "j", "finn", "nico", "dev", "rafa", "sam", "matt", "sunday"]
    )
]
now = {
    uid: dict(text=text, minutes=3 + 7 * i, hosting=i % 2 == 0, x=x, y=y)
    for i, (uid, text, x, y) in enumerate(
        [
            ("finn", "Cold drink after the beach? I’m buying.", 29, 25),
            ("trailmix", "Walk the dogs?", 69, 34),
            ("milo", "On the waterfront. Here until 5.", 35, 66),
            ("leo", "Patio drinks with friends", 76, 59),
            ("alex", "Movie tonight?", 12, 47),
            ("sunday", "Out on the water ☀️", 56, 12),
            ("j", "Late lunch?", 56, 81),
            ("dev", "Game’s over. What’s up?", 16, 84),
        ]
    )
}
reels = {
    k: dict(video=k + ".mp4", poster=k + "-alt.jpg", text=text, ago=ago)
    for k, text, ago in [
        ("trailmix", "He beat me to the water. Again.", "3m"),
        ("finn", "Caught me looking at the camera again.", "1m"),
        ("milo", "Almost lost my pistachio to this guy.", "2m"),
        ("sunday", "Working for that view. Anyone sail?", "5m"),
        ("dev", "Apparently I missed a spot.", "6m"),
    ]
}
settings = dict(
    sound="Grindr",
    effects=True,
    vibrations=True,
    mark=True,
    updates=True,
    carousel=True,
    explore=True,
    distance=True,
    viewed=True,
    forYou=True,
    personalize=True,
    contribute=False,
    incognito=False,
    units="Imperial (U.S.)",
    awake=False,
    visit="Auto",
    home="Williamsburg",
    location="Current location",
    autoReply=True,
    laterResponse="Use availability",
    demoMatch=True,
    liveActivity=True,
    icon="Grindr",
    pin=False,
    edge=False,
    blur=True,
    free=2,
    filterOn=True,
    push=False,
    favNotify=True,
    picNotify=False,
    tapNotify=True,
    returnNotify=False,
    viewsNotify=False,
    suggestNotify=True,
    reminderNotify=True,
)
seed = dict(
    version=1,
    people=people,
    me=me,
    settings=settings,
    threads=threads,
    events=events,
    now=now,
    pair={},
    reels=reels,
    notes={},
    filters={"photos": True},
    filterRev=1,
    badges=["discover", "reconnect", "activity", "taps"],
    insights={
        "Position": "Versatile",
        "Age range": "28–38",
        "Tribe": "Otter",
        "New chat response": "72%",
        "New chat initiation": "43%",
        "Most active": "6–9 PM",
        "Looking for": "Friends, dates",
    },
    saved=["Hey, how’s it going?", "Free later?", "Coffee on Bedford?"],
)
seed["hoods"] = populate(people, now)
# Place three Heat clips before For You. The other two reward scrolling.
indexed = {p["id"]: p for p in people}
for field in ("distance", "xy"):
    indexed["sunday"][field], indexed["kai"][field] = (
        indexed["kai"][field],
        indexed["sunday"][field],
    )
    indexed["milo"][field], indexed["tim"][field] = (
        indexed["tim"][field],
        indexed["milo"][field],
    )
seed["recents"] = ["Williamsburg", "Greenpoint", "East Village"]
seed["areaRev"] = 4
seed["checkoutRev"] = 1
add_galleries(seed)
add_details(seed)
add_histories(seed)
add_scenarios(seed)
body = json.dumps(seed, separators=(",", ":"), ensure_ascii=False)
with sqlite3.connect(":memory:") as db:
    db.executescript((ROOT / "Database/schema.sql").read_text())
    db.execute(
        "INSERT INTO sessions(id,body,updated_at) VALUES(1,?,'2026-01-01 00:00:00')",
        (body,),
    )
    db.execute(
        "INSERT INTO cast_defaults SELECT json_extract(value,'$.id'), value "
        "FROM sessions, json_each(body, '$.people')"
    )
    db.commit()
    with sqlite3.connect(WEB / "data/demo.sqlite") as out:
        db.backup(out)
        assert out.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
        assert out.execute("SELECT min(age) FROM profiles").fetchone()[0] >= 18
        assert all(
            (WEB / "media" / asset.split("#")[0]).is_file()
            for (asset,) in out.execute("SELECT asset FROM photos")
        )
        print(
            "Seed verified:",
            {
                v: out.execute("SELECT count(*) FROM " + v).fetchone()[0]
                for v in ("profiles", "messages", "heat", "albums", "right_now")
            },
        )
    (WEB / "data/seed.js").write_text(
        "// Generated by Database/seed.py\nwindow.SEED=" + body + ";\n"
    )
