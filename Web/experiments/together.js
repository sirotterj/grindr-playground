'use strict';
// The invite lives in a direct thread. A joint Tap requires both picks.
function currentPair() {
  const pair = session.pair;
  return experimentOn('pair') &&
    pair?.until > Date.now() &&
    canSuggest(pair.partner) &&
    (!pair.target || canSuggest(pair.target))
    ? pair
    : null;
}
function openPair(id) {
  if (!experimentOn('pair')) return;
  const pair = currentPair();
  if (pair) return pair.phase === 'invited' ? openChat(pair.partner) : home();
  if (id) return actions.pairAsk([id]);
  show('pairChoose');
}
// The shortcut is a separate synthetic scene. It never answers a pending invite.
function demoPartner() {
  const ids = threads().filter(canSuggest);
  return ids.includes('milo') ? 'milo' : ids.find((id) => person(id).name) || ids[0];
}
function partnerChoices(partner) {
  return gridPeople()
    .filter((p) => p.id !== partner && canSuggest(p.id))
    .slice(0, 3)
    .map((p) => p.id);
}
dialogs.pairChoose = () => {
  const partner = demoPartner();
  const sample =
    partner && partnerChoices(partner).length
      ? button(
          'pairSample:' + partner,
          headshot(person(partner), 50) +
            `<span><b>Try with ${escapeText(displayName(person(partner)))}</b><small>Already joined · Pick a glowing icon to match</small></span>` +
            arrow(),
          { className: 'contactRow pairSample' }
        )
      : '';
  return sheet(
    'Tap Together',
    introCopy('Pick the same guy, send one Tap', 'He sees both profiles only if you both pick him.') +
      sample +
      '<h3 class="partnerTitle">Invite someone for an hour</h3>' +
      threads()
        .filter(canSuggest)
        .map((id) => trialRow(person(id), 'Send invite in chat', 'pairAsk:' + id))
        .join('')
  );
};
function pairInviteStatus(message) {
  if (message.inviteState === 'canceled') return 'Invitation canceled';
  if (message.inviteState === 'answered') return 'Invitation answered';
  if (message.invite + 3600000 <= Date.now()) return 'Invitation expired';
  return currentPair()?.invite === message.invite ? 'Waiting for a reply' : 'Invitation ended';
}
function endPair() {
  const pair = session.pair;
  if (pair.phase === 'invited' && pair.until > Date.now()) markPairResponse(pair, 'canceled');
  session.pair = {};
}
function markPairResponse(pair, state) {
  const item = session.threads[pair.partner]?.items.find((m) => m.invite === pair.invite);
  if (item) item.inviteState = state;
}
function pairInviteBubble(m, id) {
  const pair = currentPair();
  if (!pair || pair.partner !== id || pair.phase !== 'invited' || pair.invite !== m.invite)
    return m.inviteState === 'answered' ? '' : '<div class="date">' + pairInviteStatus(m) + '</div>';
  const name = displayName(person(id));
  return chatPrompt(
    'couple',
    'Tap Together · ' + name + '’s reply',
    'Tap together for one hour?',
    button('pairAccept', 'Yes') +
      button('pairDecline', 'No', { className: 'promptSkip' }) +
      button('pairEnd', 'Cancel invite', { className: 'promptSkip' })
  );
}
function pairCanPick(id) {
  const pair = currentPair();
  return (
    pair?.phase === 'linked' && canSuggest(id) && id !== pair.partner && !(pair.sent || []).includes(id)
  );
}
function pairProfileAction(p) {
  return pairCanPick(p.id)
    ? button(
        'pairPick:' + p.id,
        icon('couple', 18) + ' Pick with ' + escapeText(displayName(person(currentPair().partner))),
        { className: 'pickTogether' }
      )
    : '';
}
function pairBanner() {
  const pair = currentPair();
  if (!pair) return '';
  const mate = person(pair.partner);
  const inviting = pair.phase === 'invited',
    pending = pair.phase === 'picked';
  const remaining = Math.ceil((pair.until - Date.now()) / 60000);
  const reply =
    pair.lastReply &&
    canSuggest(pair.lastReply) &&
    session.threads[pair.lastReply]?.items.at(-1)?.source === 'pair'
      ? person(pair.lastReply)
      : null;
  const title = inviting ? 'Invite sent' : 'You + ' + displayName(mate) + ' · ' + remaining + 'm';
  const note = inviting
    ? 'View invitation in chat'
    : pending
      ? 'Checking for a match…'
      : reply
        ? 'Tap sent · Open ' + (reply.name ? reply.name + '’s' : 'his') + ' reply →'
        : pair.samplePicks
          ? pair.samplePicks.some((id) => pairCanPick(id) && gridPeople().some((p) => p.id === id))
            ? 'Pick a glowing icon to send a Tap together.'
            : 'No more shared picks in this view.'
          : 'Pick a guy. Only mutual picks send a Tap.';
  const openId = !pending && reply ? reply.id : mate.id;
  return `<div class="pairBar">${button('chat:' + openId, headshot(mate, 35) + '<span><b>' + escapeText(title) + '</b><small>' + escapeText(note) + '</small></span>', { className: reply && !pending ? 'pairReply' : '' })}${button(pending ? 'pairUndo' : 'pairEnd', pending ? 'Undo' : inviting ? 'Cancel' : 'End', { className: 'gold' })}</div>`;
}
function pairTile(id) {
  const pair = currentPair();
  if (!pair || pair.phase === 'invited') return '';
  if (pair.target === id)
    return '<span class="jointMark checking" aria-label="Checking for a match">•••</span>';
  if (pair.sent?.includes(id))
    return button('chat:' + id, icon('superFlame', 28, 'jointFire'), {
      className: 'jointMark picked',
      label: 'Joint Tap sent · Open chat',
    });
  if (!pairCanPick(id)) return '';
  const demoPick = pair.samplePicks?.includes(id);
  return button('pairPick:' + id, icon('couple', 19), {
    className: 'jointMark' + (demoPick ? ' partnerChoice' : ''),
    label: (demoPick ? 'Send a joint Tap to ' : 'Pick together · ') + displayName(person(id)),
  });
}
// Rotate both sides of a successful joint Tap, including after ending a link.
// Counting saved joint events keeps the sequence stable across relaunches.
const jointOpeners = [
  'ok which one of you spotted me first? 👀',
  'both of you? suddenly my evening just got interesting',
  'so who’s the troublemaker and who’s pretending he isn’t?',
  'two cute guys and one tap. efficient 😏',
  'hey you two. are we talking drinks or skipping straight to dessert?',
  'i had a good opening line for one of you. give me a sec',
  'you both have excellent taste obviously',
  'wait i was literally just looking at you guys',
  'if i flirt with you both does that count as multitasking?',
  'ok, you have my attention. what’s the plan?',
  'which one of you is buying the first round? i’ve got the second',
  'three’s my lucky number 😉',
];
function jointMessages(name) {
  const index = session.events.filter((e) => e.kind === 'joint').length - 1;
  const confirmations = [
    `We both picked ${name}. Tap sent 🔥`,
    `Knew you’d pick ${name} too 😏`,
    `${name} got our Tap. You’re starting the conversation this time.`,
    `Same taste again. We tapped ${name} together.`,
    `We matched on ${name} 👀`,
  ];
  return [confirmations[index % confirmations.length], jointOpeners[index % jointOpeners.length]];
}
function settlePair() {
  const pair = currentPair();
  if (pair?.phase !== 'picked') return;
  if (Date.now() < pair.due) return setTimeout(settlePair, pair.due - Date.now() + 20);
  const { partner, target } = pair;
  if (pair.sent.includes(target)) return;
  // The guided scene has preset picks. A manual invite demonstrates both outcomes.
  const mutual = pair.samplePicks ? pair.samplePicks.includes(target) : pair.picks++ % 2 === 0;
  pair.phase = 'linked';
  delete pair.target;
  delete pair.due;
  const respond = settings().autoReply !== false;
  if (mutual) {
    pair.sent.push(target);
    event('joint', target, { partner });
  }
  if (mutual && respond) {
    pair.lastReply = target;
    for (const id of [partner, target]) {
      if (route.page !== 'chat' || route.id !== id) thread(id).unread = (thread(id).unread || 0) + 1;
    }
    const [confirmation, opener] = jointMessages(displayName(person(target)));
    appendMessage(partner, partner, confirmation, { source: 'pair' });
    appendMessage(target, target, opener, { source: 'pair' });
  }
  save();
  refreshAfterActivity(['browse', 'inbox', 'profile', 'chat', 'reconnect'].includes(route.page));
  if (!modal)
    toast(
      !mutual
        ? 'No shared pick this time. Nothing sent.'
        : respond
          ? 'Joint Tap sent · New reply in Inbox'
          : 'Joint Tap sent'
    );
}
Object.assign(actions, {
  pair: () => openPair(),
  pairSample: ([id]) => {
    if (
      !experimentOn('pair') ||
      modal?.kind !== 'pairChoose' ||
      currentPair() ||
      !id ||
      id !== demoPartner()
    )
      return;
    const samplePicks = partnerChoices(id);
    if (!samplePicks.length) return toast('No picks with these filters');
    const invite = Date.now();
    session.pair = {
      partner: id,
      phase: 'linked',
      invite,
      until: invite + 3600000,
      picks: 0,
      sent: [],
      samplePicks,
    };
    home();
  },
  pairInvite: ([id]) => openPair(id),
  pairAsk: ([id]) => {
    if (!experimentOn('pair') || currentPair() || !canSuggest(id) || !session.threads[id]?.items.length)
      return;
    const invite = Date.now();
    session.pair = {
      partner: id,
      phase: 'invited',
      invite,
      until: invite + 3600000,
      picks: 0,
      sent: [],
    };
    appendMessage(
      id,
      'me',
      'Tap Together? For the next hour, we’ll send one Tap if we both pick the same guy.',
      { source: 'pair', invite }
    );
    if (route.page === 'chat' && route.id === id) render();
    else openChat(id);
  },
  pairAccept: () => {
    const pair = currentPair();
    if (pair?.phase !== 'invited' || route.id !== pair.partner) return;
    markPairResponse(pair, 'answered');
    pair.phase = 'linked';
    pair.until = Date.now() + 3600000;
    appendMessage(pair.partner, pair.partner, 'Yes, let’s see who we both like 👀', { source: 'pair' });
    home();
  },
  pairDecline: () => {
    const pair = currentPair();
    if (pair?.phase !== 'invited' || route.id !== pair.partner) return;
    markPairResponse(pair, 'answered');
    session.pair = {};
    appendMessage(pair.partner, pair.partner, 'Not tonight. Rain check?', { source: 'pair' });
    render();
  },
  pairPick: ([id]) => {
    if (!pairCanPick(id)) return;
    const pair = currentPair();
    pair.phase = 'picked';
    pair.target = id;
    pair.due = Date.now() + 3200;
    save();
    if (route.page === 'browse') render();
    else home();
    settlePair();
  },
  pairUndo: () => {
    const pair = currentPair();
    if (pair?.phase !== 'picked') return;
    pair.phase = 'linked';
    delete pair.target;
    delete pair.due;
    commit();
  },
  pairEnd: () => {
    const invited = session.pair.phase === 'invited';
    endPair();
    commit();
    toast(invited ? 'Invitation canceled' : 'Link ended');
  },
});
