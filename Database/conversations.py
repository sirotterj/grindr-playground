"""Opening scenes for the fictional inbox. A leading > is the local speaker."""

# Earlier lines sit before the short, existing exchanges so previous replies,
# read receipts and typed additions can stay intact on an existing installation.
HISTORY = {
    "matt": [
        ">wait. red cap at the show last week?",
        "<depends. was he cute",
        ">obnoxiously",
        "<then yes that was me",
        ">you stole my spot by the speaker",
        "<you left for like 3 songs!",
        ">was buying you a drink",
        "<oh no",
        "<how do i make this right",
        ">come to the next one. you’re buying",
    ],
    "finn": [
        "<👀",
        ">you keep looking",
        "<you keep giving me a reason",
        ">is that the same line you used on my friend",
        "<no he got a very polite hello",
        ">oh so i’m special",
        "<you’re trouble",
        ">correct",
        ">what’s with the net in every pic?",
        "<beach volleyball. you were looking at the net?",
    ],
    "trailmix": [
        ">i need to meet the guy in pic 2",
        "<brown eyes? great hair?",
        ">unreal hair",
        "<figures. Otis gets all the attention",
        ">you’re a very close second",
        "<i’m literally holding his poop rn. i’ll take it",
        ">😂",
        "<he likes you already",
        ">how can you tell",
        "<he licked the screen",
        ">does his dad do that too",
        "<buy me dinner first",
        "<heading to the pier in a sec",
    ],
    "milo": [
        "<found your jacket",
        ">was hoping you would",
        "<you know you can just ask to see me again",
        ">less fun",
        "<haha fair",
        ">so what’s it gonna cost me to get it back",
        "<one kiss",
        "<and dessert",
        ">highway robbery",
        ">what flavor?",
    ],
    "leo": [
        "<you still sore?",
        ">can barely walk",
        "<i did say stretch first 😏",
        ">you said that AFTER two hours of volleyball",
        "<rematch?",
        ">only if you buy the first round",
        "<done",
    ],
    "sam": [
        "<hey gym crush",
        ">we go to the same gym??",
        "<nah just manifesting",
        ">smooth lol",
        "<what are you looking for",
        ">tonight? honestly just horny",
        "<thank god. was about to pretend i wanted to go for a run",
        ">i’m more of a make out on the couch guy",
        "<my kind of cardio",
        "<free after 6?",
        ">7 if you promise to shower",
        "<rude. yes",
    ],
    "alex": [
        ">what’s the movie",
        "<horror. how brave are you",
        ">extremely",
        ">will still need to hold your hand though",
        "<of course. for my safety",
        ">exactly",
        "<back row?",
        ">you read my mind",
        "<i want to actually see the film this time",
        ">fine. first 20 min",
        "<you drive a hard bargain 😂",
    ],
    "sol": [
        ">where’s that bookstore?",
        "<Bedford. by the bagel place",
        ">that narrows it down to half of brooklyn",
        "<ok smartass. meet me there and i’ll show you",
        ">in those shorts?",
        "<what shorts",
        ">exactly",
        "<lol you are so bad",
        "<i close up at 6. still in the neighborhood?",
    ],
    "p082": [
        "<morning handsome",
        ">captain 🫡",
        "<just made coffee. want one?",
        ">on land or are you kidnapping me",
        "<on land. oat milk?",
        ">you remembered 🥹",
        "<i remember a lot about last night",
        ">yeah my neck remembers too lol",
        "<sorry 😇",
        ">didn’t say i minded",
    ],
    "p026": [
        "<be honest. would you let me win",
        ">what do i get if i lose",
        "<a drink",
        ">and if i win?",
        "<two drinks",
        ">you’re really bad at this",
        "<still got a date out of it",
        ">bold assumption",
        ">…where are we playing",
    ],
    "p077": [
        ">is that shot on film?",
        "<yeah. took 3 weeks to see if i looked hot",
        ">i could’ve told you in 3 seconds",
        "<and yet here we are 2 days later",
        ">💀",
        ">sorry i was being mysterious",
        "<how’s that going",
        ">terribly. drinks soon?",
    ],
    "ren": [
        "<finished the book",
        ">and?",
        "<hated it. loved your notes in the margins",
    ],
    "ben": [">in town long?", "<till sunday. too early to ask for a goodbye kiss?"],
    "kai": ["<are you always up this late?"],
    "dan": [
        ">hey there",
        "<hi :)",
        ">that’s a lot of dog for one apartment",
        "<tell me about it",
        "<they get the bed. i rent a corner",
    ],
}


