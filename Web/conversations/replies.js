'use strict';
// Work only with unsatisfied messages in this one fictional thread. Multiple short
// messages sent before the typing indicator clears are answered together.
function replyContext(id, t) {
  const p = person(id);
  const memory = (t.simulation ??= {});
  const first = t.pendingStart ?? Math.max(0, t.items.length - 1);
  const batch = t.items.slice(first).filter((m) => m.from === 'me');
  const text = batch
    .filter((m) => !m.location && !m.image && !m.gif)
    .map((m) => m.text)
    .join(' ')
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[,;]+/g, ' ')
    .replace(/\s+/g, ' ');
  const previous = t.items
    .filter((m) => m.from !== 'me')
    .slice(-3)
    .map((m) => m.text);
  const voice = voiceFor(p);
  function choose(...options) {
    const fresh = options.filter((s) => !previous.includes(s));
    const pool = fresh.length ? fresh : options;
    return pool[(voice.seed + (t.turn || 0)) % pool.length];
  }
  return {
    id,
    p,
    text,
    voice,
    memory,
    previous,
    choose,
    batch,
    area: areaFor(p),
    pin: batch.findLast((m) => m.location)?.location,
  };
}
function profileAnswer(ctx) {
  const { text, p, memory, area, voice } = ctx;
  const answers = [];
  const follow = /^(?:wbu|hbu|you|u|and you|and u|what about you|what about u)[?.! ]*$/.test(text)
    ? memory.lastQuestion
    : '';
  const fact = (key, words, answer) => {
    if (follow === key || words.test(text)) {
      answers.push(answer);
      memory.lastQuestion = key;
    }
  };
  const interests = {
    Fun: 'some fun if we click',
    Friends: 'friends and a hang',
    Dates: 'a date if we hit it off',
    Chat: 'just chatting for now',
    Networking: 'meeting new people',
    Relationship: 'open to something steady',
  };
  fact(
    'looking',
    /\b(looking(?: for)?|lookin|lookin for|lf|looking 4|what brings (?:you|u)|what (?:are )?(?:u|you) after|what (?:are )?(?:u|you) on here for|here for|int[o]? today)\b/,
    interests[p.looking[0]] || 'just seeing who’s around'
  );
  fact(
    'position',
    /\b(pos|position|top or (?:btm|bottom)|(?:you|u) (?:a )?(?:top|bottom|btm|vers)|t\/b|top\?|bottom\?|vers\?)\b|^(?:top|bottom|btm|vers|side|t\/b)[?!. ]*$/,
    p.position === 'Not Specified' ? 'I leave that open' : p.position.toLowerCase()
  );
  const host = session.now[p.id]?.hosting ?? p.meet.includes('My Place');
  fact(
    'host',
    /\b(host|hosting|hostin|your place|ur place|your spot|come over|accom|accommodate|travel or host|can (?:u|you) travel)\b/,
    host ? 'I can host' : 'can’t host, I can travel'
  );
  if (
    !memory.plan ||
    /\b(wya|based|live|area|hood|neighborhood|nearby|close|how far|where (?:are )?(?:u|you))\b/.test(
      text
    )
  ) {
    fact(
      'area',
      /\b(wya|what area|what part|which area|which neighborhood|what neighborhood|where (?:are )?(?:u|you)|where do (?:u|you) live|where at|nearby|close by|whereabouts|location|how far|how close|distance)\b|^where[?!. ]*$/,
      /\b(how far|distance|how close)\b/.test(text) ? formattedDistance(p) + ' away' : area + '. you?'
    );
  }
  fact('age', /\b(how old|age)\b/, String(p.age));
  fact(
    'stats',
    /\b(stats|height|how tall|weight|how (?:much do you )?weigh)\b/,
    [height(p.height), weight(p.weight), p.body !== 'Not Specified' ? p.body : '']
      .filter(Boolean)
      .join(' · ')
  );
  fact(
    'relationship',
    /\b(single|married|partnered|relationship status|have a bf|have a boyfriend)\b/,
    p.relationship === 'Not Specified' ? 'I keep that off my profile' : p.relationship.toLowerCase()
  );
  if (answers.length) return answers.join(' / ');
  if (
    /\b(what (?:are )?(?:u|you) into|what do (?:u|you) like|hobbies|your interests|into what)\b|^into[?!. ]*$/.test(
      text
    )
  )
    return p.tags.slice(0, 2).join(' and ').toLowerCase() + '. you?';
  if (/\b(what'?s your type|am i your type|who (?:are )?(?:you|u) into)\b/.test(text))
    return p.into.length
      ? 'usually ' + p.into.slice(0, 2).join(' or ').toLowerCase() + ', but it depends on the guy'
      : 'depends on the guy';
  if (/\b(what'?s your name|what do i call you|your name)\b/.test(text))
    return /^[\p{L}]{2,14}$/u.test(p.name) ? p.name + '. you?' : 'I go by my profile here for now';
  if (/\b(tell me about yourself|what do you do for fun)\b/.test(text)) return voice.line;
  return null;
}
function friendIntent(text) {
  return /\b(no hookups?|just friends|friends only|only friends|just (?:want to )?chat|just talking|only looking for friends|platonic|here for friends|friendship only|no dates)\b/i.test(
    text || ''
  );
}
function requestsStop(text) {
  return /\b(stop (?:texting|messaging|contacting)|don'?t (?:text|message|contact|reply)|do not (?:text|message|contact|reply)|leave me alone|no more messages|go away)\b|^(?:please )?stop(?: please)?[.! ]*$/i.test(
    text.trim().replace(/[’‘]/g, "'")
  );
}
function stopContact(id, t) {
  const memory = (t.simulation ??= {});
  memory.stopped = true;
  delete memory.laterOffer;
  delete memory.plan;
  delete t.replyDue;
  delete t.pendingStart;
  if (session.pair?.partner === id || session.pair?.target === id) endPair();
}
function demoReply(id, t) {
  const ctx = replyContext(id, t);
  const { text, choose, batch, p, memory, voice, previous, pin } = ctx;
  if (!batch.length) return null;
  if (memory.stopped && !/^(start|let'?s talk again|resume chat)[.! ]*$/.test(text)) return null;
  if (batch.some((message) => requestsStop(message.text || ''))) {
    stopContact(id, t);
    return null;
  }
  if (memory.stopped) {
    delete memory.stopped;
    return 'hey, welcome back';
  }
  if (
    /\b(no thanks|no thank you|not interested|not a match|not my type|not feeling it|i'?m good thanks|hard pass|please stop)\b|^(pass|nope|no|nah)[.! ]*$/.test(
      text
    )
  ) {
    delete memory.laterOffer;
    delete memory.plan;
    return choose('all good, take care', 'understood. take care', 'no worries 👍');
  }
  if (
    /\b(rather not|don'?t want to|dont wanna|not ready to|too soon to|not down to|not trying to|can'?t|not looking to)\s+(?:meet|hang|come|hook up|do that|make plans)|\b(?:maybe some other time|let'?s not|let'?s just talk|no longer free|need to cancel|not up for (?:it|that)|not gonna work|not going to work|changed my mind)\b/.test(
      text
    )
  ) {
    delete memory.laterOffer;
    delete memory.plan;
    memory.calledOff = true;
    return 'of course. no pressure';
  }
  if (
    /\b(no (?:more )?(?:pics|photos)|don'?t (?:ask for|send) (?:pics|photos)|not (?:ready|comfortable)|slow down|too fast)\b/.test(
      text
    )
  )
    return 'of course. no pressure';
  const last = batch.at(-1);
  if (
    friendIntent(text) ||
    last.trip?.friendly ||
    (last.source === 'same' && last.choice === 'friends')
  ) {
    delete memory.laterOffer;
    delete memory.plan;
    memory.friends = true;
    if (last.source !== 'trip' && !(last.source === 'same' && last.choice === 'friends'))
      return 'cool, happy to just chat';
  }
  if (last.heat && id === 'finn' && !memory.friends && /\b(smile|camera|looking at)\b/.test(text))
    return 'you. the camera’s been here all afternoon 😏';
  const opener = t.items[0];
  if (
    opener?.source === 'arrival' &&
    t.items.length === batch.length + 1 &&
    /^(?:hi+|hey+|yo|hello|haha+|lol|yes|yeah|maybe|sure|definitely|thanks|ty|you too|sounds good|i am|i do|😉|😏|😘)[! .😉😏😘]*$/u.test(
      text
    )
  )
    return memory.friends
      ? 'hey! how’s your day?'
      : arrivals[opener.line]?.[1] || 'hey, how’s your day going?';
  if (last.source === 'hint') {
    const sample = window.SEED.threads[id];
    if (memory.friends) return 'Coffee sounds good. Saturday?';
    if (sample?.hint === last.text) return sample.comeback;
    if (/flirting|second pic|smile in person/.test(text))
      return choose(
        'oh we’re flirting. i was just warming up',
        'in person? i like how fast you work 😏',
        'haha okay you got me smiling'
      );
  }
  if (last.source === 'same')
    return {
      date: 'I was hoping you’d say that. Dinner this week?',
      friends: 'I’d like that. Coffee sometime?',
      regular: 'I’m into that. Same time next week?',
      again: 'yes please 😏',
    }[last.choice];
  if (
    batch.some((m) => m.source === 'later') ||
    (!last.source && !pin && !last.image && !last.gif && (memory.plan?.laterDay || memory.laterOffer))
  ) {
    const reply = laterReply(ctx);
    if (reply) return reply;
  }
  if (last.source === 'trip' && last.trip) {
    const { day, interest, variant = 0 } = last.trip;
    memory.plan = { day: prettyDate(day), activity: interest.toLowerCase() };
    return memory.friends ? friendlyTrip[interest][1] : tripLines[interest][variant * 2 + 1];
  }
  if (last.source === 'spot' && last.spot) {
    if (!text.includes(last.spot.toLowerCase()))
      return arrange(ctx) || 'which spot did you have in mind?';
    const time = timeFrom(text);
    memory.plan = { ...memory.plan, place: last.spot, ...(time ? { time } : {}) };
    if (time) return last.spot + ' ' + time + ' works. see you there!';
    if (memory.friends) return last.spot + ' sounds good. when?';
    return choose(
      last.spot + ' it is. what time?',
      'yes! i’ll be the one pretending i’m not nervous. 7?',
      'you have good taste. meet you out front?'
    );
  }
  if (pin) return arrange(ctx);
  if (batch.some((m) => m.image))
    return choose('looking good 🙂', 'hey, thanks for sharing', 'nice shot!');
  if (batch.some((m) => m.gif)) return choose('😂', 'lol that’s me', 'hahaha');
  if (/\b(pic|pics|photo|photos|album|face pic|trade|more pics|swap|nudes?)\b/.test(text)) {
    if (/\b(can i|want a|want my|want some|want to see|send you|wanna see)\b/.test(text))
      return p.nsfw === 'Yes Please' ? 'a face pic would be nice' : 'let’s stick to regular pics';
    if (text.includes('album'))
      return session.albums[id]
        ? canReadAlbum(id)
          ? 'you should be able to see my album now'
          : 'I keep my album private till we’ve chatted a bit'
        : 'no album here, just the pics on my profile';
    return p.face
      ? 'there’s another pic if you swipe up on my profile'
      : 'I keep face pics private at first';
  }
  if (
    /\b(phone number|whatsapp|snapchat|instagram|your number|give me your (?:ig|snap)|send (?:your |ur )?(?:address|pin|location)|exact address)\b/.test(
      text
    )
  )
    return 'I’d rather keep it here for now';
  if (
    /\b(not (?:today|tonight|free|now|anymore)|cancel|rain ?check|can'?t (?:meet|make it|come)|remind me|still on|what did we (?:say|agree)|where again|what time again|what was the plan)\b/.test(
      text
    )
  )
    return arrange(ctx);
  if (/\b(just kidding|i was joking|jk|lol|lmao|haha+)\b/.test(text) && text.split(' ').length < 3)
    return choose('😂', 'knew it lol', 'haha getting a read on you now');
  if (/^(hola|buenas|qué tal|que tal|cómo estás|como estas)\b/.test(text))
    return choose('hola 👋 ¿qué tal?', '¡hola! todo bien, ¿y tú?');
  if (/^(salut|bonjour|coucou)\b/.test(text)) return 'salut, ça va ?';
  if (id === 'trailmix' && (/\b(?:dog|otis|pup|retriever)\b/.test(text) || memory.petTopic)) {
    if (/(?:his|her|pup'?s|dog'?s|your dog) name|what(?:'s| is) (?:he|she) called/.test(text)) {
      memory.petTopic = true;
      return 'Otis 🐾';
    }
    if (/how old (?:is )?(?:he|she|your dog|otis)|what breed|what kind of dog/.test(text))
      return 'He’s a golden retriever. Three in June.';
    if (/\b(?:dog|otis|pup|retriever)\b/.test(text)) memory.petTopic = true;
  }
  if (/\b(ot[iy]s|dog|pup)\b/.test(text) && id === 'trailmix') {
    if (/\b(name|called|who)\b/.test(text)) return 'Otis 🐾';
    if (/\b(how old|age|breed)\b/.test(text)) return 'He’s a golden retriever. Three in June.';
  }
  if (id === 'trailmix' && /which side|where on the dock/.test(text))
    return 'south side. Otis is already in the water!';
  if (
    id === 'finn' &&
    /\b(what time|when|where|which court|what court|what color|got room|fourth|spot left|can play|team|doubles)\b/.test(
      text
    ) &&
    !memory.calledOff &&
    !/\b(live|based|coffee|drinks|tomorrow|later|date|dinner|lunch|you at|are u|are you)\b/.test(text) &&
    (!memory.plan || memory.plan.activity === 'volleyball')
  ) {
    memory.plan ??= { activity: 'volleyball', place: 'Court 2', time: 'at 4' };
    if (last.heat && /fourth|team|spot left/.test(text))
      return 'court 2 by the water. grabbing a drink after 😏';
    if (/where|court|color/.test(text)) return 'court 2 by the water. look for the red and yellow ball';
    if (/when|time/.test(text)) return memory.plan.time + ' on court 2. we play till 5';
    return 'court 2 by the water. can you see me from there? 👀';
  }
  if (id === 'milo' && /what (?:flavo[u]?r|kind)|which (?:flavo[u]?r|one)/.test(text))
    return 'pistachio, obviously 😏';
  if (id === 'sol' && /what (?:book|are you reading|are u reading)|which book\b/.test(text))
    return 'Just Kids by Patti Smith. Have you read it?';
  if (id === 'joel' && /which gallery|what gallery|what show/.test(text))
    return 'A photography show in Chelsea. The prints are huge.';
  if (/\bi (?:can|could) host\b/.test(text)) return 'good to know. when are you free?';
  if (/\bi (?:can'?t|cannot) host\b/.test(text))
    return (session.now[p.id]?.hosting ?? p.meet.includes('My Place'))
      ? 'I can host if we click'
      : 'same here. meet somewhere public first?';
  if (/\b(free|around|available) (?:later|tonight|today|now|rn)\b/.test(text) && !timeFrom(text)) {
    memory.plan ??= {};
    return /\b(now|rn)\b/.test(text)
      ? session.now[id]
        ? 'yeah, free for a bit. you close?'
        : 'I can do later. what time?'
      : 'yeah, what time are you thinking?';
  }
  if (
    /^i(?:'m| am|m)? (?:a )?(?:top|bottom|btm|vers|side)\b/.test(text) &&
    /\b(you|u|wbu|hbu)\b/.test(text)
  )
    return p.position === 'Not Specified' ? 'I leave that open' : p.position.toLowerCase();
  if (id === 'matt' && /\b(what time|when|where)\b/.test(text) && !memory.plan)
    return 'by the door at 8. still have those tickets?';
  if (
    /\b(everything ok|rough day|bad day|stressed|depressed|having a hard time|feeling down|sad today)\b/.test(
      text
    )
  )
    return 'sorry, that sounds rough. want to talk about it?';
  const info = profileAnswer(ctx);
  if (info) return info;
  if (
    /\b(what'?s up|wass?up|wsp|sup|wyd|what (?:are )?(?:u|you) (?:doing|up to)|how (?:are|r) (?:u|you)|how'?s (?:it going|your day|life)|what you doing)\b/.test(
      text
    )
  ) {
    memory.lastQuestion = 'doing';
    return !previous.includes(voice.now)
      ? voice.now
      : choose('still here haha. what are you up to?', 'same as a minute ago 😄 you?');
  }
  if (
    voice.topic.test(text) &&
    !memory.plan &&
    !/\b(at \d|tomorrow|tonight|meet|grab|free|instead|how about|after \d|^coffee\??$|^drinks?\??$)\b/.test(
      text
    )
  ) {
    if (!previous.includes(voice.line)) return voice.line;
    return (
      voice.follow || choose('what about you?', 'you into it too?', 'we should compare notes sometime')
    );
  }
  {
    const line = arrange(ctx);
    if (line) return line;
  }
  if (
    /\b(cute|cutie|hot|handsome|gorgeous|sexy|beautiful|good looking|nice smile|love your|good pic|great smile|fine af|fit af)\b|🔥|😍/.test(
      text
    )
  )
    return choose(
      'thanks handsome 😏',
      'well hey, you’re cute too',
      'ok you made me smile',
      'right back at you 😉'
    );
  if (/^(?:hi+|hey+|yo+|hello+|hiya|morning|good (?:morning|evening)|👋)(?:\b|[^a-z]|$)/.test(text)) {
    return !previous.includes(voice.hi)
      ? voice.hi
      : choose(voice.now, 'hey again 🙂', 'still here. how’s it going?');
  }
  if (/\b(thanks|thank you|thx|ty)\b/.test(text)) return choose('anytime 🙂', 'of course', 'no prob');
  if (/\b(bye|goodnight|good night|ttyl|gotta go)\b/.test(text))
    return choose('later 👋', 'catch you later', 'night!');
  if (/^(hbu|wbu|you|u|and you|and u|what about you)[?!. ]*$/.test(text)) return voice.now;
  if (/^(good|pretty good|great|fine|chilling|chillin|not much|nm|at home|just relaxing)\b/.test(text))
    return choose('nice. out later or staying in?', voice.line, 'same here. how’s your week been?');
  if (/^(yeah|yes|ok|sure|cool|absolutely|yup|yep|bet|i do|i am|👍)\b/.test(text))
    return voice.follow || choose('nice 🙂', 'gotcha', 'cool, tell me more');
  if (last.heat && !memory.friends) {
    const heatReply = {
      trailmix: 'you’ll have to race Otis to the end of the dock',
      finn: 'how many times did you replay that? 😏',
      milo: 'i’ll buy you a scoop if you promise not to steal mine',
      sunday: 'you any good on a boat? i could use a first mate',
      dev: 'you volunteering to help with the sunscreen?',
    };
    if (heatReply[id]) return heatReply[id];
  }
  if (batch.some((m) => m.replyPhoto)) return choose('that one’s a favorite of mine too', voice.line);
  if (text.endsWith('?'))
    return choose('wait, what do you mean?', 'not sure I followed that one', 'which part do you mean?');
  return choose('how so?', 'oh yeah?', 'tell me more 👀', 'what’s the story there?');
}
