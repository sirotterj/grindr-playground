const { run } = require('./harness.cjs');
function testExperiments() {
  assert.equal(neighborhoodTime(new Date('2026-01-02T04:45:00Z')).day, '2026-01-01');
  assert.equal(neighborhoodTime(new Date('2026-07-01T04:15:00Z')).hour, 0);
  const inspect = () => {
    const text = dialogs[modal.kind]();
    assert.ok(!/undefined|NaN|\[object Object\]/.test(text), modal.kind);
    return text;
  };
  const finish = (id) => {
    const t = thread(id);
    t.replyDue = 1;
    finishReply(id);
    return t.items.at(-1);
  };
  const play = (id) => {
    home();
    actions.experiments();
    actions.try([id]);
    assert.equal(experimentOn(id), true);
  };
  actions.experiments();
  const menu = inspect();
  assert.ok(menu.includes('Ski Hacker House'));
  assert.deepEqual(
    experimentGroups.filter((g) => g.number).map((g) => g.number),
    ['01', '02', '03']
  );
  assert.deepEqual(
    experimentGroups[0].ideas.map(({ id }) => id),
    ['heat', 'reverse', 'same']
  );
  assert.equal(experimentGroups.filter((g) => g.number).flatMap((g) => g.ideas).length, 7);
  assert.doesNotMatch(menu, /Easter egg|cameos|Demo options/);
  assert.equal(person('alex').name, 'George');
  assert.equal(person('dan').name, '');
  for (const { id } of experiments) {
    assert.equal(menu.split('data-do="experiment:' + id + '"').length, 2);
    assert.equal(menu.split('data-do="try:' + id + '"').length, 2);
  }
  assert.equal(experimentCount(), 0);
  play('wingman');
  assert.ok(!menu.includes('Join Us'));
  assert.equal(modal.kind, 'ask');
  const snapshots = new Set();
  for (const [id, sample] of Object.entries(window.SEED.threads)) {
    snapshots.add(conversationRecap(id, thread(id)));
    if (!sample.hint) continue;
    assert.ok(chatSuggestion(id).includes(escapeText(sample.hint)), id);
    openChat(id);
    sendMessage(sample.hint, { source: 'hint' });
    assert.equal(finish(id).text, sample.comeback, id);
    assert.ok(conversationRecap(id, thread(id)).includes(sample.comeback));
  }
  assert.equal(snapshots.size, 18);
  openChat('milo');
  sendMessage('just friends');
  finish('milo');
  assert.match(chatSuggestion('milo'), /catch-up/);
  sendMessage('stop');
  finish('milo');
  assert.equal(chatSuggestion('milo'), '');
  resetDemo();
  play('wingman');
  const homeArea = settings().location;
  actions.askExample(['0']);
  assert.equal(modal.message, 'hi');
  assert.equal(modal.name, "Hell's Kitchen");
  assert.equal(modal.selected.length, 3);
  assert.ok(modal.people.every(({ p }) => p.tribes.some((t) => me().into.includes(t)) && visible(p.id)));
  const targets = [...modal.selected];
  assert.ok(targets.every((id) => !session.threads[id]));
  actions.wingSend();
  actions.wingSend();
  assert.equal(route.page, 'inbox');
  assert.equal(settings().location, homeArea);
  for (const id of targets) {
    assert.ok(threads().includes(id));
    assert.equal(thread(id).items.length, 1);
    assert.equal(thread(id).items[0].agent, true);
    assert.equal(thread(id).items[0].text, 'hi');
    finish(id);
    assert.ok(chatSuggestion(id));
  }
  resetDemo();
  play('wingman');
  const original = JSON.stringify(session.threads);
  for (let i = 0; i < scenes.length; i++) {
    actions.scene([i]);
    assert.equal(route.step, 0);
    assert.ok(pages.agentDemo().includes(scenes[i].title));
    actions.scenePause();
    assert.equal(route.paused, true);
    actions.sceneStep();
    assert.equal(route.step, 1);
    assert.ok(pages.agentDemo().includes('On your behalf'));
    actions.sceneFinish();
    assert.ok(pages.agentDemo().includes(scenes[i].result));
    actions.sceneReply();
    assert.ok(pages.agentDemo().includes(scenes[i].answer));
    actions.sceneReplay();
    assert.equal(route.step, 0);
  }
  actions.sceneSkip();
  assert.equal(JSON.stringify(session.threads), original);

  play('same');
  assert.equal(route.page, 'inbox');
  assert.equal(modal, null);
  const ordered = threads();
  const markers = () => Array.from(pages.inbox().matchAll(/data-do="same:([^"]+)"/g), (m) => m[1]);
  const rendered = () => Array.from(pages.inbox().matchAll(/data-do="chat:([^"]+)"/g), (m) => m[1]);
  assert.deepEqual(markers(), ordered.filter(samePageEligible).slice(0, 3));
  assert.deepEqual(rendered().slice(0, 3), markers());
  assert.equal(new Set(rendered()).size, ordered.length);
  assert.equal(rendered().length, ordered.length);
  actions.expandSame();
  assert.deepEqual(markers(), ordered.filter(samePageEligible));
  route.filters = { online: true };
  assert.deepEqual(markers(), threads(route.filters).filter(samePageEligible));
  route.filters = { unread: true, distance: true };
  assert.ok(rendered().every((id) => thread(id).unread));
  assert.ok(markers().every((id) => thread(id).unread && samePageEligible(id)));
  route.filters = {};
  setExperiment('same', false);
  assert.deepEqual(rendered(), ordered);
  assert.ok(!markers().length);
  assert.equal(JSON.stringify(session.threads), original);
  setExperiment('same', true);
  for (const id of [
    ...threads().slice(0, 3),
    ...gridPeople()
      .slice(0, 3)
      .map((p) => p.id),
    ...list({ position: ['Top'] })
      .slice(0, 3)
      .map((p) => p.id),
  ])
    assert.ok(samePageEligible(id), id);
  for (const { key } of intentions) {
    actions.same(['milo']);
    actions.sameToggle([key]);
    actions.sameSave();
    assert.deepEqual(
      currentIntentions('milo').map((i) => i.key),
      [key]
    );
    assert.ok(pages.inbox().includes('sameMatch:milo'));
    assert.ok(pages.chat().includes('It’s a match'));
    assert.ok(!pages.profile().includes('It’s a match'));
    openSame('milo');
    actions.sameClear();
  }
  settings().demoMatch = false;
  actions.same(['milo']);
  assert.equal(modal.id, 'milo');
  actions.sameToggle(['friends']);
  actions.sameSave();
  assert.equal(modal, null);
  assert.equal(sameResult('milo'), '');
  openSame('milo');
  actions.sameToggle(['date']);
  actions.sameSave();
  assert.ok(sameResult('milo').includes('actual date'));
  assert.ok(!sameResult('milo').includes('friends'));
  assert.equal(JSON.stringify(thread('milo').items), JSON.stringify(JSON.parse(original).milo.items));
  actions.sameMessage(['date']);
  actions.sameMessage(['date']);
  assert.equal(route.id, 'milo');
  sendMessage(route.draft);
  assert.match(finish('milo').text, /Dinner/);
  assert.equal(sameResult('milo'), '');
  assert.match(sameProfile('milo'), /Go on a date/);
  assert.doesNotMatch(sameProfile('milo'), /friends/);
  assert.equal(sameProfile('alex'), '');
  for (const mode of ['typed', 'edited', 'attachment']) {
    openSame('milo');
    actions.sameSave();
    assert.ok(sameResult('milo'));
    assert.equal(sameProfile('milo'), '');
    if (mode === 'edited') actions.sameMessage(['date']);
    sendMessage(' ');
    assert.ok(sameResult('milo'));
    if (mode === 'attachment') sendMessage('Photo', { image: me().photos[0] });
    else sendMessage('Still thinking about that drink');
    assert.equal(sameResult('milo'), '');
    assert.equal(samePageShortcut('milo'), '');
    finish('milo');
    assert.match(sameProfile('milo'), /Go on a date/);
    assert.ok(!pages.inbox().includes('sameMatch:milo'));
  }
  // A message sent from an older installation must also retire the prompt.
  delete session.trials.answers.milo.state;
  assert.equal(samePageState('milo'), 'sent');
  setExperiment('same', false);
  assert.equal(sameProfile('milo'), '');
  setExperiment('same', true);
  assert.match(sameProfile('milo'), /Go on a date/);
  openSame('milo');
  actions.sameSave();
  actions.sameDismiss();
  sendMessage('Hey');
  assert.equal(sameProfile('milo'), '');
  finish('milo');
  openSame('milo');
  actions.sameSave();
  sendMessage('Hey');
  finish('milo');
  session.trials.answers.milo.until = 1;
  assert.equal(sameProfile('milo'), '');
  openSame('milo');
  actions.sameClear();
  assert.equal(session.trials.answers.milo, undefined);
  openSame('joel');
  assert.equal(modal, null);
  thread('joel').items = Array.from({ length: 8 }, () => ({ from: 'me', text: 'hey' }));
  assert.ok(!samePageEligible('joel'));
  for (const m of thread('joel').items.slice(-3)) m.from = 'joel';
  assert.ok(samePageEligible('joel'));
  openSame('joel');
  for (const i of intentions) actions.sameToggle([i.key]);
  actions.sameSave();
  assert.equal(sameResult('joel'), '');
  session.trials.answers.joel.until = 1;
  openSame('joel');
  assert.equal(modal.selected.length, 0);
  play('later');
  assert.ok(modal.editing && inspect().includes('When are you free?'));
  assert.ok(!inspect().includes('laterDraft'));
  assert.deepEqual(modal.free, {});
  actions.laterTime(['2']);
  assert.deepEqual(session.trials.free, {});
  actions.laterSave();
  assert.ok(!modal.editing);
  actions.laterPick(['milo']);
  assert.ok(inspect().includes('tomorrow'));
  for (const { p, times } of laterOptions()) {
    for (const plan of times) {
      const draft = laterDraft(p.id, plan);
      assert.match(draft, /tomorrow/i);
      assert.ok(draft.includes(timeLabel(plan.start)));
      assert.doesNotMatch(draft, /kiss|drink|coffee|volleyball|dog|Otis|gelato|jacket|tickets/i);
    }
  }
  assert.ok(inspect().includes('Milo'));
  assert.ok(!inspect().includes('Nico'));
  assert.equal(modal.id, 'milo');
  actions.laterSend();
  assert.equal(thread('milo').items.at(-1).agent, true);
  assert.match(finish('milo').text, /7 PM/);
  assert.ok(pages.chat().includes('gAI · On your behalf'));
  openLater('nico');
  assert.ok(modal.editing);
  actions.laterSave();
  assert.ok(inspect().includes('No shared time'));
  openLater('milo');
  assert.ok(modal.editing);
  actions.laterSave();
  actions.laterEdit();
  assert.ok(modal.editing);
  actions.laterSave();
  session.trials.free = {};
  actions.laterSend();
  assert.equal(modal.title, 'Time changed');
  play('trip');
  actions.tripCity(['2']);
  actions.tripInterest(['7']);
  assert.deepEqual(modal.draft.interests, ['Art', 'Bar']);
  modal.draft.note = 'Free after dinner & happy to explore';
  actions.tripSave();
  assert.equal(modal.kind, 'tripMatches');
  assert.ok(inspect().includes('Rafa'));
  actions.tripPick(['rafa']);
  assert.ok(inspect().includes('Free after dinner &amp;'));
  const before = thread('rafa').items.length;
  actions.tripSend();
  assert.equal(route.id, 'rafa');
  assert.match(finish('rafa').text, /gallery/);
  assert.ok(tripPrompt('rafa').includes('Only you'));
  actions.showSpots();
  assert.equal((tripPrompt('rafa').match(/useSpot:/g) || []).length, 3);
  actions.useSpot(['0']);
  assert.equal(thread('rafa').items.length, before + 2);
  assert.ok(route.draft.includes('How about'));
  sendMessage(route.draft);
  finish('rafa');
  assert.equal(tripPrompt('rafa'), '');
  openMatches();
  actions.tripPick(['rafa']);
  assert.equal(modal.selected.length, 0);
  const batch = modal.choices.filter((c) => !alreadyIntroduced(c)).slice(0, 2);
  for (const c of batch) actions.tripPick([c.id]);
  actions.tripSend();
  actions.tripSend();
  assert.equal(route.page, 'inbox');
  for (const c of batch) {
    assert.ok(threads().slice(0, 3).includes(c.id));
    assert.equal(thread(c.id).items.at(-1).trip.city, 'Mexico City');
    finish(c.id);
  }
  openTrip();
  modal.draft.city = 'Unlisted';
  actions.tripSave();
  assert.ok(inspect().includes('No matches'));
  openTrip();
  actions.tripOpt();
  actions.tripSave();
  assert.equal(modal, null);
  openTrip();
  actions.tripRemove();
  assert.equal(me().trip, '');
  for (const city of session.trials.cities) {
    for (const interest of session.trials.interests) {
      const t = { city, interest, start: shiftDate(1), end: shiftDate(8), introductions: true };
      const candidates = matchingVisits(t);
      assert.ok(candidates.length > 0, city + ' ' + interest);
      for (const { p, day } of candidates) {
        assert.ok(visible(p.id) && p.trial.traveler.days.includes(weekday(day)));
        assert.ok(day >= t.start && day <= t.end && p.trial.traveler.optIn);
        assert.equal(p.trial.traveler.activity, interest);
        assert.equal(p.trial.traveler.city, city);
        const spots = nearbySpots(p.id, { city, interest });
        assert.equal(spots.length, 3, city + ' ' + interest);
        assert.equal(new Set(spots.map((s) => s.name)).size, 3);
        assert.ok(
          spots[0].meters <= spots[1].meters &&
            spots[1].meters <= spots[2].meters &&
            spots[2].meters < 5000
        );
      }
    }
  }
  play('reverse');
  const results = gridPeople();
  assert.ok(results.length > 5 && results.length < available().length);
  for (const p of results) {
    assert.ok(p.trial.open && typeOverlap(p).length);
    assert.ok(reverseReason(p).includes('fitDetails') && reverseReason(p).includes(typeOverlap(p)[0]));
  }
  session.filters.position = ['Top'];
  const tops = gridPeople();
  assert.ok(tops.length >= 18 && tops.every((p) => p.position === 'Top' && fitsTheirType(p)));
  assert.equal(new Set(tops.map((p) => p.photos[0])).size, tops.length);
  assert.ok(tops.every((p) => p.photos.length >= 2));
  delete session.filters.position;
  session.filters.online = true;
  assert.ok(gridPeople().every((p) => p.online && fitsTheirType(p)));
  delete session.filters.online;
  me().showAge = false;
  assert.deepEqual(gridPeople(), []);
  me().showAge = true;
  me().showTribes = false;
  assert.deepEqual(gridPeople(), []);
  me().showTribes = true;
  actions.reverse();
  assert.equal(gridPeople().length, available().length);
  play('pair');
  assert.match(inspect(), /pairSample:milo/);
  actions.pairSample(['milo']);
  assert.equal(route.page, 'browse');
  assert.equal(currentPair().samplePicks.length, 3);
  const [mutual] = currentPair().samplePicks;
  assert.ok(pairTile(mutual).includes('partnerChoice'));
  assert.equal(session.events.filter((e) => e.kind === 'joint').length, 0);
  actions.pairPick([mutual]);
  actions.pairUndo();
  assert.equal(session.events.filter((e) => e.kind === 'joint').length, 0);
  actions.pairPick([mutual]);
  session.pair.due = 1;
  settlePair();
  settlePair();
  assert.equal(session.events.filter((e) => e.kind === 'joint').length, 1);
  assert.ok(pairBanner().includes('chat:' + mutual));
  assert.ok(!pairCanPick(mutual));
  assert.ok(tapButton(mutual).includes('superFlame'));
  assert.ok(pairTile(mutual).includes('superFlame'));
  const replies = new Set([thread(mutual).items.at(-1).text]);
  const partnerReplies = new Set([thread('milo').items.at(-1).text]);
  for (const id of currentPair().samplePicks.slice(1)) {
    assert.ok(!tapButton(id).includes('superFlame'));
    actions.pairPick([id]);
    session.pair.due = 1;
    settlePair();
    replies.add(thread(id).items.at(-1).text);
    partnerReplies.add(thread('milo').items.at(-1).text);
  }
  assert.equal(replies.size, 3);
  assert.equal(partnerReplies.size, 3);
  assert.equal(new Set(jointOpeners).size, 12);
  actions.pairEnd();
  resetDemo();
  play('pair');
  inspect();
  actions.pairAsk(['milo']);
  assert.ok(pages.chat().includes('pairAccept'));
  actions.pairDecline();
  assert.equal(currentPair(), null);
  actions.pairAsk(['milo']);
  assert.equal(currentPair().phase, 'invited');
  actions.pairAccept();
  assert.equal(route.page, 'browse');
  actions.pairPick(['milo']);
  assert.equal(currentPair().phase, 'linked');
  actions.pairPick(['alex']);
  actions.pairUndo();
  assert.equal(currentPair().phase, 'linked');
  actions.pairPick(['alex']);
  session.pair.due = 1;
  settlePair();
  settlePair();
  assert.equal(session.events.filter((e) => e.kind === 'joint').length, 1);
  assert.equal(thread('alex').items.at(-1).source, 'pair');
  assert.ok(!pairCanPick('alex'));
  restrict('milo', 'hidden');
  assert.equal(currentPair(), null);
  restrict('milo', null);
  actions.pairAsk(['milo']);
  session.pair.until = 1;
  assert.equal(currentPair(), null);
  actions.pairEnd();
  setExperiment('heat', true);
  assert.equal(heatIds().length, 5);
  restrict('milo', 'blocked');
  assert.equal(heatIds().length, 4);
  assert.ok(!laterOptions().some((t) => t.p.id === 'milo'));
  settings().personalize = false;
  assert.equal(matchingVisits({ introductions: true }).length, 0);
  assert.ok(pages.reconnect().includes('Personalization is off'));
  assert.ok(pages.discover().includes('Personalization is off'));
  const threadsCopy = JSON.stringify(session.threads);
  actions.baseline();
  assert.equal(experimentCount(), 0);
  assert.equal(JSON.stringify(session.threads), threadsCopy);
  const v1 = clone(window.SEED);
  delete v1.trials;
  delete v1.scenarioRev;
  v1.flags = { heat: true };
  for (const p of v1.people) delete p.trial;
  delete v1.conversationRev;
  v1.flags.join = true;
  v1.threads.milo = { items: [{ from: 'me', text: 'keep this' }], pendingStart: 0 };
  const migrated = migrateSession(v1, window.SEED);
  migrateSession(migrated, window.SEED);
  assert.equal(migrated.threads.milo.items.length, 1 + window.SEED.threads.milo.introCount);
  assert.equal(migrated.threads.milo.items.at(-1).text, 'keep this');
  assert.equal(migrated.threads.milo.pendingStart, window.SEED.threads.milo.introCount);
  assert.equal(migrated.flags.join, undefined);
  assert.equal(migrated.flags.heat, true);
  assert.ok(migrated.people.every((p) => p.trial));
  console.log(
    'Passed 3 standalone agent scripts, private and mutual answers, stale availability, 48 travel scenarios, grid intersections, pair consent, opt-out and migration.'
  );
}
run(testExperiments);
