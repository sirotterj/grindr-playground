"""Deterministic fictional self-reports and preview metrics, never inferred from pictures."""

from calendar import month_name
from random import Random

PORTRAIT_DETAILS = {
    "matt": (
        34,
        "Stocky",
        "Text me when you’re a block away. Always up for a gig.",
        ["Records", "Live music", "Friends"],
    ),
    "kai": (
        29,
        "Toned",
        "Barista off the clock. Say more than hey.",
        ["Coffee", "Art", "Films"],
    ),
    "mack": (
        42,
        "Stocky",
        "On the grill tonight. You pick a record.",
        ["Records", "Cooking"],
    ),
    "beau": (32, "Average", "Gallery day. Coffee and a walk after?", ["Art", "Design"]),
    "j": (
        30,
        "Muscular",
        "Dinner for two or trivia for six. Either works.",
        ["Trivia", "Pizza", "Dinner"],
    ),
    "p088": (
        43,
        "Stocky",
        "I’ll bring the playlist. You pick the pool.",
        ["Swimming", "Music", "Travel"],
    ),
    "p008": (
        28,
        "Toned",
        "Always chasing the next swell.",
        ["Beach", "Travel", "Coffee"],
    ),
    "p167": (
        35,
        "Muscular",
        "Training for the half. Gallery openings after work.",
        ["Running", "Art", "Gym"],
    ),
    "p066": (
        32,
        "Muscular",
        "Is it warm enough for a swim?",
        ["Swimming", "Outdoors", "House"],
    ),
    "p102": (
        30,
        "Average",
        "Here for a set and a late dinner.",
        ["House", "Dancing", "Dinner"],
    ),
    "p063": (30, "Toned", "Ask me about the islands.", ["Travel", "Beach", "Food"]),
    "p125": (
        30,
        "Slim",
        "Out for rooftop drinks with friends.",
        ["Swimming", "Friends", "Dancing"],
    ),
    "p082": (
        46,
        "Toned",
        "Up for coffee before heading out on the boat.",
        ["Boats", "Coffee", "Running"],
    ),
    "p159": (
        26,
        "Toned",
        "Gym, a good movie, and an early night.",
        ["Gym", "Films", "Dinner"],
    ),
}


# Authored roles for the fictional cast. The activity in each gallery, its tags
# and profile copy should tell the same story when someone searches for a jock.
SPORTS = {
    "sam": ("Gym", "Usually lifting after six. Spot me?"),
    "sol": ("Swimming", "Open-water swims before work. Sun and a book after."),
    "finn": ("Volleyball", "One spot left for doubles. Beginners welcome."),
    "dev": ("Rugby", "Played prop for years. Still here for the post-match hang."),
    "j": ("Basketball", "Pickup at the park, then trivia. You can pick the team name."),
    "leo": ("Volleyball", "Always down to play a set before sunset."),
    "rafa": ("Swimming", "Surf at sunrise, galleries in the afternoon."),
    "p004": ("Volleyball", "Looking for a fourth for beach volleyball on Sunday."),
    "p013": ("Gym", "Gym before work. Quiet nights with the cat after."),
    "p018": ("Basketball", "Pickup basketball, then a book on the train home."),
    "p019": ("Running", "Training for my next half. Easy miles by the river?"),
    "p026": ("Cycling", "Weekend rides, cold swims, and warm company."),
    "p032": ("Volleyball", "Beach doubles most Saturdays. Always need a sub."),
    "p042": ("Swimming", "Swim team alum. Still in the pool most mornings."),
    "p066": ("Swimming", "I swim laps before work. Come race me."),
    "p072": ("Basketball", "Best jump shot on my block. Open to challengers."),
    "p075": ("Tennis", "Tennis before brunch. I know a spot with great coffee."),
    "p099": ("Running", "Long runs on Sunday. Big breakfast after."),
    "p113": ("Running", "Track club on Wednesdays. Come for the cooldown."),
    "p125": ("Swimming", "Swim coach. Save me a lane and a dance."),
    "p142": ("Volleyball", "Volleyball league on Thursdays. Coffee most mornings."),
    "p159": ("Gym", "Gym, a good movie, and an early night."),
    "p163": ("Gym", "Weights during the week, trails on the weekend."),
    "p164": ("Volleyball", "Snow or sand. Ski lift in winter, volleyball in summer."),
    "p171": ("Tennis", "Singles or doubles? Free for a set after five."),
}
# Preserve optional names and keep the same names in chat, search and the grid.
FIRST_NAMES = {
    "alex": "George",
    "ren": "AJ",
    "p083": "John",
    "p063": "Tristan",
    "p082": "Zac",
    "p097": "Jack",
}
OTHER_ROLES = {
    "p005": "Clean-Cut",
    "p043": "Geek",
    "p087": "Clean-Cut",
    "p138": "Geek",
    "p149": "Rugged",
    "p175": "Geek",
}
# Small continuity fixes for previously independent random generators. These
# are fictional character measurements, not estimates of anyone in a photo.
BUILDS = {
    "ben": ("Muscular", 91),
    "dan": ("Average", 86),
    "dev": ("Muscular", 95),
    "finn": ("Toned", 85),
    "joel": ("Average", 78),
    "j": ("Muscular", 94),
    "leo": ("Muscular", 91),
    "luca": ("Toned", 86),
    "nico": ("Toned", 73),
    "ren": ("Toned", 74),
    "sam": ("Muscular", 87),
    "sol": ("Muscular", 87),
    "sunday": ("Toned", 81),
    "trailmix": ("Muscular", 87),
    "p004": ("Toned", 75),
    "p005": ("Average", 81),
    "p016": ("Muscular", 87),
    "p019": ("Toned", 78),
    "p022": ("Toned", 82),
    "p023": ("Average", 76),
    "p026": ("Toned", 79),
    "p032": ("Toned", 81),
    "p033": ("Slim", 72),
    "p041": ("Toned", 78),
    "p042": ("Toned", 74),
    "p045": ("Toned", 75),
    "p048": ("Average", 84),
    "p051": ("Toned", 77),
    "p056": ("Slim", 71),
    "p069": ("Slim", 70),
    "p072": ("Toned", 80),
    "p076": ("Stocky", 95),
    "p077": ("Muscular", 87),
    "p079": ("Average", 82),
    "p090": ("Stocky", 98),
    "p097": ("Stocky", 94),
    "p102": ("Toned", 76),
    "p111": ("Toned", 76),
    "p113": ("Toned", 80),
    "p125": ("Muscular", 83),
    "p138": ("Average", 88),
    "p142": ("Toned", 81),
    "p144": ("Average", 78),
    "p149": ("Average", 85),
    "p159": ("Muscular", 79),
    "p164": ("Toned", 81),
    "p175": ("Average", 82),
}


