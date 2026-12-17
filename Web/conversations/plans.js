'use strict';
// A plan belongs to one thread. Keep the agreed pieces when someone revises a
// single detail. Unknown streets and apartment numbers never become saved places.
const planActivities = [
  [/\b(coffee|cafe|café|latte|espresso|flat white)\b/, 'coffee'],
  [/\b(drinks?|bar|beer|cocktails?|wine)\b/, 'a drink'],
  [/\b(dinner|lunch|brunch|pizza|tacos?|dumplings?)\b/, 'a bite'],
  [/\b(walk|stroll)\b/, 'a walk'],
  [/\b(gelato|ice cream)\b/, 'gelato'],
  [/\b(volleyball|doubles|game of volley)\b/, 'volleyball'],
];
const publicPlaces = [
  [/\bdomino(?: park)?\b/, 'Domino Park'],
  [/\bmccarren(?: park)?\b/, 'McCarren Park'],
  [/\bbedford(?: (?:ave?|avenue))?\b/, 'Bedford Av'],
  [/\bunion square\b/, 'Union Square'],
  [/\bthe dock\b/, 'the dock'],
  [/\bcourt (?:2|two)\b/, 'Court 2'],
  [/\bthe front door\b/, 'the front door'],
  [/\bthe (?:coffee shop|cafe|café)\b/, 'the café'],
];
function timeFrom(text) {
  const relative = text.match(/\bin (\d{1,2})\s*(m|min|mins|minutes?|hrs?|hours?)\b/);
  if (relative) return 'in ' + relative[1] + (/h/.test(relative[2]) ? ' hr' : ' min');
  const named = text.match(/\b(noon|midnight)\b/);
  if (named) return 'at ' + named[1];
  if (/\b(in an hour|in half an hour)\b/.test(text))
    return text.match(/\b(in an hour|in half an hour)\b/)[1];
  const value =
    text.match(
      /(?:^|(?:\b(?:at|by|around|do|it|try|say|how about|after|before|instead|actually|maybe|or|for|tonight|tomorrow|today|from|til|until)\s+))((?:[01]?\d|2[0-3])(?::[0-5]\d)?\s*(?:am|pm)?)(?=$|[ .,?!])/i
    ) || text.match(/\b((?:[01]?\d|2[0-3])(?::[0-5]\d)?\s*(?:am|pm))\b/);
  if (
    !value ||
    (/\b(court|age|spots?|guys?|people|pics?|photos?|years?|yo|yr|mins?|minutes?|miles?|ft)\b/.test(
      text
    ) &&
      !/\b(at|around|after|before)\s+\d/.test(text))
  )
    return '';
  const prep = value[0].match(/^(after|before|by|around|from|til|until)\b/)?.[1] || 'at';
  const number = value[1].trim().replace(/\s+/g, '');
  const suffix = /[ap]m/.test(number)
    ? ''
    : /in the morning/.test(text)
      ? 'am'
      : /in the (?:evening|afternoon)/.test(text)
        ? 'pm'
        : '';
  return prep + ' ' + number + suffix;
}
function planText(plan) {
  return [plan.activity, plan.place && 'by ' + plan.place, plan.day, plan.time]
    .filter(Boolean)
    .join(' ');
}
function arrange(ctx) {
  const { memory, text, pin, area, choose } = ctx;
  const plan = memory.plan || {};
  const activity = planActivities.find(([test]) => test.test(text))?.[1];
  const place =
    pin?.name ||
    publicPlaces.find(([test]) => test.test(text))?.[1] ||
    locations()
      .slice(1)
      .find((n) => text.includes(n.toLowerCase()));
  const day = text.match(
    /\b(today|tomorrow|tonight|this weekend|saturday|sunday|monday|tuesday|wednesday|thursday|friday)\b/
  )?.[1];
  const time = timeFrom(text);
  const now = /\b(now|rn|right now)\b/.test(text);
  const yes =
    /^(?:yes|yeah|yea|yep|yh|sure|ok(?:ay)?|perfect|bet|cool|deal|sounds good|i'm in|im in|let'?s do it|works|great|👍|down|i'?m down|yup|that works|see you there)\b|^👍/i.test(
      text
    );
  const recap =
    /\b(remind me|what was the plan|what did we (?:say|agree)|still on|are we on|when again|what time again|where again|where are we meeting)\b/.test(
      text
    );
  if (
    /\b(cancel|rain ?check|can'?t (?:meet|make it|come)|not (?:today|tonight|free|now|anymore)|another time|maybe later|something came up|won'?t make it|changed my mind)\b/.test(
      text
    ) &&
    !time &&
    !/\binstead\b/.test(text)
  ) {
    delete memory.plan;
    memory.calledOff = true;
    return choose('no worries, another time', 'all good. thanks for lmk', 'of course, take care');
  }
  if (recap)
    return planText(plan)
      ? plan.time
        ? 'I’ve got ' + planText(plan) + '. Still good?'
        : 'we said ' + planText(plan) + '. what time?'
      : memory.calledOff
        ? 'we called it off. want to leave it there?'
        : 'we haven’t picked a time yet';
  if (
    /\b(on my way|omw|be there|running late|running \d+|i'?m here|just arrived|here now|can'?t see you)\b/.test(
      text
    )
  ) {
    if (!plan.place && !plan.time) return 'where are you thinking?';
    if (/late|running/.test(text)) return 'no rush. lmk when you get close';
    return /here|arrived|see you/.test(text)
      ? 'I’ll wave when I spot you 👋'
      : 'nice, see you ' + (plan.place ? 'by ' + plan.place : 'there');
  }
  if (/\b(where|which spot|what spot|whereabouts)\b/.test(text) && memory.plan && !time && !place) {
    if (plan.place) return plan.place + (plan.time ? ', ' + plan.time : '') + '.';
    plan.place = area === 'Williamsburg' ? 'McCarren Park' : area;
    return 'how about ' + plan.place + '?';
  }
  if (/\b(when|what time)\b/.test(text) && !time && memory.plan) {
    if (plan.time)
      return [plan.day, plan.time, plan.place && 'by ' + plan.place].filter(Boolean).join(' ');
    plan.time = day === 'today' || now ? 'in 20 min' : 'at 7';
    return 'how about ' + [plan.day, plan.time].filter(Boolean).join(' ') + '?';
  }
  if (yes && memory.plan && !place && !time && !day && !activity) {
    if (!plan.time) return 'nice. what time works?';
    if (!plan.place) return 'great. where should we meet?';
    return choose(
      'see you there 👋',
      'sounds good, see you ' + plan.time,
      'perfect. see you by ' + plan.place
    );
  }
  const proposal =
    /\b(meet|link up|hang|grab|down for|you free|u free|free later|when|available|pull up|what time|you around|u around)\b/.test(
      text
    ) || Boolean(memory.plan && /\b(instead|work for|how about)\b/.test(text));
  if (!pin && !proposal && !activity && !time && !day && !(place && memory.plan) && !now) return null;
  if (!pin && !proposal && !activity && !time && !day && !place && now && !memory.plan) return null;
  if (
    !pin &&
    !proposal &&
    !time &&
    !day &&
    !now &&
    !memory.plan &&
    /\b(favo[u]?rite|best|like|what kind|do you play|do u play)\b/.test(text)
  )
    return null;
  const moved = plan.time && time && plan.time !== time;
  if (activity) plan.activity = activity;
  if (place) plan.place = place;
  if (day) plan.day = day;
  if (time) plan.time = time;
  else if (now) {
    plan.time = 'now';
    delete plan.day;
  } else if (day && plan.time === 'now') delete plan.time;
  memory.plan = plan;
  delete memory.calledOff;
  if (pin)
    return (
      'got it, ' +
      pin.name +
      (plan.time
        ? '. see you ' + [plan.day, plan.time].filter(Boolean).join(' ')
        : '. when should I be there?')
    );
  if (!plan.time) {
    if (plan.place) return plan.place + ' works. what time?';
    if (plan.activity)
      return choose(plan.activity + ' sounds good. when?', 'down for ' + plan.activity + '. what time?');
    if (plan.day) return plan.day + ' could work. what time?';
    return choose(
      'yeah, when were you thinking?',
      'I could be free in a bit. when?',
      'depends on the time. what works?'
    );
  }
  const when = [plan.day, plan.time].filter(Boolean).join(' ');
  if (!plan.place)
    return moved
      ? 'let’s do ' + when.replace(/^at /, '') + ' instead. where?'
      : when.replace(/^at /, '') + ' works. where?';
  if (moved) return 'ok, ' + when + ' instead. same spot by ' + plan.place;
  return choose(
    'sounds good. ' + planText(plan),
    'perfect, see you by ' + plan.place + ' ' + when,
    plan.place + ' ' + when + '. see you there'
  );
}
