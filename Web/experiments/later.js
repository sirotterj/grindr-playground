'use strict';
// Availability represents local hours in the same neighborhood. Never read a
// device calendar. Only a chosen overlap can be offered in a message.
const windowsLater = [
  [12, 14],
  [17, 19],
  [19, 21],
  [21, 23],
];
const timeLabel = (h) => String(h % 12 || 12) + (h < 12 ? ' AM' : ' PM');
const hoursLabel = ([a, b]) => timeLabel(a) + '–' + timeLabel(b);
function laterDays() {
  return Array.from({ length: 7 }, (_, i) => shiftDate(i));
}
function pastSlot(day, i) {
  const now = neighborhoodTime();
  return day < now.day || (day === now.day && windowsLater[i][0] <= now.hour);
}
function validHours(free) {
  const valid = {};
  for (const day of laterDays()) {
    const values = (free[day] || []).filter((i) => windowsLater[i] && !pastSlot(day, i));
    if (values.length) valid[day] = values;
  }
  return valid;
}
function commonTimes(p, free) {
  const matches = [];
  for (const [day, indices] of Object.entries(validHours(free))) {
    const availableWindow = p.trial.week[weekday(day)];
    if (!availableWindow.length) continue;
    for (const i of indices) {
      const slot = windowsLater[i],
        start = Math.max(slot[0], availableWindow[0]),
        end = Math.min(slot[1], availableWindow[1]);
      if (end > start) matches.push({ day, start, end });
    }
  }
  return matches.sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start);
}
function canPlanWith(id) {
  return canSuggest(id) && !!person(id)?.trial.later && !!session.threads[id]?.items.length;
}
function laterOptions(scope, free = session.trials.free) {
  if (!settings().personalize) return [];
  return (scope ? [scope] : threads())
    .filter(canPlanWith)
    .map((id) => ({ p: person(id), times: commonTimes(person(id), free) }))
    .filter(({ times }) => times.length)
    .sort((a, b) => a.times[0].day.localeCompare(b.times[0].day) || a.times[0].start - b.times[0].start);
}
function openLater(scope) {
  if (!experimentOn('later') || (scope && !canPlanWith(scope))) return;
  const free = validHours(session.trials.free);
  const day = Object.keys(free)[0] || shiftDate(1);
  show('later', {
    scope,
    day,
    free,
    editing: true,
    id: scope,
    slot: 0,
    drafts: {},
    asOf: neighborhoodTime(),
  });
  findElement('.laterSheet .sheetbody')?.scrollTo(0, 0);
  pulseControl(findElement('.laterSheet .slots'));
}
function laterClock(now = neighborhoodTime()) {
  return (
    (now.hour % 12 || 12) +
    ':' +
    String(now.minute).padStart(2, '0') +
    (now.hour < 12 ? ' AM' : ' PM') +
    ' in New York'
  );
}
function laterDate(day) {
  return prettyDate(day, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

// Refresh the label without replacing the sheet or taking focus from a draft.
// A rollover must never silently change the selected recipient or invitation.
function syncLaterClock() {
  if (modal?.kind !== 'later') return false;
  const now = neighborhoodTime();
  const prev = modal.asOf;
  modal.asOf = now;
  const clockNode = findElement('.laterClock');
  if (clockNode) clockNode.textContent = laterClock(now);
  if (prev?.day === now.day && prev.hour === now.hour) return false;
  const rollover = prev?.day !== now.day;
  const free = validHours(modal.free);
  const expired = Object.values(free).flat().length !== Object.values(modal.free).flat().length;
  modal.free = free;
  if (!laterDays().includes(modal.day)) modal.day = now.day;
  if (!modal.editing && !expired && !rollover) return false;
  if (!modal.editing) {
    modal.editing = true;
    modal.slot = 0;
    delete modal.plan;
  }
  refreshLater();
  if (expired || rollover)
    toast(rollover ? 'It’s a new day. Check your times.' : 'Past times removed. Check your picks.');
  return expired || rollover;
}
setInterval(syncLaterClock, 15000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncLaterClock();
});
window.addEventListener('pageshow', syncLaterClock);
function laterEditor() {
  const { day, free } = modal;
  const days = laterDays()
    .map((key, i) =>
      button(
        'laterDay:' + key,
        `<small>${i ? prettyDate(key, { weekday: 'short' }) : 'Today'}</small><strong>${Number(key.slice(-2))}</strong><i class="${free[key]?.length ? 'marked' : ''}"></i>`,
        { className: key === day ? 'focusDay' : '', label: laterDate(key) }
      )
    )
    .join('');
  const slots = windowsLater
    .map((hours, i) =>
      pastSlot(day, i)
        ? `<button class="slot" disabled>${hoursLabel(hours)}</button>`
        : button('laterTime:' + i, hoursLabel(hours) + choose(!!free[day]?.includes(i)), {
            className: 'slot' + (free[day]?.includes(i) ? ' picked' : ''),
          })
    )
    .join('');
  const count = Object.values(free).flat().length;
  const saved = Object.keys(validHours(session.trials.free)).length > 0;
  const next = count
    ? actionButton('laterSave', modal.scope ? 'Find a time' : 'See who’s free')
    : saved
      ? actionButton('laterSave', 'Remove saved times')
      : '<button class="cta" disabled>Pick a time to continue</button>';
  return {
    body:
      introCopy(
        'When are you free?',
        modal.scope
          ? 'Find a time with ' +
              displayName(person(modal.scope)) +
              '. Only the time you send is shared.'
          : 'Pick times to find people in your chats who are free too. Only the time you send is shared.'
      ) +
      `<div class="dayStrip">${days}</div>
      <div class="laterDate"><strong>${laterDate(day)}</strong><span>${count} selected</span></div>
      <div class="slots">${slots}</div>
      <div class="laterClock">${laterClock()}</div>`,
    footer:
      next +
      (count
        ? button('laterClear', 'Clear times', { className: 'quietEnd' })
        : '<div class="quietEnd" aria-hidden="true"></div>'),
  };
}
const laterDayLabel = (day) =>
  day === shiftDate(0)
    ? 'Today'
    : day === shiftDate(1)
      ? 'Tomorrow'
      : prettyDate(day, { weekday: 'long' });
const laterKey = (id, t) => [id, t.day, t.start].join('/');
function laterDraft(id, plan) {
  const day = laterDayLabel(plan.day);
  const when =
    (['Tomorrow', 'Today'].includes(day) ? day.toLowerCase() : day) + ' at ' + timeLabel(plan.start);
  const drafts = [
    'Hey, are you free ' + when + '?',
    'I’m around ' + when + '. Want to meet up?',
    'Want to get together ' + when + '?',
    'How’s ' + when + ' for you?',
  ];
  return drafts[voiceFor(person(id)).seed % drafts.length];
}
function laterView() {
  if (modal.editing) return laterEditor();
  const matches = laterOptions(modal.scope, modal.free);
  const contact = matches.find(({ p }) => p.id === modal.id) || matches[0];
  if (!contact)
    return {
      body: settings().personalize
        ? introCopy(
            'No shared time yet',
            'Try a different day or time with ' +
              (modal.scope ? displayName(person(modal.scope)) : 'your chats') +
              '.'
          )
        : introCopy('Personalization is off', 'You can still edit your private availability.'),
      footer: actionButton('laterEdit', 'Edit times'),
    };
  const { p, times } = contact;
  modal.id = p.id;
  modal.plan = times[modal.slot] || times[0];
  const people = matches
    .map(({ p: who }) =>
      button(
        'laterPick:' + who.id,
        headshot(who, 53) + '<span>' + escapeText(who.name || 'Age ' + who.age) + '</span>',
        { className: who.id === p.id ? 'chosen' : '' }
      )
    )
    .join('');
  const slots = times
    .map((t, i) =>
      previewChip(
        'laterSlot:' + i,
        laterDayLabel(t.day) + ' · ' + hoursLabel([t.start, t.end]),
        t === modal.plan
      )
    )
    .join('');
  const text = modal.drafts[laterKey(p.id, modal.plan)] ?? laterDraft(p.id, modal.plan);
  return {
    body: `<div class="planHeading"><b>${modal.scope ? 'You’re both free' : 'Free when you are'}</b>${button('laterEdit', 'Edit times', { className: 'gold' })}</div>
      <div class="laterPeople">${people}</div><div class="laterTimes">${slots}</div>
      <label class="planDraft">${icon('edgeStar', 14)} gAI draft · Edit before sending
      <textarea id="laterDraft" rows="3" maxlength="320">${escapeText(text)}</textarea></label>`,
    footer: actionButton('laterSend', 'Send to ' + escapeText(p.name || 'this chat')),
  };
}
dialogs.later = () => {
  const { body, footer } = laterView();
  return sheet('Later', body, footer, close(), '', 'laterSheet');
};
// Keep the current sheet and its scroll position mounted through every selection.
function refreshLater() {
  const { body, footer } = laterView();
  const panel = findElement('.laterSheet');
  if (!panel) return;
  const rails = ['.laterPeople', '.laterTimes'];
  const positions = rails.map((s) => panel.querySelector(s)?.scrollLeft || 0);
  const content = panel.querySelector('.sheetbody');
  const changingStep = !!content.querySelector('.dayStrip') !== modal.editing;
  content.innerHTML = body;
  if (changingStep) content.scrollTop = 0;
  panel.querySelector('footer').innerHTML = footer;
  rails.forEach((s, i) => panel.querySelector(s)?.scrollTo(positions[i], 0));
}
Object.assign(actions, {
  later: ([id]) => openLater(id),
  laterSettings: () => openLater(),
  laterEdit: () => {
    modal.editing = true;
    refreshLater();
  },
  laterDay: ([day]) => {
    if (!laterDays().includes(day)) return;
    modal.day = day;
    refreshLater();
  },
  laterTime: ([i]) => {
    if (!modal.editing || !windowsLater[+i] || pastSlot(modal.day, +i)) return;
    flip((modal.free[modal.day] ??= []), +i, 4);
    refreshLater();
  },
  laterClear: () => {
    modal.free = {};
    refreshLater();
  },
  laterSave: () => {
    if (syncLaterClock()) return;
    const free = validHours(modal.free);
    if (!Object.keys(free).length && Object.values(modal.free).some((slots) => slots.length)) {
      modal.free = free;
      refreshLater();
      return toast('That time has passed. Pick a new time.');
    }
    session.trials.free = free;
    save();
    if (!Object.keys(session.trials.free).length) {
      pop();
      return toast('Availability cleared');
    }
    modal.free = clone(session.trials.free);
    modal.editing = false;
    modal.slot = 0;
    refreshLater();
    pulseControl(findElement('.laterPeople .chosen .tryFace'));
  },
  laterPick: ([id]) => {
    modal.id = id;
    modal.slot = 0;
    refreshLater();
  },
  laterSlot: ([i]) => {
    modal.slot = +i;
    refreshLater();
  },
  laterSend: () => {
    if (modal?.kind !== 'later' || modal.editing || !experimentOn('later')) return;
    if (syncLaterClock()) return;
    const { id, plan, drafts } = modal;
    if (!id || !plan) return;
    const valid = laterOptions(id).some(({ times }) =>
      times.some((t) => t.day === plan.day && t.start === plan.start && t.end === plan.end)
    );
    if (!valid) return info('Time changed', 'Choose a new shared time in Later.');
    const text = (
      findElement('#laterDraft')?.value ??
      drafts[laterKey(id, plan)] ??
      laterDraft(id, plan)
    ).trim();
    if (!text) return toast('Write a message first');
    // An edited invitation is authoritative. Never confirm an outdated slot.
    const edited = text !== laterDraft(id, plan);
    sendTrialMessage(id, text, {
      agent: true,
      source: 'later',
      ...(edited ? { laterDay: plan.day } : { plan }),
    });
  },
});
