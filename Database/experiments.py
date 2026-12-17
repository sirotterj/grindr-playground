"""Authored opt-ins for a fictional local trial. No real behavior is predicted."""

from random import Random

INTERESTS = [
    "Coffee",
    "Live music",
    "Art",
    "Food",
    "Dancing",
    "Outdoors",
    "Party",
    "Bar",
]
CITIES = ["Los Angeles", "London", "Mexico City", "New York", "Paris", "Miami"]


def add_scenarios(seed):
    seed["scenarioRev"] = 4
    seed["flags"] = {
        name: False
        for name in (
            "wingman",
            "same",
            "later",
            "trip",
            "reverse",
            "heat",
            "pair",
        )
    }
    seed["trials"] = {
        "answers": {},
        "free": {},
        "mutual": {},
        "visits": {},
        "interests": INTERESTS,
        "cities": CITIES,
    }
    for i, person in enumerate(seed["people"]):
        rng = Random(9312 + i)
        age = person["age"]
        person["trial"] = {
            "later": person["id"] in seed["threads"],
            "open": i % 5 != 4,
            "ages": [
                max(18, age - rng.randint(5, 17)),
                min(99, age + rng.randint(5, 16)),
            ],
            "same": rng.sample(
                ["again", "date", "friends", "regular"], rng.choice([0, 1, 1, 2])
            ),
            # For each weekday, local 24-hour clock intervals. Monday is slot zero.
            "week": [
                rng.choice([[12, 14], [17, 19], [18, 21], [19, 22], [20, 23], []])
                for _ in range(7)
            ],
            "traveler": {
                "city": CITIES[i % len(CITIES)],
                "activity": INTERESTS[(i // len(CITIES)) % len(INTERESTS)],
                "days": sorted(rng.sample(range(7), 5)),
                "optIn": i % 11 != 3,
            },
        }
    people = {p["id"]: p for p in seed["people"]}
    # The opening grid and the Top-only demo each have three playable Heat profiles.
    # Use ordinary profile data so filters, chat replies and profile details agree.
    people["sunday"]["position"] = "Top"
    people["dev"]["position"] = "Top"
    for contact, intent in {
        "sam": "again",
        "trailmix": "date",
        "alex": "regular",
        "sol": "date",
        "p082": "again",
        "p026": "date",
        "p077": "date",
        "leo": "friends",
    }.items():
        people[contact]["trial"]["same"] = [intent]
    people["milo"]["trial"]["same"] = ["date", "regular"]
    people["matt"]["trial"]["same"] = ["friends"]
    people["finn"]["trial"]["same"] = ["again"]
    people["joel"]["trial"]["same"] = []
    people["milo"]["trial"]["week"] = [[18, 21] for _ in range(7)]
    people["nico"]["trial"]["week"] = [[12, 14] for _ in range(7)]
    people["matt"]["trial"]["week"] = [[20, 23] for _ in range(7)]
    people["finn"]["trial"]["week"] = [[17, 19] for _ in range(7)]
    people["finn"]["looking"] = ["Friends", "Fun"]
    people["milo"]["looking"] = ["Dates", "Friends"]
    people["sunday"]["looking"] = ["Friends", "Dates"]
    people["milo"]["trial"]["ages"] = [25, 44]
    people["milo"]["into"] = ["Otter", "Rugged"]
    people["milo"]["trial"]["open"] = True
    people["rafa"]["trial"]["traveler"] = {
        "city": "Mexico City",
        "activity": "Art",
        "days": list(range(7)),
        "optIn": True,
    }
    people["nico"]["trial"]["traveler"] = {
        "city": "London",
        "activity": "Coffee",
        "days": list(range(7)),
        "optIn": True,
    }
    people["matt"]["trial"]["traveler"] = {
        "city": "Los Angeles",
        "activity": "Live music",
        "days": list(range(7)),
        "optIn": True,
    }

    # Give the common Top-filter demo several rows of mutual age/tribe fits.
    # They opt in through ordinary profile fields. No results are forced at runtime.
    for tribe, ids in {
        "Otter": ["sol", "dev", "p011", "p088", "p032", "p051", "p052", "p100", "p074"],
        "Geek": ["sunday", "ari", "p082", "p002", "p049", "p040", "p171", "p041"],
    }.items():
        for uid in ids:
            p = people[uid]
            p["trial"]["open"] = True
            p["trial"]["ages"][0] = min(p["trial"]["ages"][0], 29)
            p["into"] = list(dict.fromkeys([tribe, *p["into"]]))[:3]

    # Per-person jitter in meters around public district landmarks. Stable across launches.
    for index, p in enumerate(seed["people"]):
        rng = Random(5047 + index)
        p["trial"]["traveler"]["offset"] = [
            rng.randint(-320, 320),
            rng.randint(-320, 320),
        ]
