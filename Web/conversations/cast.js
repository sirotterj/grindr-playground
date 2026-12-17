'use strict';
// Public fictional details and speech patterns. The guide never reads private notes,
// health fields, ethnicity, or another conversation to decide how a person writes.
const DEMO_GUIDE = {
  delay: 1500,
  people: {
    sam: {
      hi: 'hey man',
      now: 'finishing a set. you?',
      topic: /gym|lift|train|workout|exercise/,
      line: 'legs today. stairs were a mistake lol',
    },
    trailmix: {
      hi: 'hey 👋 you a dog person?',
      now: 'trying to get Otis out of the water lol',
      topic: /otis|dog|pup|retriever|dock|jump|splash|lake/,
      line: 'Otis! he’ll jump in all day but hates the bath 😂',
      follow: 'He’s a golden. Three in June.',
    },
    alex: {
      hi: 'hey handsome',
      now: 'Trying to give away my spare ticket. Free later?',
      topic: /film|movie|ticket|show|playing/,
      line: 'Old horror movie at the late show. You scare easily?',
    },
    ben: {
      hi: 'Hey, how’s your day going?',
      now: 'Out exploring before I head home Sunday.',
      topic: /visiting|travel|town|sunday/,
      line: 'Just here through Sunday. Where would you take a visitor?',
    },
    finn: {
      hi: 'hey 😎',
      now: 'between games. you play?',
      topic: /volley|court|doubles|serve|spot|play|team|beginner|room for|fourth|ball|beach/,
      line: 'court 2 by the water. drinks after? 👀',
      follow: 'come as you are. I’ve got the ball',
    },
    ren: {
      hi: 'hey you',
      now: 'grabbing dumplings after work. hbu?',
      topic: /read|book|dumpling|cook/,
      line: 'halfway through a mystery and I’ve already guessed the ending. what are you reading?',
    },
    tim: {
      now: 'just locked up the bike. you out?',
      topic: /cycl|ride|bike/,
      line: 'Usually ride along the waterfront before work. Easy pace.',
    },
    sunday: {
      hi: 'Hey! You back in town too?',
      now: 'Back on dry land for a bit. You?',
      topic: /sail|boat|rope|winch|water|crew/,
      line: 'That’s a friend’s boat. He gets free crew and I get the view.',
      follow: 'We go out most weekends. Ever sailed?',
    },
    dan: {
      now: 'taking the dogs around the block',
      topic: /dog|rescue|espresso/,
      line: 'Two rescues. They think every café is a dog bakery.',
    },
    joel: {
      hi: 'Hey, good to hear from you.',
      now: 'Just out of a gallery. How’s your day?',
      topic: /art\b|gallery|exhibit|architect|design/,
      line: 'I went for the photos and spent an hour looking at the building. Occupational hazard.',
      follow: 'I’m an architect. Mostly small spaces.',
    },
    milo: {
      hi: 'hey you 🙂',
      now: 'in line for gelato again lol. you?',
      topic: /ice cream|gelato|flavo[u]?r|pistachio|chocolate|scoop|cone/,
      line: 'pistachio. but i’m absolutely stealing some of yours',
      follow: 'ok fine, two spoons 😏',
    },
    sol: {
      hi: 'hey ☀️',
      now: 'just browsing at the bookstore. you?',
      topic: /read|book|bedford|novel/,
      line: 'the little place on Bedford. they leave handwritten notes in the books',
    },
    leo: {
      now: 'on the patio after a game. wanna join?',
      topic: /plus one|volley|patio|bring|roof/,
      line: 'There’s a free chair next to me. Bring a friend if you like.',
    },
    nico: {
      now: 'looking for a decent flat white. any tips?',
      topic: /new here|moved|cafe|coffee shop/,
      line: 'Been here two weeks and I still take the wrong train. Show me your coffee spot?',
    },
    matt: {
      hi: 'hey! still up for the show?',
      now: 'listening to the opener on repeat. you?',
      topic: /gig|ticket|band|show|music|door/,
      line: 'doors at 8. i’ll be the one in a denim jacket',
    },
    kai: {
      now: 'off shift and finally sitting down',
      topic: /barista|latte|espresso/,
      line: 'I make a mean flat white. On my day off it’s drip coffee though.',
    },
    eli: {
      now: 'walking by the river. you?',
      topic: /walk|hike|river/,
      line: 'Usually take the long way along the water. Company welcome.',
    },
    dev: {
      hi: 'hey man 👋',
      now: 'trying to get half the pitch out of my hair',
      topic: /rugby|pitch|towel|mud|match|teammate|team|won|win|game/,
      line: 'we won by two. that’s my teammate getting the mud off me 😂',
      follow: 'I play wing. You play or just here for the shorts?',
    },
    ari: {
      now: 'checking who’s playing tonight',
      topic: /dance|sound|dj\b|club/,
      line: 'house tonight. I’m always right by the speakers',
    },
    luca: {
      topic: /food|eat|taco|restaurant/,
      line: 'My food tour starts with one taco and ends about six stops later.',
    },
    mack: {
      topic: /record|wood|table|playlist|music/,
      line: 'Building a dining table. I need a playlist that’ll get me through sanding it.',
    },
    j: {
      topic: /trivia|pizza|dinner/,
      line: 'I’ve got music and movies covered. Any good at geography?',
    },
    rafa: {
      topic: /art\b|paint|show|opening|gallery/,
      line: 'Friday at 6. I’ll be the nervous one in the green jacket.',
    },
  },
};

