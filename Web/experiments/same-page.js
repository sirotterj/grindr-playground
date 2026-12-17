'use strict';
const intentions = [
  {
    key: 'again',
    title: 'Hook up again',
    note: 'One more time, no expectations.',
    message: 'Round two? 😉',
  },
  {
    key: 'date',
    title: 'Go on a date',
    note: 'Make the next one a date.',
    message: 'How about an actual date this time?',
  },
  {
    key: 'friends',
    title: 'Be friends',
    note: 'Keep it platonic.',
    message: 'Want to hang as friends this weekend?',
  },
  {
    key: 'regular',
    title: 'Keep it regular',
    note: 'Something casual, more than once.',
    message: 'Want to make this a regular thing?',
  },
];
function samePageEligible(id) {
  const items = session.threads[id]?.items;
  if (!canSuggest(id) || !items || items.length < 8) return false;
  const sent = items.filter((m) => m.from === 'me').length;
  return sent >= 3 && items.length - sent >= 3;
}
function samePageShortcut(id) {
  if (!experimentOn('same') || !samePageEligible(id) || ['pending', 'sent'].includes(samePageState(id)))
    return '';
  return (
    '<div class="trialChat sameShortcut">' +
    button('same:' + id, icon('chatHeart', 15) + ' Same Page') +
    '</div>'
  );
}
function openSame(id) {
  if (!experimentOn('same') || !samePageEligible(id)) return;
  if (route.page !== 'chat' || route.id !== id) openChat(id);
  const saved = session.trials.answers[id];
  const selected =
    saved?.until > Date.now()
      ? saved.values.filter((key) => allowedIntentions(id).some((i) => i.key === key))
      : [];
  show('same', { id, selected });
}
function allowedIntentions(id) {
  return session.threads[id]?.simulation?.friends
    ? intentions.filter((i) => i.key === 'friends')
    : intentions;
}
// Freeze the fictional partner's answer on save. Changing demo controls
// never changes a result that someone has already seen.
function partnerPicks(id, selected) {
  const scripted = person(id).trial.same;
  const mutual = selected.filter((key) => scripted.includes(key));
  if (mutual.length || !settings().demoMatch) return mutual;
  return selected.slice(0, 1);
}
function currentIntentions(id) {
  const saved = session.trials.answers[id];
  if (!experimentOn('same') || !(saved?.until > Date.now()) || !samePageEligible(id)) return [];
  const picks = saved.mutual ?? person(id).trial.same;
  return allowedIntentions(id).filter(({ key }) => saved.values.includes(key) && picks.includes(key));
}
function samePageState(id) {
  if (!currentIntentions(id).length) return '';
  const saved = session.trials.answers[id];
  if (saved.state) return saved.state;
  // Older saves only marked suggested messages as used. Honor typed replies, too.
  if (thread(id).items.some((m) => m.from === 'me' && m.at >= saved.at)) return 'sent';
  return saved.used ? 'dismissed' : 'pending';
}
function sameProfile(id) {
  if (samePageState(id) !== 'sent') return '';
  const shared = currentIntentions(id)
    .map((i) => i.title)
    .join(' · ');
  return button(
    'same:' + id,
    icon('chatHeart', 23) +
      '<span><b>Same Page</b><small>' +
      escapeText(shared) +
      '</small></span>' +
      icon('lock', 15) +
      arrow(),
    { className: 'sameProfile', label: 'Same Page · ' + shared + ' · Private to you two · Edit picks' }
  );
}
function sameResult(id) {
  if (samePageState(id) !== 'pending') return '';
  const shared = currentIntentions(id);
  return chatPrompt(
    'chatHeart',
    'Same Page · It’s a match',
    'You both want to ' + shared.map((i) => i.title.toLowerCase()).join(' and ') + '.',
    shared.map((i) => button('sameMessage:' + i.key, escapeText(i.message))).join('') +
      button('same:' + id, 'Edit picks', { className: 'promptSkip' }) +
      button('sameDismiss', 'Dismiss', { className: 'promptSkip' })
  );
}
dialogs.same = () => {
  const { id, selected } = modal;
  const rows = allowedIntentions(id)
    .map((opt) =>
      button(
        'sameToggle:' + opt.key,
        `<span><b>${opt.title}</b><small>${opt.note}</small></span>${choose(selected.includes(opt.key))}`,
        { className: 'intentRow' + (selected.includes(opt.key) ? ' picked' : '') }
      )
    )
    .join('');
  return sheet(
    'Same Page',
    `<div class="twinHeads">${headshot(me(), 66)}${headshot(person(id), 66)}</div>` +
      introCopy(
        'What would you like next?',
        'Only you two see a match. After you send a message, it stays on his profile for up to 7 days.'
      ) +
      `<div class="intentList">${rows}</div>`,
    selected.length
      ? actionButton('sameSave', 'Save my picks')
      : '<button class="cta" disabled>Pick one or more</button>',
    close(),
    session.trials.answers[id] ? button('sameClear', 'Clear', { className: 'gold' }) : '',
    'intentionSheet'
  );
};
Object.assign(actions, {
  same: ([id]) => openSame(id),
  sameToggle: ([key]) => {
    if (!allowedIntentions(modal.id).some((i) => i.key === key)) return;
    flip(modal.selected, key, 4);
    refreshSheet();
  },
  sameSave: () => {
    const { id, selected } = modal;
    if (!experimentOn('same') || !samePageEligible(id)) return;
    const values = selected.filter((key) => allowedIntentions(id).some((i) => i.key === key));
    if (!values.length) return;
    session.trials.answers[id] = {
      at: Date.now(),
      values,
      mutual: partnerPicks(id, values),
      state: 'pending',
      until: Date.now() + 7 * 86400000,
    };
    const shared = currentIntentions(id);
    if (shared.length) thread(id).updated = Date.now();
    commit();
    if (!shared.length) toast('Saved privately · Only mutual picks appear here');
  },
  sameClear: () => {
    delete session.trials.answers[modal.id];
    commit();
    toast('Picks cleared');
  },
  sameDismiss: () => {
    const saved = session.trials.answers[route.id];
    if (saved) saved.state = 'dismissed';
    if (route.suggestion?.extra.source === 'same') {
      delete route.suggestion;
      rememberDraft();
    }
    commit();
  },
  sameMessage: ([key]) => {
    const id = route.id;
    const choice = currentIntentions(id).find((i) => i.key === key);
    if (!choice) return render();
    setChatDraft(choice.message, { source: 'same', choice: key });
  },
});
