"""A new face has one permanent ID. Location changes only distance and rank."""

from math import hypot
from random import Random

from right_now import POSTS

NAMES = """Adrian Amir Anders Andre Anton Arthur André Ash Austin August Axel Benji Blake Bruno Cam Carter Chris Cian Cole Cory Cruz Dale Dallas Damon Dante Diego Dion Drew Dylan Eli Ellis Enzo Erik Evan Felix Flynn Frank Fred Gabriel Gael Gio Graham Grant Gus Harry Hector Henry Hugo Ian Idris Ivan Jack James Javier Jax Jean Jesse Jin Joe Jonas Jon Jules Julio Justin Ken Kirk Kurt Kyle Lawrence Levi Liam Lou Luis Marcus Mario Martin Mason Mateo Max Micah Miles Mitch Mo Nate Neal Nelson Noah Oliver Omar Oscar Owen Pablo Paul Peter Philip Rafael Ray Ricardo Rio Rob Robin Ron Rui Ryan Sal Sean Seth Shane Silas Simon Sonny Stefan Steven TJ Taylor Tim Tom Tony Travis Ty Tyler Vic Vincent Walter Will Wyatt Xavier Yang Zach Ariya Zane Koji Kareem Matías Remy Mark Malik Faisal Dionte Devonte Hamid Chaz Ali Andy Ravi Perry Lenny Andréi Kyle Kim Juan Alejandro Barry Noel Jasper Theo Dan Valentin Art Roman Clarence Robin Camilo Brett Charlie Todd Dennis Finnian Kevin Monty Hugh Beau Bobby Wayne Leo Jayden Ethan Leon Niko Bryan Tomás Rafael Karim Ernesto Alfred Connor Isaac Jude Mason Rocco Basil Eddie Gilbert Abel Calvin Cedric Hudson Omar Terry Dom Pat Anton Marc Brad Wes Francis Russell Neil Hank Steve Jamie""".split()
AGES = [
    [
        29,
        35,
        34,
        28,
        33,
        39,
        30,
        28,
        32,
        37,
        30,
        47,
        31,
        35,
        29,
        38,
        32,
        26,
        33,
        40,
        29,
        34,
        29,
        48,
        31,
    ],
    [
        31,
        38,
        44,
        29,
        37,
        39,
        30,
        27,
        30,
        41,
        32,
        31,
        30,
        49,
        33,
        37,
        27,
        34,
        27,
        50,
        29,
        39,
        37,
        35,
        52,
    ],
    [
        30,
        31,
        34,
        27,
        39,
        29,
        26,
        32,
        28,
        31,
        38,
        27,
        30,
        27,
        28,
        32,
        29,
        34,
        26,
        31,
        30,
        35,
        33,
        41,
        27,
    ],
    [
        57,
        52,
        48,
        55,
        50,
        58,
        46,
        47,
        51,
        50,
        55,
        53,
        42,
        59,
        43,
        49,
        44,
        56,
        45,
        48,
        51,
        48,
        56,
        52,
        46,
    ],
    [
        29,
        30,
        30,
        27,
        29,
        27,
        31,
        32,
        29,
        28,
        27,
        29,
        28,
        30,
        29,
        26,
        28,
        30,
        29,
        27,
        28,
        30,
        29,
        27,
        30,
    ],
    [
        66,
        56,
        62,
        63,
        59,
        61,
        58,
        68,
        61,
        58,
        54,
        62,
        59,
        65,
        64,
        58,
        60,
        56,
        62,
        58,
        64,
        66,
        62,
        57,
        59,
    ],
    [
        25,
        28,
        34,
        31,
        30,
        35,
        31,
        37,
        26,
        27,
        32,
        29,
        28,
        34,
        30,
        28,
        32,
        30,
        33,
        30,
        27,
        32,
        38,
        26,
        31,
    ],
]
SCENES = [
    ("Coffee", "I’m loyal to the café down the street."),
    ("Dogs", "My dog gets the good side of the couch."),
    ("Live music", "Always looking for a concert buddy."),
    ("Records", "Show me the last record you bought."),
    ("Art", "I have a spare museum pass."),
    ("Cycling", "Usually riding the lakefront."),
    ("Swimming", "Early morning laps."),
    ("Gym", "My last set is always the hardest."),
    ("Tennis", "Still working on my serve."),
    ("Hiking", "Looking for new trails."),
    ("Cooking", "I make a great Sunday sauce."),
    ("Dancing", "I’ll stay until the lights come on."),
    ("Reading", "Halfway through three books."),
    ("Travel", "My next trip is still up in the air."),
    ("House", "I go out for the DJ."),
    ("Trivia", "Here for trivia on Tuesdays."),
    ("Photography", "I shoot film on the weekend."),
    ("Games", "Board games at mine on Fridays."),
    ("Films", "Two tickets to a midnight screening."),
    ("Volleyball", "I play by the water most weekends."),
    ("Food", "I’ll walk miles for a good taco."),
    ("Running", "I run before work, even in winter."),
    ("Theater", "Rush tickets and dinner after."),
    ("Beach", "You can find me by the water."),
    ("Basketball", "I can always find a pickup game."),
    ("Cats", "I have two cats and about thirty houseplants."),
]
ENDINGS = [
    "Say hey.",
    "Not here all day.",
    "Tell me something funny.",
    "Send a face pic with your hello.",
    "New around here.",
    "No rush.",
    "Early riser.",
    "Usually free after six.",
    "Who’s around?",
    "Je parle français aussi.",
    "Hablo español.",
    "",
]
# Meter offsets east and north from the fictional Williamsburg starting point.
HOODS = {
    "Current location": [0, 0],
    "Williamsburg": [135, -323],
    "Greenpoint": [270, 1369],
    "East Williamsburg": [1561, -579],
    "Bushwick": [3088, -1748],
    "Bedford-Stuyvesant": [1384, -3395],
    "DUMBO": [-2641, -1603],
    "Lower East Side": [-2497, 11],
    "East Village": [-2076, 1013],
    "Long Island City": [1046, 2994],
    "Hell's Kitchen": [-3315, 5140],
    "West Village": [-4026, 1950],
    "Chelsea": [-3880, 3070],
    "Greenwich Village": [-3430, 1490],
}