def style_cast(people):
    for p in people:
        key = p["id"]
        if p["name"] and key in FIRST_NAMES:
            p["name"] = FIRST_NAMES[key]
        if key in BUILDS:
            p["body"], p["weight"] = BUILDS[key]
        if key in OTHER_ROLES:
            p["tribes"] = [OTHER_ROLES[key]]
        if key in SPORTS:
            tag, p["bio"] = SPORTS[key]
            p["tags"] = list(dict.fromkeys([tag, *p["tags"]]))[:10]
            p["tribes"] = list(dict.fromkeys(["Jock", *p["tribes"]]))[:3]


def add_details(seed):
    seed["detailRev"] = 5
    rng = Random(453300)
    for i, p in enumerate([seed["me"]] + seed["people"]):
        editorial = PORTRAIT_DETAILS.get(p["id"])
        if editorial:
            p["age"], p["body"], p["bio"], p["tags"] = editorial
        # These are scenario inputs. Neither rates nor health are modeled from appearance.
        response, initiation = rng.sample(range(10, 100, 10), 2)
        age = p["age"]
        low = max(21, age - rng.randint(4, 13))
        p["edgeInsights"] = dict(
            response=response,
            initiation=initiation,
            position=rng.choice(
                ["Top", "Vers Top", "Versatile", "Vers Bottom", "Bottom", "Side"]
            ),
            age=f"{low}–{age + rng.randint(4, 14)}",
            tribe=rng.choice(p["into"]),
        )
        if not i:
            continue
        # Display names are optional. An online dot can appear on its own.
        uid = p["id"]
        if uid in ("tim", "dan") or (
            uid.startswith("p") and uid[1:].isdigit() and int(uid[1:]) % 7 == 0
        ):
            p["name"] = ""
        p["pronouns"] = rng.choice(
            [["He/Him/His"]] * 8 + [["He/Him/His", "They/Them/Theirs"], ["Ask Me"]]
        )
        p["ethnicity"] = rng.choice(
            ["Do Not Show"] * 5
            + [
                "Mixed",
                "Asian",
                "Black",
                "Latino",
                "White",
                "South Asian",
                "Middle Eastern",
                "Other",
            ]
        )
        if editorial or i <= 24 or p["id"] == "p109":
            p["ethnicity"] = "Do Not Show"
        p["chatPrefs"] = rng.choice(
            [[], [], [], ["Face pics first please"], ["Album first please"]]
        )
        p["vaccines"] = rng.sample(
            ["Mpox", "Meningitis", "Hepatitis A", "Hepatitis B", "COVID-19"],
            rng.choice([0, 0, 0, 1, 2]),
        )
        p["health"] = [s for s in p["health"] if s != "Not Specified"]
        p["hiv"] = rng.choice(
            ["Do Not Show"] * 4 + ["Negative"] * 4 + ["Positive, Undetectable"]
        )
        if "PrEP" in p["health"]:
            p["hiv"] = "Negative, on PrEP"
        if "Poz" in p["tribes"]:
            p["health"] = [s for s in p["health"] if s != "PrEP"]
            p["hiv"] = rng.choice(["Positive", "Positive, Undetectable", "Do Not Show"])
        month = rng.randint(1, 11)
        p["tested"] = (
            f"{month_name[month]} 2026"
            if p["hiv"] != "Do Not Show" or rng.random() < 0.32
            else ""
        )
        p.update(
            showTribes=True,
            showPosition=True,
            showAge=True,
            instagram="",
            x="",
            facebook="",
            spotify="",
        )
        # No real accounts are contacted or linked.
        if i <= 24 or rng.random() < 0.65:
            p["instagram"] = f"playground_{p['id']}_{i:03d}"
        if i % 7 == 0:
            p["spotify"] = f"Mix {i:03d}"
        if i % 11 == 0:
            p["x"] = f"demo_{i:03d}"
        if i % 29 == 0:
            p["facebook"] = f"Demo {i:03d}"
    for t, minutes in zip(seed["threads"].values(), [5, 16, 32, 45, 93, 155, 195, 240]):
        t["minutes"] = minutes

    style_cast(seed["people"])
