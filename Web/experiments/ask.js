'use strict';
// Local intent parser for the demo. A search never changes the active grid or sends a message.
const wingmanLimit = 3;
const wingmanExamples = [
  'Find me guys my type near Hell’s Kitchen and message hi to a few',
  'Show me guys hosting near me right now',
  'Find bears in Chelsea and say hey handsome to two',
];
function wingmanButton() {
  return experimentOn('wingman')
    ? iconButton('wingman', 'edgeStar', 'Ask Wingman', { size: 24, className: 'askWingman' })
    : '';
}
function openWingman() {
  if (!experimentOn('wingman')) return;
  if (!settings().personalize)
    return info('Personalization is off', 'Turn on personalization to use Wingman.');
  show('ask', { request: modal?.kind === 'wingResults' ? modal.request : '' });
  findElement('.askSheet .sheetbody')?.scrollTo(0, 0);
}
function wingmanKey(text) {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
// Parse the instruction separately from the greeting. A word in the message
// must never change the neighborhood, filters or number of recipients.
function deliveryIntent(request) {
  const negative =
    /\b(?:don['’]?t|do not|no|never|without|stop|avoid|not)\s+(?:any\s+)?(?:send|text|messag|say|contact|reach out|dm|greet)|\b(?:show|search|browse|look) only\b/i;
  if (negative.test(request)) return { search: request.replace(negative, ' '), count: 0 };
  const command = request.match(/\b(?:message|say|send(?: them)?|text|dm)\s+(.+)$/i);
  if (!command) return { search: request, count: 0 };
  let message = command[1].trim();
  const number = message.match(
    /\s+to\s+(a few|a couple|one|two|three|\d+|all|everyone)(?: of them)?[.?!]*$/i
  );
  if (number) message = message.slice(0, number.index);
  const amount = number?.[1].toLowerCase() || 'a few';
  const count = { one: 1, two: 2, 'a couple': 2, three: 3, 'a few': 3 }[amount] ?? Number(amount);
  if (!(count >= 1 && count <= wingmanLimit))
    return { error: 'Pick one, two or three guys for separate messages.' };
  message = message.replace(/^["“]|["”]$/g, '').trim();
  if (!message || message.length > 200) return { error: 'Use a greeting of 1 to 200 characters.' };
  return { search: request.slice(0, command.index), message, count };
}
// Resolve locations before position and age words ("Lower East Side", "in their 30s").
function wingmanArea(text) {
  let q = wingmanKey(text)
    .replace(/\bhk\b/g, 'hells kitchen')
    .replace(/\bles\b/g, 'lower east side')
    .replace(/\blic\b/g, 'long island city')
    .replace(/\bbed stuy\b/g, 'bedford stuyvesant');
  let area;
  for (const name of Object.keys(session.hoods).sort((a, b) => b.length - a.length)) {
    const key = ' ' + wingmanKey(name) + ' ';
    if (!(' ' + q + ' ').includes(key)) continue;
    if (area) return { error: 'Choose one neighborhood for this search.' };
    area = name;
    q = (' ' + q + ' ')
      .replace(key, ' here ')
      .trim()
      .replace(/\bthe here\b/g, 'here');
  }
  if (/\b(?:near|around|in|by)\s+(?!(?:me|here|my area|my neighborhood|their \d0s|\d0s)\b)/.test(q))
    return { error: 'Try a demo neighborhood like Hell’s Kitchen, Chelsea or Greenpoint.' };
  return { name: area || settings().location, area, q };
}
function wingmanFilters(search) {
  const radius = search.match(
    /\b(?:within\s+)?(\d+(?:\.\d+)?|a|one|half a|1\/2)\s*(miles?|mi|kilomet(?:er|re)s?|km|met(?:er|re)s?|m|feet|ft)\b/i
  );
  let maxDistance = 3200;
  if (radius) {
    const amount =
      { one: 1, a: 1, 'half a': 0.5, '1/2': 0.5 }[radius[1].toLowerCase()] ?? Number(radius[1]);
    const unit = radius[2].toLowerCase();
    maxDistance =
      amount *
      (unit.startsWith('mi') ? 1609 : unit.startsWith('k') ? 1000 : unit.startsWith('f') ? 0.3048 : 1);
    if (!Number.isFinite(maxDistance) || maxDistance <= 0)
      return { error: 'Try a distance like “within 1 mile”.' };
    search = search.replace(radius[0], ' ');
  }
  const location = wingmanArea(search);
  if (location.error) return location;
  const { q, name, area } = location;
  if (
    /\b(?:except|exclude|excluding|not|without|no|arent|isnt|cant|dont|cannot|offline|within|miles?|km|poz|hiv)\b/.test(
      q
    )
  )
    return { error: 'Try a positive search like “online guys near me” or “bears in Chelsea”.' };
  const filters = {};
  const range = search.match(/\b(\d{1,3})\s*(?:-|–|—|to|and)\s*(\d{1,3})\b/i);
  const lower = q.match(/\b(over|older than|at least|from)\s+(\d{1,3})\b/);
  const upper = q.match(/\b(under|younger than|at most|up to)\s+(\d{1,3})\b/);
  const plus = search.match(/\b(\d{1,3})\s*\+/);
  const exact = q.match(/\b(?:age|aged)\s+(\d{1,3})\b/);
  const decade = q.match(/\b(\d0)s\b/);
  if (decade) filters.age = [+decade[1], +decade[1] + 9];
  else if (range) filters.age = [+range[1], +range[2]];
  else if (lower || upper || plus)
    filters.age = [
      lower ? +lower[2] + Number(['over', 'older than'].includes(lower[1])) : plus ? +plus[1] : 18,
      upper ? +upper[2] - Number(['under', 'younger than'].includes(upper[1])) : 99,
    ];
  else if (exact) filters.age = [+exact[1], +exact[1]];
  if (filters.age && (filters.age[0] < 18 || filters.age[1] > 99 || filters.age[1] < filters.age[0]))
    return { error: 'Try an age range from 18 to 99, like 28–40.' };
  if (!filters.age && /\d/.test(q))
    return { error: 'Try an age range like 28–40. I can’t filter by travel time.' };
  if (/\b(?:height|weight|minutes?|hours?|friends only)\b/.test(q))
    return { error: 'Try a distance, age, body type, position or tribe.' };
  const positions =
    q.match(/\b(?:(?:vers|versatile) )?(?:tops?|bottoms?)\b|\b(?:vers|versatile|sides?)\b/g) || [];
  const positionNames = {
    top: 'Top',
    bottom: 'Bottom',
    'vers top': 'Vers Top',
    'vers bottom': 'Vers Bottom',
    vers: 'Versatile',
    side: 'Side',
  };
  if (positions.length)
    filters.position = [
      ...new Set(
        positions.map(
          (token) =>
            positionNames[token.replace('versatile', 'vers').replace(/(top|bottom|side)s$/, '$1')]
        )
      ),
    ];
  const bodies = ['Muscular', 'Toned', 'Stocky', 'Slim', 'Average', 'Large'].filter((body) =>
    q.split(' ').includes(body.toLowerCase())
  );
  if (bodies.length) filters.body = bodies;
  const looking = [
    ['Friends', /\b(friends?|friendship)\b/],
    ['Dates', /\b(dating|dates?)\b/],
    ['Relationship', /\brelationships?\b/],
    ['Fun', /\b(fun|hook ?ups?)\b/],
    ['Chat', /\b(chat|chatting)\b/],
    ['Networking', /\bnetworking\b/],
  ]
    .filter(([, pattern]) => pattern.test(q))
    .map(([label]) => label);
  if (looking.length) filters.looking = looking;
  if (/\bonline\b/.test(q)) filters.online = true;
  if (/\bright now\b/.test(q)) filters.now = true;
  if (/\b(hosting|hosts?|can host)\b/.test(q)) filters.hosting = true;
  const tribeNames = [...new Set(available().flatMap((p) => p.tribes))];
  const usable = (t) => !['Poz', 'Do Not Show', 'Not Specified'].includes(t);
  const word = (s) => (' ' + q + ' ').includes(' ' + s + ' ');
  const types = tribeNames.filter(usable).filter((t) => {
    const type = wingmanKey(t);
    return word(type) || word(type.endsWith('y') ? type.slice(0, -1) + 'ies' : type + 's');
  });
  const wanted = types.length ? types : q.includes('my type') ? me().into.filter(usable) : [];
  if (q.includes('my type') && !wanted.length)
    return { error: 'Choose tribes you’re into in Edit Profile or try “online guys near me”.' };
  if (wanted.length) filters.tribes = wanted;
  if (
    !area &&
    !radius &&
    !Object.keys(filters).length &&
    !/\b(nearby|guys|men|near me|my area|around here|around me|near here|whos close)\b/.test(q)
  )
    return { error: 'Try asking for a neighborhood, age, tribe or guys who are online.' };
  return { name, filters, wanted, maxDistance, radius: radius?.[0].replace(/^within\s+/i, '') };
}
function wingmanSearch(request) {
  const intent = deliveryIntent(request);
  if (intent.error) return intent;
  const query = wingmanFilters(intent.search);
  if (query.error) return query;
  const { name, filters, wanted, maxDistance, radius } = query;
  const criteria = [
    wanted.join(' or '),
    filters.position?.join(' or '),
    filters.body?.join(' or '),
    filters.looking?.join(' or '),
    radius && 'Within ' + radius,
    filters.age?.join('–'),
    filters.online && 'Online',
    filters.now && 'Right Now',
    filters.hosting && 'Hosting',
  ].filter(Boolean);
  const people = areaRoster(name)
    .map(({ person: p, distance }) => ({ p, distance }))
    .filter(
      ({ p, distance }) =>
        canSuggest(p.id) &&
        p.trial.open &&
        distance <= maxDistance &&
        !session.threads[p.id]?.items.length &&
        matches(p, filters)
    )
    .slice(0, 6);
  return { name, people, wanted, criteria, message: intent.message || '', count: intent.count };
}
const askHint = 'Tap the magnifying glass or try an example.';
function submitWingman(text) {
  if (modal?.kind !== 'ask' || !experimentOn('wingman') || !settings().personalize) return;
  modal.request = text.trim();
  const result = wingmanSearch(modal.request);
  if (result.error) {
    const input = findElement('#wingmanInput');
    const status = findElement('#askHint');
    if (status)
      status.textContent = modal.request
        ? result.error
        : 'Type what you’re looking for, or try an example.';
    input?.setAttribute('aria-invalid', 'true');
    input?.focus();
    return;
  }
  showWingmanResults(modal.request, result);
}

// Only the first search may preselect recipients. Returning from a profile
// must never silently replace a choice with someone else.
function showWingmanResults(request, result, prior) {
  const eligible = new Set(result.people.map(({ p }) => p.id));
  const selected = prior
    ? prior.selected.filter((id) => eligible.has(id))
    : result.people.slice(0, result.count).map(({ p }) => p.id);
  show('wingResults', {
    ...result,
    request,
    selected,
    message: prior?.message ?? result.message,
    drafted: prior?.drafted ?? !!result.message,
  });
  findElement('.wingSheet .sheetbody')?.scrollTo(0, prior?.y || 0);
  if (prior && selected.length !== prior.selected.length) toast('An unavailable profile was removed.');
}

function resumeWingman(prior) {
  if (!experimentOn('wingman') || !settings().personalize) return;
  const result = wingmanSearch(prior.request);
  if (result.error) {
    show('ask', { request: prior.request });
    return submitWingman(prior.request);
  }
  showWingmanResults(prior.request, result, prior);
}
dialogs.ask = () => {
  const search = iconButton('askSearch', 'searchGlass', 'Search for guys', {
    className: 'askSubmit',
    size: 24,
  });
  return sheet(
    'Wingman',
    introCopy(
      'Who should I look for?',
      'Search nearby or name a neighborhood. You’ll review any message before sending.'
    ) +
      `<div class="askBox"><textarea maxlength="240" id="wingmanInput" rows="2" enterkeyhint="search" aria-label="Who should Wingman look for?" aria-describedby="askHint" placeholder="Find guys near me…">${escapeText(modal.request)}</textarea>${search}</div>
    <p id="askHint" role="status">${escapeText(askHint)}</p>` +
      wingmanExamples
        .map((text, i) =>
          button(
            'askExample:' + i,
            icon('edgeStar', 16) + '<span>' + escapeText(text) + '</span>' + arrow(),
            { className: 'askExample' }
          )
        )
        .join('') +
      button('agentScenes', icon('play', 14) + ' Watch Wingman handle a conversation', {
        className: 'watchAgent',
      }),
    '',
    close(),
    '',
    'askSheet'
  );
};
function wingmanContact({ p, distance }) {
  const { selected, wanted, name } = modal;
  const picked = selected.includes(p.id);
  const personName = p.name ? p.name + ', ' + p.age : 'Age ' + p.age;
  const details = [
    p.tribes
      .filter((t) => !wanted.length || wanted.includes(t))
      .slice(0, 2)
      .join(', '),
    formattedDistance({ distance }) + (name === 'Current location' ? ' away' : ' from ' + name),
  ]
    .filter(Boolean)
    .join(' · ');
  const photo = button('wingProfile:' + p.id, headshot(p, 45), {
    label: 'View profile · ' + personName,
    className: 'wingPhoto',
  });
  return `<div class="wingContact${picked ? ' picked' : ''}">${photo}
    <button class="wingPick" data-do="wingPick:${escapeText(p.id)}" role="checkbox" aria-checked="${picked}" aria-label="Select ${escapeText(personName)}">
      <span><b>${escapeText(personName)}</b><small>${escapeText(details)}</small></span>${choose(picked)}
    </button></div>`;
}
function wingmanSendControl() {
  const n = modal.selected.length;
  if (!n) return '<button class="cta" disabled>Choose up to 3 guys</button>';
  if (!modal.message.trim()) return '<button class="cta" disabled>Add a message</button>';
  return actionButton('wingSend', n === 1 ? 'Send to 1 guy' : 'Send to ' + n + ' guys');
}
dialogs.wingResults = () => {
  const { people, selected, name, message, criteria } = modal;
  const rows = people.map(wingmanContact).join('');
  const heading = rows
    ? `<div class="tryCopy wingSummary"><h2>${escapeText(name)}<small aria-live="polite">${selected.length} of ${wingmanLimit} selected</small></h2>
       <p>${escapeText([...criteria, 'Tap a photo to view a profile'].join(' · '))}</p></div>`
    : introCopy(name, [...criteria, 'No new matches. Try a wider search.'].join(' · '));
  const composer = `<label class="wingDraft">gAI · Each person gets a separate message<input id="wingText" maxlength="200" placeholder="Say something…" value="${escapeText(message)}"></label>
    <div class="wingSendControl">${wingmanSendControl()}</div>`;
  return sheet(
    'Wingman',
    heading + rows,
    rows ? composer : actionButton('wingman', 'Try another search'),
    close(),
    button('wingman', 'Edit', { className: 'gold' }),
    'wingSheet'
  );
};
function editWingmanDraft(value) {
  modal.message = value;
  modal.drafted = true;
  const controls = findElement('.wingSendControl');
  if (controls) controls.innerHTML = wingmanSendControl();
}
function chatSuggestion(id) {
  const t = session.threads[id];
  if (
    !t?.items.length ||
    !experimentOn('wingman') ||
    !settings().personalize ||
    t.simulation?.stopped ||
    t.replyDue
  )
    return '';
  const last = t.items.at(-1),
    text = last.text.toLowerCase();
  if (
    last.from === 'me' ||
    last.invite ||
    last.source === 'pair' ||
    t.hintHidden === t.items.length ||
    activeTrip(id) ||
    currentIntentions(id).length ||
    /\b(not interested|stop|no thanks|take care|no pressure)\b/.test(text)
  )
    return '';
  const line = replyDraft(id, t, text);
  if (!line) return '';
  return `<div class="replyHint">${button('useHint', icon('edgeStar', 16) + '<span>' + escapeText(line) + '</span>', { label: 'Wingman draft · ' + line })}${iconButton('hideHint', 'close', 'Dismiss suggestion', { size: 15 })}</div>`;
}
Object.assign(actions, {
  wingman: openWingman,
  agentScenes: () => startScene(0),
  askExample: ([i]) => submitWingman(wingmanExamples[i]),
  askSearch: () => submitWingman(findElement('#wingmanInput')?.value ?? modal.request),
  wingProfile: ([id]) => {
    if (modal?.kind !== 'wingResults' || !canSuggest(id) || !modal.people.some(({ p }) => p.id === id))
      return;
    const { request, selected, message, drafted } = modal;
    const y = findElement('.wingSheet .sheetbody')?.scrollTop || 0;
    go('profile', { id, wingSearch: { request, selected, message, drafted, y } });
  },
  wingPick: ([id]) => {
    if (modal?.kind !== 'wingResults' || !modal.people.some(({ p }) => p.id === id)) return;
    if (!flip(modal.selected, id, wingmanLimit)) return toast('Choose up to three guys');
    if (!modal.drafted && modal.selected.length) {
      modal.message = 'Hey 👋';
      modal.drafted = true;
    }
    refreshSheet();
  },
  wingSend: () => {
    if (modal?.kind !== 'wingResults' || !experimentOn('wingman') || !settings().personalize) return;
    const { selected, request, message } = modal;
    if (!message.trim() || !selected.length) return toast('Choose someone and add a message');
    const fresh = wingmanSearch(request);
    if (
      fresh.error ||
      selected.length > wingmanLimit ||
      new Set(selected).size !== selected.length ||
      selected.some((id) => !fresh.people?.some((v) => v.p.id === id))
    )
      return info('Results changed', 'Try that search again.');
    for (const id of selected)
      queueOutgoingMessage(id, message, { source: 'wingman', agent: true, area: fresh.name });
    showIntroductions('wingman', selected);
  },
  useHint: (_args, node) => {
    const line = node.querySelector('span').textContent;
    setChatDraft(line, { source: 'hint' });
  },
  hideHint: () => {
    const t = thread(route.id);
    t.hintHidden = t.items.length;
    commit();
  },
});

// Keep an invitation local to its conversation. A boundary takes precedence over banter.
function replyDraft(id, t, text) {
  if (/\b(no|nah|nope|pass|stop|don’t|don't|another time|won’t|can't|can’t|not tonight)\b/.test(text))
    return '';
  if (t.simulation?.friends) return 'Coffee and a catch-up?';
  const sample = window.SEED.threads[id];
  if (!t.items.at(-1).at && sample?.hint) return sample.hint;
  if (/spoons|gelato|pistachio/.test(text)) return 'Keep the jacket. I’ll need an excuse to come back.';
  if (/ticket|door at/.test(text)) return 'See you at the door. Save me the dance you owe me.';
  if (/court|volley/.test(text)) return 'How distracting am I allowed to be?';
  if (/coffee|dessert/.test(text)) return 'I’m in. Corner table, same side?';
  if (/when|time|tonight|free/.test(text)) return 'How’s 8? I clean up pretty well on short notice.';
  if (/where|spot/.test(text)) return 'Meet by the park? I owe you a proper hello.';
  if (/walk|dog/.test(text)) return 'Can I join? I promise to behave. Mostly.';
  if (/deal|kiss|drink|😏/.test(text))
    return 'That sounded even better in my head with your hand on my waist.';
  if (/^hey|^hi\b|^hello|^sup/.test(text))
    return [
      'Hi back. Are we flirting or do I need to try harder?',
      'I had a better line until I saw your second pic.',
      'So how do I get that smile in person?',
    ][voiceFor(person(id)).seed % 3];
  return '';
}
