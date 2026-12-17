const { run } = require('./harness.cjs');

run(function checkRecommendations() {
  resetDemo();
  home();
  const picks = () => forYouPicks(gridPeople());
  const today = picks();
  assert.equal(new Set(today).size, 6);
  const [first, second, third] = today;
  const before = Date.now();
  actions.recommendation([first]);
  assert.equal(route.forYou, true);
  assert.ok(pages.profile().includes('pickBadge'));
  assert.ok(pages.profile().includes('passHint'));
  assert.ok(pages.profile().includes('passPick'));
  const disallowed = /data-do="(?:tap|manage|star):/;
  assert.doesNotMatch(pages.profile(), disallowed);
  actions.expandPhoto();
  assert.doesNotMatch(pages.fullPhoto(), disallowed);
  actions.back();
  actions.back();
  assert.deepEqual(picks(), today);
  actions.recommendation([first]);
  assert.ok(!pages.profile().includes('passHint'));
  actions.passPick([first]);
  assert.ok(session.passedPicks[first] >= before + 60 * 86400000);
  assert.ok(visible(first));
  assert.ok(route.forYou && route.id === second);
  assert.ok(pages.profile().includes('pickBadge'));
  actions.back();
  assert.equal(route.page, 'browse');
  assert.deepEqual(picks().slice(0, 5), today.slice(1));
  assert.equal(new Set(picks()).size, 6);
  assert.ok(!picks().includes(first));
  session = migrateSession(clone(session), window.SEED);
  assert.deepEqual(picks().slice(0, 5), today.slice(1));
  assert.equal(new Set(picks()).size, 6);
  assert.ok(!picks().includes(first));
  actions.profile([first]);
  assert.match(pages.profile(), disallowed);
  actions.back();
  actions.recommendation([second]);
  route.draft = '  ';
  actions.sendPick([second]);
  assert.ok(picks().includes(second));
  assert.equal(session.threads[second], undefined);
  route.draft = 'Hi';
  actions.sendPick([second]);
  assert.ok(!picks().includes(second));
  assert.equal(session.threads[second].items[0].text, 'Hi');
  assert.equal(session.threads[second].items[0].forYou, true);
  assert.ok(route.forYou && route.id === third && !route.draft);
  assert.ok(pages.profile().includes('pickBadge'));
  actions.sendPick([second]);
  assert.equal(session.threads[second].items.length, 1);
  assert.equal(session.threads[third], undefined);
  session.threads[second].replyDue = Date.now() - 1;
  finishReply(second);
  assert.equal(session.threads[second].items.at(-1).from, second);
  assert.equal(session.threads[second].unread, 1);
  assert.ok(route.forYou && route.id === third);
  assert.equal(session.threads[third], undefined);
  actions.back();
  restrict(third, 'blocked');
  assert.ok(!picks().includes(third));
  assert.ok(!forYouRow([person(first)]).includes('pickCard'));
  actions.recommendation([today[3]]);
  for (const id of today.slice(3)) {
    assert.equal(route.id, id);
    assert.ok(pages.profile().includes('pickBadge'));
    actions.passPick([id]);
  }
  assert.ok(route.forYou && !today.includes(route.id));
  actions.back();
  assert.equal(route.page, 'browse');
  assert.equal(historyStack.length, 0);
  assert.equal(forYouRow(available()).match(/data-do="recommendation:/g).length, 6);
  const replacement = picks();
  assert.ok(replacement.every((id) => !today.includes(id)));
  const tomorrow = forYouPicks(available(), session.dailyPicks.until + 1);
  assert.equal(tomorrow.length, 6);
  assert.ok(tomorrow.every((id) => !today.includes(id)));
  settings().personalize = false;
  assert.equal(picks().length, 6);
  assert.equal(session.dailyPicks.personalized, false);
  assert.ok(!picks().includes(first));
  resetDemo();
  home();
  const batch = picks();
  actions.recommendation([batch[0]]);
  for (const id of batch) {
    assert.ok(route.forYou && route.id === id && !route.draft);
    assert.match(pages.profile(), /class="pickBadge"/);
    route.draft = 'Hello ' + id;
    actions.sendPick([id]);
  }
  assert.ok(route.forYou && !batch.includes(route.id));
  for (let turn = 0; turn < 24; turn++) {
    const current = route.id;
    actions.passPick([current]);
    assert.equal(new Set(picks()).size, 6);
    assert.ok(!picks().includes(current));
  }
  actions.back();
  const remaining = available().filter((p) => !session.passedPicks?.[p.id] && !session.threads[p.id]);
  assert.equal(forYouPicks(remaining.slice(0, 5)).length, 5);
  assert.ok(!forYouRow(remaining.slice(0, 4)).includes('promo'));
  assert.equal(forYouPicks(remaining.filter((p) => p.online)).length, 6);
  assert.ok(session.dailyPicks.ids.every((id) => person(id).online));
  assert.equal(forYouPicks([]).length, 0);
  for (const id of batch) {
    assert.equal(session.threads[id].items.length, 1);
    assert.equal(session.threads[id].items[0].text, 'Hello ' + id);
  }
  console.log(
    'Passed daily rotation, pass persistence, inline send, reply isolation and continuous refill, narrow filters and sparse pools.'
  );
});