def populate(people, now):
    rng = Random(673521)
    names = list(dict.fromkeys(NAMES))
    rng.shuffle(names)
    for i, p in enumerate(people):
        p["xy"] = [0, p["distance"] * (-1 if i % 2 else 1)]
        p["health"] = rng.choice(
            [["Condoms"], ["Regular Testing"], [], ["PrEP"], ["DoxyPEP"]]
        )
        p["looking"] = list(dict.fromkeys(p["looking"]))
    for i in range(175):
        sheet, tile = divmod(i, 25)
        name = names[i]
        if i % 11 == 0:
            name = name[0] + "."
        elif i % 13 == 1:
            name = rng.choice(
                [
                    "Coffee?",
                    "Late lunch",
                    "Hey 👋",
                    "Free at 5",
                    "👀",
                    "🌊",
                    "Around",
                    "Say hi",
                    "🪩",
                    "Just moved",
                ]
            )
        age = AGES[sheet][tile]
        tag, start = rng.choice(SCENES)
        tags = list(
            dict.fromkeys([tag] + rng.sample([x[0] for x in SCENES], rng.randint(1, 4)))
        )
        if (sheet, tile) in [(6, 1), (6, 12), (4, 8), (6, 16), (0, 12), (1, 1)]:
            body = "Muscular"
        elif (sheet, tile) in [
            (0, 5),
            (0, 13),
            (0, 19),
            (1, 2),
            (1, 9),
            (1, 21),
            (2, 4),
            (2, 23),
            (6, 7),
            (5, 0),
            (5, 7),
            (3, 8),
            (3, 16),
        ]:
            body = "Stocky"
        else:
            body = rng.choice(
                ["Average", "Average", "Toned", "Not Specified", "Slim", "Muscular"]
            )
        tribe = rng.choice(
            [
                "Bear",
                "Clean-Cut",
                "Daddy",
                "Discreet",
                "Geek",
                "Jock",
                "Leather",
                "Otter",
                "Poz",
                "Rugged",
                "Trans",
                "Twink",
                "Sober",
            ]
        )
        if age >= 48 and tribe == "Twink":
            tribe = "Rugged"
        if body == "Stocky":
            tribe = "Bear"
        uid = "p%03d" % (i + 1)
        x, y = rng.choice(list(HOODS.values()))
        x += rng.randint(-2150, 2150)
        y += rng.randint(-2100, 2100)
        if hypot(x, y) < 370:
            x += 680
        pos = rng.choice(
            [
                "Top",
                "Vers Top",
                "Versatile",
                "Vers Bottom",
                "Bottom",
                "Side",
                "Not Specified",
            ]
        )
        h = rng.randint(161, 201)
        p = dict(
            id=uid,
            name=name,
            age=age,
            xy=[x, y],
            distance=round(hypot(x, y)),
            bio=(start + " " + rng.choice(ENDINGS)).strip(),
            tags=tags,
            online=rng.random() < 0.55,
            fresh=rng.random() < 0.26,
            star=rng.random() < 0.08,
            height=h,
            weight=h
            - 105
            + dict(Stocky=23, Muscular=15, Slim=-11, Toned=2).get(body, 4)
            + rng.randint(-5, 5),
            body=body,
            position=pos,
            relationship=rng.choice(
                ["Single"] * 6
                + [
                    "Committed",
                    "Dating",
                    "Engaged",
                    "Exclusive",
                    "Married",
                    "Open Relationship",
                    "Partnered",
                    "Not Specified",
                ]
            ),
            tribes=[tribe],
            into=rng.sample(
                [
                    "Bear",
                    "Clean-Cut",
                    "Daddy",
                    "Discreet",
                    "Geek",
                    "Jock",
                    "Leather",
                    "Otter",
                    "Poz",
                    "Rugged",
                    "Trans",
                    "Twink",
                    "Sober",
                ],
                rng.randint(1, 3),
            ),
            looking=rng.sample(
                ["Chat", "Dates", "Friends", "Networking", "Relationship", "Fun"],
                rng.randint(1, 3),
            ),
            meet=rng.sample(
                ["My Place", "Your Place", "Bar", "Coffee Shop", "Restaurant"],
                rng.randint(1, 3),
            ),
            nsfw=rng.choice(["Do Not Show", "Never", "Not At First", "Yes Please"]),
            face=not (sheet == 6 and tile in (2, 5, 6, 8, 18, 22)),
            health=rng.choice(
                [
                    ["Not Specified"],
                    ["PrEP"],
                    ["DoxyPEP"],
                    ["Regular Testing"],
                    ["Condoms"],
                    ["PrEP", "Regular Testing"],
                    [],
                ]
            ),
            seen=rng.randint(2, 1400),
        )
        people.append(p)
        if i % 4 == 1:
            p["online"] = True
            # Preserve v1's draw order so adding copy never changes the next profile.
            rng.randrange(7)
            now[uid] = dict(
                text=POSTS[uid],
                minutes=rng.randint(1, 56),
                hosting=rng.choice([True, False]),
                x=rng.randint(9, 90),
                y=rng.randint(10, 87),
            )
    for uid in now:
        next(p for p in people if p["id"] == uid)["online"] = True
    for p in people:
        p.setdefault("gender", ["Man"])
        p.setdefault("pronouns", ["He/Him/His"])
    return HOODS
