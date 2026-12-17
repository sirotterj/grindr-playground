'use strict';
// Keep invitation dates attached to the message even if a delayed reply
// crosses midnight. An edit or a follow-up takes precedence over the draft.
function proposedTime(text, anchor, sentAt) {
  const sent = neighborhoodTime(new Date(sentAt || Date.now()));
  let day = anchor;
  if (/\btomorrow\b/.test(text)) day = shiftDate(1, sent.day);
  else if (/\b(today|tonight)\b/.test(text)) day = sent.day;
  else {
    const named = text.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/)?.[0];
    if (named) {
      const offset = [
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday',
        'sunday',
      ].indexOf(named);
      day = shiftDate((offset - weekday(sent.day) + 7) % 7, sent.day);
    }
  }
  const value = timeFrom(text);
  if (!day || !value) return null;
  if (value === 'at noon') return { day, start: 12 };
  const match = value.match(/^(?:at|around) (\d{1,2})(?::(\d{2}))?(am|pm)?$/);
  if (!match) return null;
  let start = Number(match[1]);
  if (match[3] && (start > 12 || !start)) return null;
  if (match[3]) start = (start % 12) + (match[3] === 'pm' ? 12 : 0);
  else if (start > 0 && start < 12) start += 12;
  return { day, start, minute: Number(match[2] || 0) };
}
function availableForPlan(p, { day, start, minute = 0 }) {
  const now = neighborhoodTime();
  const [from, to] = p.trial.week[weekday(day)];
  return (
    day >= now.day &&
    day <= shiftDate(6, now.day) &&
    (day !== now.day || start * 60 + minute > now.hour * 60 + now.minute) &&
    start >= from &&
    start < to
  );
}
function nextMeeting(p, proposal) {
  const choices = commonTimes(p, session.trials.free);
  for (const { day, start, end } of choices) {
    for (let at = start; at < end; at++) {
      if (proposal.day !== day || proposal.start !== at) return { day, start: at };
    }
  }
  return null;
}
function laterReply(ctx) {
  const { p, memory, batch, choose } = ctx;
  const last = batch.at(-1);
  const invitation = batch.findLast((m) => m.source === 'later');
  const anchor =
    invitation?.plan?.day || invitation?.laterDay || memory.plan?.laterDay || memory.laterOffer?.day;
  if (!anchor) return null;
  const text = last.text.toLowerCase().replace(/[’‘]/g, "'");
  if (/\b(cancel|can'?t|no longer|rain ?check|not free|never mind|changed my mind)\b/.test(text)) {
    delete memory.laterOffer;
    delete memory.plan;
    return 'no worries, another time';
  }
  const accepts =
    memory.laterOffer &&
    /^(yes|yeah|sure|ok(?:ay)?|deal|perfect|sounds good|that works|yep|works for me)\b/.test(text);
  const proposal =
    last.source === 'later' && last.plan
      ? last.plan
      : accepts
        ? memory.laterOffer
        : proposedTime(text, anchor, last.at);
  if (!proposal) {
    if (!invitation) return null;
    delete memory.laterOffer;
    return 'what day and time were you thinking?';
  }
  const { day, start, minute } = proposal;
  const label = minute
    ? timeLabel(start).replace(' ', ':' + String(minute).padStart(2, '0') + ' ')
    : timeLabel(start);
  const mode = settings().laterResponse;
  delete memory.laterOffer;
  if (mode === 'Decline') {
    delete memory.plan;
    return choose(
      'can’t this week, but thanks for asking',
      'gonna pass this time. thanks for the invite'
    );
  }
  if (!availableForPlan(p, proposal) || (mode === 'Suggest another time' && invitation)) {
    delete memory.plan;
    const next = nextMeeting(p, proposal);
    if (!next) return label + ' doesn’t work for me. Got another time?';
    memory.laterOffer = next;
    return (
      label +
      ' doesn’t work for me. How about ' +
      laterDayLabel(next.day).toLowerCase() +
      ' at ' +
      timeLabel(next.start) +
      '?'
    );
  }
  delete memory.calledOff;
  memory.plan = {
    ...(!invitation ? memory.plan : {}),
    laterDay: day,
    day: prettyDate(day),
    time: 'at ' + label,
  };
  return (
    label +
    choose(
      ' works! where should we meet?',
      ' is good for me. what did you have in mind?',
      ' works for me. got a spot in mind?'
    )
  );
}