// Short original lines give the rest of the cast a starting point tied to a visible tag.
const conversationTopics = {
  Coffee: ['café hunting', 'iced even in winter. you?'],
  Dogs: ['out with the dog', 'my dog gets more attention here than I do 😂'],
  'Live music': ['looking up gigs', 'I’ll go see almost anyone in a small room. who did you see last?'],
  Records: ['digging through old records', 'soul on vinyl is my weakness. what’s on repeat for you?'],
  Art: ['checking out a show', 'I’ve got a spare gallery pass if you want to come along.'],
  Cycling: ['back from a ride', 'I ride by the river before it gets busy.'],
  Swimming: ['just out of the pool', 'laps before work. I like having a lane to myself.'],
  Gym: ['wrapping up at the gym', 'I could use a spotter on bench day. you lift?'],
  Tennis: ['coming off the court', 'I owe my doubles partner an apology for that serve lol'],
  Hiking: ['planning a weekend hike', 'I’m partial to a trail with a good view at the end.'],
  Cooking: ['making dinner', 'Sunday sauce is my thing. you cook?'],
  Dancing: ['picking a place for tonight', 'I’ll stay till the lights come on if the music’s good.'],
  Reading: ['at the bookstore', 'three books going at once. what’s on your nightstand?'],
  Travel: ['looking at flights', 'I’m a carry-on only guy. where would you go next?'],
  House: ['listening to a DJ set', 'deep house mostly. got a track for me?'],
  Trivia: ['getting ready for trivia', 'I’ve got pop culture. please tell me you know sports'],
  Photography: ['out with my camera', 'still shooting film. I like waiting to see how it turns out.'],
  Games: ['sorting out game night', 'I take board games a little too seriously 😂'],
  Films: ['picking a movie', 'I’m a sucker for a midnight screening.'],
  Volleyball: ['between sets', 'I play doubles most weekends. you play?'],
  Food: ['getting a bite', 'I’ve been trying every taco spot in walking distance.'],
  Running: ['cooling off from a run', 'I’m a morning runner. How about you?'],
  Theater: ['checking rush tickets', 'I’ll take a last minute seat for almost anything.'],
  Beach: ['by the water', 'best part of the beach is when everyone starts going home.'],
  Basketball: ['just off the court', 'Usually pickup after work. You play?'],
  Cats: ['hanging with my cats', 'I’ve got two. both convinced they own the place.'],
};
function voiceFor(p) {
  const seed = Array.from(p.id).reduce((hash, c) => (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0, 19);
  const topic = p.tags.find((k) => conversationTopics[k]) || 'Coffee';
  const [doing, line] = conversationTopics[topic];
  return {
    seed,
    topic: new RegExp('\\b' + topic.toLowerCase() + '\\b'),
    line,
    now: doing + '. you?',
    hi: [
      'hey 👋',
      'hey man',
      'hey, how’s it going?',
      'Hey there',
      'hey you',
      'hi :)',
      'hey! you nearby?',
      'hey handsome',
    ][seed % 8],
    ...DEMO_GUIDE.people[p.id],
  };
}
function areaFor(p) {
  const [x, y] = p.xy;
  // Give a neighborhood rather than a street address or a live pin.
  let nearest = 'Williamsburg',
    best = Infinity;
  for (const [name, [east, north]] of Object.entries(session.hoods)) {
    const dist = Math.hypot(x - east, y - north);
    if (dist < best) {
      best = dist;
      nearest = name === 'Current location' ? 'Williamsburg' : name;
    }
  }
  return nearest;
}
