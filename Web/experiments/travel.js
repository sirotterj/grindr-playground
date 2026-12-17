'use strict';
// Each introduction is a separate, editable conversation. No group threads.
const tripLines = {
  Coffee: [
    'Coffee? I want to see if you look at me the way you look at that camera.',
    'Sit across from me and find out.',
    'Coffee first, judge each other’s orders second?',
    'Deal. My order is between me and my barista.',
  ],
  'Live music': [
    'Got a gig in mind? I sing along badly but with conviction.',
    'Perfect. I’ll stand next to you and look talented.',
    'Pick a loud show. I want an excuse to lean in close.',
    'You could just ask me to come closer.',
  ],
  Art: [
    'Gallery date? Let’s see who can bluff their way through modern art.',
    'You’re on. First one to say “interesting texture” buys drinks after the gallery.',
    'Want to catch a show? I’ll pretend I’m looking at the art.',
    'Ha. I know a gallery with very flattering lighting.',
  ],
  Food: [
    'Dinner? Somewhere dark with very little space between us.',
    'Booth in the back. I’ll save you half my seat.',
    'Can I talk you into a late dinner?',
    'Depends. Do your dinner dates usually end at dinner? 👀',
  ],
  Dancing: [
    'One song. Your hands on my waist. You picking the music or am I?',
    'You pick. I’m busy with the first part.',
    'One dance? If I step on your toes, drinks are on me.',
    'Better wear my good shoes then 😏',
  ],
  Outdoors: [
    'Fancy a walk? I’m much cuter in natural light.',
    'Bold of you to assume I haven’t already zoomed in.',
    'Walk and a coffee? I promise to get us only a little lost.',
    'I’ll bring the coffee. You bring that smile.',
  ],
  Party: [
    'Take me out? I want the kind of night that ends with breakfast.',
    'You had me at breakfast. How late can you dance?',
    'Where are we going out? I packed a shirt that’s mostly buttons I won’t use.',
    'I vote you leave the top three undone.',
  ],
  Bar: [
    'One drink? We can blame the bartender if we end up flirting.',
    'Too late. I’m already flirting.',
    'Meet me for a drink? Loser at pool buys the next round.',
    'I’m terrible at pool. Great at distractions though.',
  ],
};
const friendlyTrip = {
  Coffee: ['Up for coffee and a neighborhood walk?', 'yes! there’s a good bakery next door.'],
  'Live music': [
    'Any small gigs worth catching?',
    'my favorite little venue has a show. want the details?',
  ],
  Art: ['Want to check out a gallery?', 'sure, i know a little gallery with free entry.'],
  Food: ['Show me your favorite lunch spot?', 'yes, trust me on the dumplings.'],
  Dancing: ['Any good dance nights for newcomers?', 'come along! my friends will be there.'],
  Outdoors: ['Up for a walk?', 'yes, i know a great route through the park.'],
  Party: ['Any parties with a good crowd?', 'there’s a DJ my friends love. want to join us?'],
  Bar: ['Want to play a game of pool?', 'sure. first game’s on me!'],
};
const tripInterests = (t) => t?.interests || (t?.interest ? [t.interest] : []);
function openTrip(demo = false) {
  if (!experimentOn('trip')) return;
  const prior = me().itinerary;
  const draft = prior
    ? clone(prior)
    : {
        city: me().trip || (demo ? 'London' : ''),
        start: shiftDate(7),
        end: shiftDate(10),
        note: '',
        interests: ['Art'],
        introductions: true,
      };
  draft.interests = tripInterests(draft);
  delete draft.interest;
  show('trip', { draft });
}
function readTripForm() {
  for (const key of ['city', 'start', 'end', 'note']) {
    const input = findElement('#trip-' + key);
    if (input) modal.draft[key] = input.value.trim();
  }
}
dialogs.trip = () => {
  const t = modal.draft;
  const today = shiftDate(0);
  const startMin =
    me().itinerary?.start < today && me().itinerary?.end >= today ? me().itinerary.start : today;
  const input = (key, title, type, max) =>
    `<label>${title}<input id="trip-${key}" type="${type}" maxlength="${max}" value="${escapeText(t[key])}" ${type === 'date' ? 'min="' + (key === 'start' ? startMin : today) + '"' : ''} placeholder="${key === 'city' ? 'City' : 'e.g. I’d love to catch an art show'}"></label>`;
  const choices = (list, key, active) =>
    list.map((v, i) => previewChip(key + ':' + i, v, active.includes(v))).join('');
  return sheet(
    'Add a Trip',
    `<div class="tripForm">${input('city', 'Destination', 'text', 45)}
      <div class="tripPresets">${choices(session.trials.cities, 'tripCity', [t.city])}</div>
      <div class="tripDates">${input('start', 'Arriving', 'date', 10)}${input('end', 'Leaving', 'date', 10)}</div>
      <b>What are you up for? · Pick any</b>
      <div class="tripPresets">${choices(session.trials.interests, 'tripInterest', t.interests)}</div>
      ${input('note', 'Add to each intro · optional', 'text', 96)}</div>` +
      row(
        'tripOpt',
        'Travel introductions',
        '',
        'gAI checks dates and interests. You pick who to message.',
        switchIndicator(t.introductions)
      ),
    actionButton('tripSave', t.introductions ? 'Find matches with gAI' : 'Save trip') +
      (me().itinerary ? actionButton('tripRemove', 'Remove trip', 'secondary') : ''),
    close(),
    '',
    'tripSheet'
  );
};
function matchingVisits(t) {
  if (
    !t?.introductions ||
    !settings().personalize ||
    !t.city ||
    !t.start ||
    !t.end ||
    t.end < shiftDate(0)
  )
    return [];
  const start = t.start > shiftDate(0) ? t.start : shiftDate(0);
  const interests = tripInterests(t);
  return available()
    .flatMap((p) => {
      const v = p.trial.traveler;
      if (
        !v.optIn ||
        v.city.toLowerCase() !== t.city.toLowerCase() ||
        !interests.includes(v.activity) ||
        session.threads[p.id]?.simulation?.stopped
      )
        return [];
      for (let i = 0; i < 7; i++) {
        const day = shiftDate(i, start);
        if (day > t.end) break;
        if (v.days.includes(weekday(day)))
          return [
            {
              p,
              day,
              city: v.city,
              interest: v.activity,
              code: [v.city, t.start, t.end, v.activity].join('|'),
            },
          ];
      }
      return [];
    })
    .sort(
      (a, b) => a.day.localeCompare(b.day) || b.p.online - a.p.online || a.p.id.localeCompare(b.p.id)
    );
}
function tripIntro(match, t) {
  const { city, interest, day, variant } = match;
  const where = city + ' on ' + prettyDate(day);
  const line = match.friendly ? friendlyTrip[interest][0] : tripLines[interest][variant * 2];
  return `I’m in ${where}. ${line}${t.note ? ' ' + t.note : ''}`;
}
function openMatches() {
  const t = me().itinerary;
  const seen = {};
  const choices = matchingVisits(t).map(({ p, ...match }) => {
    const variant = (seen[match.interest] || 0) % 2;
    seen[match.interest] = (seen[match.interest] || 0) + 1;
    const trip = {
      ...match,
      variant,
      friendly: friendIntent(t.note) || !!session.threads[p.id]?.simulation?.friends,
    };
    return { id: p.id, trip, text: tripIntro(trip, t) };
  });
  show('tripMatches', { choices, selected: [] });
}
function alreadyIntroduced({ id, trip }) {
  return (
    session.trials.visits[id] === trip.code ||
    session.threads[id]?.items.some((m) => m.trip?.code === trip.code)
  );
}
dialogs.tripMatches = () => {
  const t = me().itinerary,
    { selected, choices } = modal;
  const list = choices
    .map((c) => {
      const { id, trip, text } = c,
        p = person(id),
        sent = alreadyIntroduced(c),
        on = selected.includes(id);
      const markup =
        headshot(p, 46) +
        `<span><b>${escapeText(p.name || 'Age ' + p.age)}</b>
      <small>${escapeText(trip.interest)} · ${prettyDate(trip.day)}</small>
      <em>${sent ? 'Open chat' : escapeText(text)}</em></span>` +
        (sent ? arrow() : choose(on));
      return button((sent ? 'chat:' : 'tripPick:') + id, markup, {
        className: 'introMatch' + (on ? ' selected' : ''),
      });
    })
    .join('');
  const label = selected.length > 1 ? 'Send ' + selected.length + ' separate intros' : 'Send with gAI';
  return sheet(
    'Worth the Trip',
    introCopy(
      t.city,
      choices.length
        ? 'gAI found ' +
            choices.length +
            (choices.length === 1 ? ' match.' : ' matches.') +
            ' Pick who gets an intro.'
        : 'No matches for these dates. Try another activity or a suggested city.'
    ) + list,
    choices.length
      ? guidance('Each intro opens a separate chat in Inbox.') +
          (selected.length
            ? actionButton('tripSend', label)
            : '<button class="cta" disabled>Select one or more</button>')
      : actionButton('trip', 'Edit trip'),
    close(),
    button('trip', 'Edit', { className: 'gold' }),
    'matchSheet'
  );
};
function tripSend() {
  if (modal?.kind !== 'tripMatches' || !experimentOn('trip') || !modal.selected.length) return;
  const valid = matchingVisits(me().itinerary);
  const selected = modal.choices.filter((c) => modal.selected.includes(c.id));
  if (
    selected.some(
      (c) =>
        alreadyIntroduced(c) ||
        !valid.some((v) => v.p.id === c.id && v.code === c.trip.code && v.day === c.trip.day)
    )
  ) {
    openMatches();
    return toast('Matches changed. Choose again.');
  }
  for (const { id, text, trip } of selected) {
    session.trials.visits[id] = trip.code;
    queueOutgoingMessage(id, text, { agent: true, source: 'trip', trip });
  }
  showIntroductions(
    'trip',
    selected.map(({ id }) => id)
  );
}
Object.assign(actions, {
  trip: () => openTrip(),
  tripInterest: ([i]) => {
    readTripForm();
    flip(modal.draft.interests, session.trials.interests[i]);
    refreshSheet();
  },
  tripCity: ([i]) => {
    readTripForm();
    modal.draft.city = session.trials.cities[i];
    refreshSheet();
  },
  tripOpt: () => {
    readTripForm();
    modal.draft.introductions = !modal.draft.introductions;
    refreshSheet();
  },
  tripRemove: () => {
    delete me().itinerary;
    me().trip = '';
    session.trials.visits = {};
    commit();
    toast('Trip removed');
  },
  tripSave: () => {
    readTripForm();
    const t = modal.draft;
    if (!t.city) return toast('Choose a destination');
    const today = shiftDate(0);
    const inProgress = t.start === me().itinerary?.start && me().itinerary.end >= today;
    if (!t.start || !t.end || (t.start < today && !inProgress) || t.end < today || t.end < t.start)
      return toast('Check arrival and departure dates');
    if (t.introductions && !t.interests.length) return toast('Pick at least one interest');
    me().itinerary = clone(t);
    me().trip = t.city;
    commit();
    if (!t.introductions) return toast('Trip saved');
    if (!settings().personalize)
      return info('Trip saved', 'Turn on personalization to use gAI introductions.');
    openMatches();
  },
  tripPick: ([id]) => {
    const c = modal.choices.find((c) => c.id === id);
    if (!c || alreadyIntroduced(c)) return;
    flip(modal.selected, id);
    refreshSheet();
  },
  tripSend,
});
function activeTrip(id) {
  if (!experimentOn('trip') || !settings().personalize || !canChat(id)) return;
  const t = session.threads[id],
    trip = t?.items.findLast((m) => m.trip)?.trip;
  if (!trip || !tripAreas[trip.city] || trip.day < shiftDate(0) || t.simulation?.stopped) return;
  if (!matchingVisits(me().itinerary).some((m) => m.p.id === id && trip.code === m.code)) return;
  return trip;
}
function tripPrompt(id) {
  const trip = activeTrip(id);
  if (!trip || route.replyPhoto) return '';
  const state = trip.places;
  if (state === 'dismissed' || state === 'sent') return '';
  const area = tripAreas[trip.city];
  const label = {
    Coffee: 'coffee spots',
    Food: 'places to eat',
    Dancing: 'dance floors',
    Party: 'party spots',
    Bar: 'bars',
    Art: 'art spots',
    Outdoors: 'outdoor spots',
    'Live music': 'live music spots',
  }[trip.interest];
  const decline = button('skipSpots', state ? 'Dismiss' : 'No thanks', { className: 'promptSkip' });
  if (!state)
    return chatPrompt(
      'edgeStar',
      'gAI · Only you',
      `Want a few ${label} near ${area.name}?`,
      button('showSpots', 'Yes, show me') + decline
    );
  const choices = nearbySpots(id, trip)
    .map(({ name, street, meters }, i) =>
      button(
        'useSpot:' + i,
        `<b>${escapeText(name)}</b><small>${escapeText(street)} · ~${Math.max(0.1, meters / 1000).toFixed(1)} km</small>` +
          arrow(),
        { className: 'spotChoice' }
      )
    )
    .join('');
  return chatPrompt(
    'edgeStar',
    'gAI · Only you',
    area.name + ' · Tap a spot to draft a plan.',
    choices + decline
  );
}
Object.assign(actions, {
  showSpots: () => {
    const trip = activeTrip(route.id);
    if (trip) {
      trip.places = 'shown';
      commit();
    }
  },
  skipSpots: () => {
    const trip = activeTrip(route.id);
    if (trip) {
      trip.places = 'dismissed';
      if (route.suggestion?.extra.source === 'spot') {
        delete route.suggestion;
        rememberDraft();
      }
      commit();
    }
  },
  useSpot: ([i]) => {
    const trip = activeTrip(route.id);
    if (trip?.places !== 'shown') return;
    const spot = nearbySpots(route.id, trip)[i];
    if (!spot) return;
    setChatDraft(`How about ${spot.name} on ${prettyDate(trip.day)}?`, {
      source: 'spot',
      tripCode: trip.code,
      spot: spot.name,
    });
  },
});