# Each row pairs a private recap with an optional draft and its scripted comeback.
# Drafts are only offered when the fictional contact spoke last.
RECONNECT = {
    "matt": (
        "Red cap. Stole your spot at the show. Owes you a drink. You saved him a ticket and he’ll be at the door at 8. Try not to lose him at the bar again.",
        "Wear the red cap. I want to see if it looks better on me.",
        "you can try it on. what do i get to borrow? 😏",
    ),
    "finn": (
        "He gave your friend a polite hello. He called you trouble and caught you checking him out. Court 2, by the water.",
        "Be honest. How long did you practice that smile?",
        "that one was all you. come get another 👀",
    ),
    "trailmix": (
        "You fell for Otis first. His very cute dad came in a close second. You’re in for the walk and still waiting to hear which side of the dock.",
        "",
        "",
    ),
    "milo": (
        "He’s got your jacket. You know exactly why you left it. His price to give it back? One kiss and gelato.",
        "Can I pay you the kiss up front?",
        "interest went up. it’s two now",
    ),
    "leo": (
        "Last time he left you sore for two days. Volleyball, apparently. He’s up for a Sunday rematch and owes you a beer.",
        "Stretching together first or are we making the same mistake twice?",
        "i have a few moves you haven’t seen yet",
    ),
    "nico": (
        "New in town and taking coffee recommendations. You offered a personal tour. All that’s missing is a time.",
        "",
        "",
    ),
    "rafa": (
        "Friday’s opening. You said six. Plenty of time to figure out how to say “I’m here to see you” in art critic.",
        "",
        "",
    ),
    "sunday": (
        "He’s back in town and wants another day on the boat. You’ve already got your opening.",
        "Same boat, smaller swimsuit?",
        "how small are we talking here",
    ),
    "sam": (
        "He called you his gym crush. You don’t even go to the same gym. You landed on making out at seven, shower first.",
        "Still good for 7? My couch has been asking about you.",
        "tell your couch i smell amazing",
    ),
    "alex": (
        "He’s got two tickets to a horror movie. You promised to keep your hands to yourself for the first twenty minutes. Ambitious.",
        "Does the twenty minutes start during the trailers?",
        "look at you negotiating already. come sit closer",
    ),
    "sol": (
        "You asked about a bookstore on Bedford. Things took a turn at “what shorts?” He’s off at six and asked if you’re still nearby.",
        "Still here. You bringing the shorts or am I getting the extended edition?",
        "depends how fast you read 😉",
    ),
    "p082": (
        "He remembered your oat milk order. Your neck remembers last night. He’s offering coffee before the boat leaves.",
        "",
        "",
    ),
    "p026": (
        "Win and he buys you two drinks. Lose and he still buys you one. You asked where you’re playing. Good luck concentrating.",
        "",
        "",
    ),
    "p077": (
        "He waited three weeks for his film to develop. You took two days to tell him he looked hot. Drinks are on the table.",
        "",
        "",
    ),
    "ren": (
        "He hated the book. Loved what you wrote in the margins. Sounds like your turn to write something else.",
        "Next note’s going on a napkin. Dumplings this week?",
        "yes. and this time i’m choosing the book",
    ),
    "ben": (
        "He’s here until Sunday and already asked for a goodbye kiss. You haven’t even said a proper hello.",
        "I’d rather start with a hello kiss. Free tonight?",
        "very. how soon can you say hello?",
    ),
    "kai": (
        "He wants to know if you’re always up this late. That’s one way to say good morning.",
        "Depends who’s keeping me up.",
        "i can take the night shift",
    ),
    "dan": (
        "Two rescue dogs have taken over his bed. He’s renting a corner. You may have to win over all three.",
        "So which one of you do I need to impress first?",
        "the little one. bring cheese and you’re in",
    ),
}


def add_histories(seed):
    seed["conversationRev"] = 2
    threads = seed["threads"]
    for ordinal, (uid, lines) in enumerate(HISTORY.items()):
        t = threads.setdefault(
            uid,
            dict(
                items=[],
                unread=0,
                met=False,
                contender=False,
                minutes=255 + 37 * ordinal,
                summary=lines[-1][1:],
            ),
        )
        end = t["items"][0]["time"] if t["items"] else f"{18 - ordinal // 2:02d}:30"
        hour, minute = map(int, end.split(":"))
        total = hour * 60 + minute
        intro = []
        for i, line in reversed(list(enumerate(lines))):
            total -= (1, 3, 1, 0, 2, 5)[(ordinal + i) % 6]
            intro.append(
                {
                    "text": line[1:],
                    "time": f"{total // 60:02d}:{total % 60:02d}",
                    "from": "me" if line[0] == ">" else uid,
                }
            )
        t["introCount"] = len(intro)
        t["items"][:0] = reversed(intro)

    assert set(RECONNECT) == set(threads)
    for uid, (recap, draft, comeback) in RECONNECT.items():
        threads[uid]["summary"] = recap
        if draft:
            assert threads[uid]["items"][-1]["from"] == uid
            threads[uid]["hint"] = draft
            threads[uid]["comeback"] = comeback
