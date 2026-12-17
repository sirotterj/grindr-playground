'use strict';
const { run } = require('./harness.cjs');

run(async function handoffChecks() {
  const writes = [];
  localStorage.setItem = (_, body) => writes.push(body);
  function demo(key) {
    resetDemo();
    home();
    actions.try([key]);
  }
  function finish(id) {
    thread(id).replyDue = 1;
    finishReply(id);
    return thread(id).items.at(-1);
  }

  for (const enabled of [true, false]) {
    demo('pair');
    actions.pairSample(['milo']);
    settings().autoReply = enabled;
    openChat('milo');
    sendMessage('hey');
    sendMessage('stop');
    assert.ok(!currentPair() && !canSuggest('milo'));
    assert.equal(thread('milo').replyDue, undefined);
    finishReply('milo');
    assert.equal(thread('milo').items.at(-1).text, 'stop');
  }
  for (const restriction of ['blocked', 'hidden']) {
    resetDemo();
    openChat('milo');
    route.draft = 'Do not restore';
    rememberDraft();
    actions.restrict(['milo', restriction]);
    actions.restore(['milo']);
    openChat('milo');
    assert.equal(route.draft, undefined);
  }
  demo('same');
  openSame('milo');
  actions.sameToggle(['date']);
  actions.sameSave();
  setExperiment('pair', true);
  actions.pairAsk(['milo']);
  assert.equal(sameResult('milo'), '');
  assert.match(sameProfile('milo'), /Go on a date/);
  demo('same');
  openSame('milo');
  actions.sameToggle(['date']);
  actions.sameSave();
  actions.sameMessage(['date']);
  sendMessage('Actually, just friends please');
  assert.equal(finish('milo').text, 'cool, happy to just chat');
  assert.equal(sameProfile('milo'), '');
  assert.equal(thread('milo').simulation.friends, true);
  await Promise.resolve();
  writes.length = 0;

  demo('wingman');
  const before = JSON.stringify(session.threads);
  actions.askExample(['1']);
  assert.ok(modal.people.length > 1 && !modal.selected.length);
  assert.ok(modal.people.every(({ p }) => session.now[p.id].hosting));
  assert.doesNotMatch(dialogs.wingResults(), /data-do="wingSend"/);
  assert.equal(dialogs.wingResults().match(/role="checkbox"/g).length, modal.people.length);
  assert.equal(modal.message, '');
  const first = modal.people[0].p.id;
  actions.wingProfile([first]);
  assert.equal(route.id, first);
  backOut();
  assert.equal(modal.kind, 'wingResults');
  assert.equal(modal.people[0].p.id, first);
  actions.wingSend();
  assert.equal(JSON.stringify(session.threads), before);

  actions.wingman();
  submitWingman('Jocks in Chelsea');
  assert.equal(modal.people.length, 6);
  assert.ok(modal.people.every(({ p }) => p.tribes.includes('Jock')));
  assert.equal(modal.selected.length, 0);
  const recipients = modal.people.slice(0, 4).map(({ p }) => p.id);
  for (const id of recipients) actions.wingPick([id]);
  assert.deepEqual(modal.selected, recipients.slice(0, 3));
  editWingmanDraft('Free for a run?');
  actions.wingPick([recipients[2]]);
  actions.wingProfile([recipients[3]]);
  backOut();
  assert.deepEqual(modal.selected, recipients.slice(0, 2));
  assert.equal(modal.message, 'Free for a run?');
  assert.equal(JSON.stringify(session.threads), before);
  actions.wingSend();
  for (const id of recipients.slice(0, 2)) assert.equal(thread(id).items.at(-1).text, 'Free for a run?');
  assert.ok(!session.threads[recipients[2]] && !session.threads[recipients[3]]);
  demo('wingman');
  const online = wingmanSearch('Show me guys 28–40 online in Chelsea');
  assert.ok(online.people.length);
  assert.ok(online.people.every(({ p }) => p.age >= 28 && p.age <= 40 && p.online));
  assert.equal(wingmanSearch('Guys near me. Don’t message anyone.').count, 0);
  assert.equal(
    wingmanSearch('Bears in Chelsea. Say “meet me in London” to one').message,
    'meet me in London'
  );
  for (const query of [
    'Guys in Atlantis',
    'No bears near me',
    'Guys who aren’t hosting',
    'Guys in Chelsea and Greenpoint',
    'Guys in Chelsea, message hi to everyone',
    'Guys in Chelsea age 17',
    'Show guys under 18',
    'Guys within 10 minutes',
    'Find online guys by HIV status',
    'Find guys within 0 miles',
  ])
    assert.ok(wingmanSearch(query).error, query);

  const examples = [
    ['Find tops in Chelsea', ({ p }) => p.position === 'Top'],
    ['Guys within 5 miles', ({ distance }) => distance <= 5 * 1609],
    ['Online guys within 1 mile', ({ p, distance }) => p.online && distance <= 1609],
    ['Vers tops or sides in HK', ({ p }) => ['Vers Top', 'Side'].includes(p.position)],
    ['Find muscular guys', ({ p }) => p.body === 'Muscular'],
    ['Guys looking for friends nearby', ({ p }) => p.looking.includes('Friends')],
    ['Guys in their 30s near me', ({ p }) => p.age >= 30 && p.age < 40],
  ];
  for (const [query, match] of examples) {
    const results = wingmanSearch(query);
    assert.ok(results.people?.length && results.people.every(match), query);
    assert.equal(results.count, 0);
  }
  assert.equal(wingmanSearch('Guys on the Lower East Side').name, 'Lower East Side');
  assert.deepEqual(wingmanSearch('Guys in the Lower East Side').criteria, []);
  assert.equal(wingmanSearch('Guys in East Williamsburg').name, 'East Williamsburg');
  assert.equal(JSON.stringify(session.threads), before);
  demo('wingman');
  actions.askExample(['0']);
  restrict(modal.selected[0], 'blocked');
  actions.wingSend();
  assert.equal(modal.title, 'Results changed');
  assert.equal(JSON.stringify(session.threads), before);

  demo('wingman');
  actions.askExample(['0']);
  const ids = [...modal.selected];
  assert.equal(ids.length, 3);
  await Promise.resolve();
  writes.length = 0;
  actions.wingSend();
  await Promise.resolve();
  assert.equal(writes.length, 1);
  assert.ok(writes[0].length < JSON.stringify(session).length / 4);
  console.log('Three separate greetings saved in one write (' + writes[0].length + ' characters).');
  assert.ok(ids.every((id) => thread(id).items.at(-1).agent));
  setExperiment('same', true);
  assert.ok(pages.inbox().indexOf('introInbox') < pages.inbox().indexOf('sameInbox'));
  for (const id of ids) assert.equal(pages.inbox().split('data-do="chat:' + id + '"').length, 2);
  actions.dismissIntros();
  assert.ok(!pages.inbox().includes('introInbox'));
  setExperiment('same', false);

  // Check an ordinary save, an older full session, and a migration after a cast update.
  const id = ids[0];
  openChat(id);
  route.draft = 'Still writing…';
  rememberDraft();
  sendMessage('Meeting point', { location: true });
  assert.equal(route.draft, 'Still writing…');
  backOut();
  me().name = 'Local tester';
  person('sam').star = !person('sam').star;
  restrict('alex', 'blocked');
  save();
  await Promise.resolve();
  const saved = JSON.parse(writes.at(-1));
  assert.ok(!saved.people && saved.castChanges.sam.star);
  saved.scenarioRev = 1;
  const fresh = migrateSession(restoreCast(saved, window.SEED), window.SEED);
  assert.equal(fresh.people.find((p) => p.id === 'alex').restriction, 'blocked');
  assert.equal(fresh.people.find((p) => p.id === 'sam').star, true);
  assert.equal(fresh.drafts[id].draft, 'Still writing…');
  assert.equal(fresh.me.name, 'Local tester');
  assert.equal(fresh.threads[id].items.length, 2);
  assert.deepEqual(restoreCast(clone(session), window.SEED), clone(session));
  session = fresh;
  openChat(id);
  assert.equal(route.draft, 'Still writing…');
  sendMessage('I’m done');
  assert.ok(!session.drafts[id]);

  demo('wingman');
  me().name = 'Test & Co';
  startScene(2);
  actions.sceneFinish();
  assert.match(pages.agentDemo(), /Test &amp; Co/);
  assert.match(pages.agentDemo(), /9:15/);
  const original = thread('leo').items.length;
  actions.sceneReply();
  actions.sceneChat();
  assert.equal(route.id, 'leo');
  assert.equal(thread('leo').items.length, original + 6);
  assert.ok(thread('leo').items.at(-6).text.includes('Test & Co'));

  const old = clone(window.SEED);
  old.conversationRev = 1;
  delete old.threads.alex;
  old.threads.finn.items[0].text = 'Old opening';
  old.threads.finn.items[0].liked = true;
  old.threads.milo.items.push({ from: 'me', at: Date.now(), text: 'Keep this message' });
  migrateSession(old, window.SEED);
  assert.ok(!old.threads.alex);
  assert.equal(old.threads.finn.items[0].text, window.SEED.threads.finn.items[0].text);
  assert.equal(old.threads.finn.items[0].liked, true);
  assert.equal(old.threads.milo.items.at(-1).text, 'Keep this message');
  demo('pair');
  actions.pairAsk(['milo']);
  const invite = thread('milo').items.at(-1);
  actions.pairEnd();
  assert.match(pairInviteStatus(invite), /canceled/);
  actions.pairAsk(['milo']);
  actions.pairAccept();
  openChat('milo');
  sendMessage('stop');
  finish('milo');
  assert.ok(!currentPair() && !canSuggest('milo'));
  sendMessage('start');
  finish('milo');
  assert.ok(!currentPair() && canSuggest('milo'));
  demo('later');
  actions.laterTime(['2']);
  actions.laterSave();
  actions.laterPick(['milo']);
  dialogs.later();
  modal.drafts[laterKey(modal.id, modal.plan)] = 'How about tomorrow at 9 PM instead?';
  actions.laterSend();
  assert.match(finish('milo').text, /9\s*PM/i);
  console.log(
    'Passed Wingman boundaries, search return, session restore, linked consent and edited timing.'
  );
}).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
