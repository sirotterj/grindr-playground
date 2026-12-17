'use strict';

// Background arrivals are separate from replies to the tester's own messages.
// One foreground timer, no catch-up when the app becomes visible again.
let arrivalTimer, noticeTimer, pendingFeed;
const nextActivityDelay = (random = Math.random) => 30000 + Math.floor(random() * 30001);
function scheduleActivity() {
  clearTimeout(arrivalTimer);
  if (document.hidden || !settings().liveActivity) {
    hideActivityNotice();
    return;
  }
  arrivalTimer = setTimeout(() => {
    deliverActivity();
    scheduleActivity();
  }, nextActivityDelay());
}
document.addEventListener('visibilitychange', scheduleActivity);

const arrivals = [
  ['be honest. is that smile gonna get me in trouble?', 'good. i was hoping for a little trouble'],
  ['hi handsome. are you this cute in person?', 'guess i’ll have to see for myself 😏'],
  ['was gonna tap but i wanted a reply', 'already a better decision than the tap'],
  [
    'quick question. how attached are you to your plans tonight?',
    'i was thinking one drink and a very long goodbye',
  ],
  ['hey 👀', 'you caught me looking twice'],
  ['that second pic. wow', 'was trying to play it cool. how’d i do?'],
  ['drinks first or straight to flirting?', 'fair warning, i get a little closer when i flirt'],
  ['hey you. coffee sometime?', 'i know a tiny spot with exactly two seats outside'],
  ['you look like a good kisser', 'now i’m curious if i’m right'],
  ['sup handsome', 'i was hoping you’d say hi back'],
  ['ok you got me to stop scrolling', 'your move. what are we doing with my attention?'],
  ['first round’s on me if you pick the bar', 'deal. somewhere we can actually hear each other?'],
  ['i have a crush and apparently zero patience', 'yeah. you were supposed to pick up on that 😏'],
  ['hey, how’s your day going?', 'mine just got a little better'],
  ['was that a mutual double take or just me?', 'good. i was about to go for a third'],
  ['i almost had a smooth opener. hi 😅', 'can we agree that was charming and move on?'],
];
function randomArrival(values) {
  return values[Math.floor(Math.random() * values.length)];
}
function nextOpener(live) {
  // A demo left open on a desk should never fill Inbox with duplicate unread lines.
  const unread = new Set(
    Object.values(session.threads)
      .filter((t) => t.unread && t.items.at(-1)?.source === 'arrival')
      .map((t) => t.items.at(-1).line)
  );
  const unused = arrivals.map((_, i) => i).filter((i) => !unread.has(i));
  const fresh = unused.filter((i) => !live.lines.includes(i));
  return randomArrival(fresh.length ? fresh : unused);
}
function activityCandidates(live) {
  // Keep conversations, daily picks and the choices in the open sheet intact.
  const reserved = new Set([
    route.id,
    session.pair.partner,
    session.pair.target,
    ...(session.dailyPicks?.ids || []),
    ...(modal?.kind === 'wingResults' ? modal.people.map((row) => row.p.id) : []),
    ...(modal?.kind === 'tripMatches' ? modal.choices.map((row) => row.id) : []),
  ]);
  const eligible = available().filter((p) => {
    const t = session.threads[p.id];
    return (
      p.online && !reserved.has(p.id) && !t?.items.length && !t?.simulation?.stopped && !t?.replyDue
    );
  });
  const fresh = eligible.filter((p) => !live.recent.includes(p.id));
  return fresh.length ? fresh : eligible;
}
function deliverActivity() {
  if (!settings().liveActivity || document.hidden) return;
  const live = (session.live ??= { recent: [], lines: [] });
  const candidates = activityCandidates(live);
  if (!candidates.length) return;
  const line = nextOpener(live);
  // Alternate after a random first arrival. Keep Taps coming when all openers are unread.
  const preferTap = live.last ? live.last === 'message' : Math.random() < 0.5;
  let sender;
  if (preferTap || line == null) {
    const received = new Set(session.events.filter((e) => e.kind === 'received').map((e) => e.id));
    const choices = candidates.filter((p) => !tapped(p.id));
    sender = randomArrival(choices.filter((p) => !received.has(p.id))) || randomArrival(choices);
  }
  const kind = sender ? 'tap' : 'message';
  if (!sender && line == null) return;
  sender ??= randomArrival(candidates);
  const { id } = sender;
  live.last = kind;
  live.lastAt = Date.now();
  live.recent = [id, ...live.recent].slice(0, 10);
  let message;
  if (kind === 'message') {
    live.lines = [line, ...live.lines].slice(0, 10);
    message = arrivals[line][0];
    thread(id).unread = 1;
    appendMessage(id, id, message, { source: 'arrival', line });
  } else {
    session.events = session.events.filter((e) => e.kind !== 'received' || e.id !== id);
    session.events.unshift({ kind: 'received', id, at: live.lastAt });
    if (route.page !== 'taps') {
      for (const tab of ['activity', 'taps'])
        if (!session.badges.includes(tab)) session.badges.push(tab);
    }
    save();
  }
  const feeds = kind === 'message' ? ['inbox', 'reconnect'] : ['activity', 'taps'];
  refreshAfterActivity(feeds.includes(route.page));
  if (
    !modal &&
    !document.activeElement?.matches('input,textarea,[contenteditable]') &&
    !['heat', 'agentDemo', 'chat'].includes(route.page) &&
    (kind === 'message' || settings().tapNotify)
  )
    showActivityNotice(sender, kind, message);
  return { id, kind };
}
function refreshAfterActivity(refresh) {
  if (!refresh) {
    const bar = findElement('#screen nav');
    if (bar) bar.outerHTML = nav();
  } else if (modal) pendingFeed = route;
  else {
    const field = findElement('#draft');
    const selected =
      field && field === document.activeElement ? [field.selectionStart, field.selectionEnd] : null;
    render();
    if (selected) {
      const input = findElement('#draft');
      input?.focus();
      input?.setSelectionRange(...selected);
    }
  }
}
function refreshPendingFeed() {
  if (!pendingFeed) return;
  const pending = pendingFeed;
  pendingFeed = null;
  requestAnimationFrame(() => {
    if (pending !== route) return;
    if (modal) pendingFeed = pending;
    else render();
  });
}
function hideActivityNotice() {
  clearTimeout(noticeTimer);
  const el = findElement('#activityNotice');
  if (el) el.innerHTML = '';
}
function showActivityNotice(p, kind, message) {
  const el = findElement('#activityNotice');
  if (!el) return;
  hideActivityNotice();
  const tap = kind === 'tap';
  const title = p.name || (tap ? 'Someone nearby' : 'New message');
  const mark = tap ? '<img src="media/flame.png" alt="">' : icon('message', 15);
  const text = `<span><b>${escapeText(title)}${tap ? ' tapped you' : ''}</b><small>${escapeText(message || 'View in Taps')}</small></span>`;
  el.innerHTML =
    '<div class="arrival">' +
    button('openActivity:' + kind + ':' + p.id, avatar(p, 44) + text + mark) +
    iconButton('dismissActivity', 'close', 'Dismiss notification', { size: 18 }) +
    '</div>';
  noticeTimer = setTimeout(hideActivityNotice, 5200);
}
actions.dismissActivity = hideActivityNotice;
actions.openActivity = ([kind, id]) => {
  hideActivityNotice();
  if (!canChat(id)) return;
  if (kind === 'message') openChat(id);
  else home('taps');
};
