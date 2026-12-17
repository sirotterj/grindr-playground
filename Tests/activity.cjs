'use strict';
const { run } = require('./harness.cjs');
run(function activityChecks() {
  assert.equal(
    nextActivityDelay(() => 0),
    30000
  );
  assert.equal(
    nextActivityDelay(() => 0.5),
    45000
  );
  assert.equal(
    nextActivityDelay(() => 1 - Number.EPSILON),
    60000
  );
  const saved = clone(session);
  delete saved.settings.liveActivity;
  assert.equal(migrateSession(saved, window.SEED).settings.liveActivity, true);
  actions.switch(['liveActivity']);
  assert.equal(migrateSession(clone(session), window.SEED).settings.liveActivity, false);
  assert.equal(deliverActivity(), undefined);
  actions.switch(['liveActivity']);
  document.hidden = true;
  assert.equal(deliverActivity(), undefined);
  assert.equal(session.live, undefined);
  document.hidden = false;
  const protectedIds = forYouBatch().ids;
  const initial = threads();
  const people = available().filter((p) => p.online && !initial.includes(p.id));
  const [hidden, blocked, stopped, active] = people;
  restrict(hidden.id, 'hidden');
  restrict(blocked.id, 'blocked');
  thread(stopped.id).simulation = { stopped: true };
  openChat(active.id);
  route.draft = 'still typing';
  const excluded = new Set([...protectedIds, ...initial, hidden.id, blocked.id, stopped.id, active.id]);
  let previous;
  for (let i = 0; i < 40; i++) {
    const before = Object.values(session.threads).reduce((n, t) => n + t.items.length, 0);
    const taps = session.events.filter((e) => e.kind === 'received').length;
    const recent = [...(session.live?.recent || [])];
    const { id, kind } = deliverActivity();
    assert(!excluded.has(id));
    assert(!recent.includes(id));
    assert.notEqual(kind, previous);
    previous = kind;
    assert.equal(route.draft, 'still typing');
    const after = Object.values(session.threads).reduce((n, t) => n + t.items.length, 0);
    const freshTaps = session.events.filter((e) => e.kind === 'received');
    assert.equal(after - before + freshTaps.length - taps, 1);
    if (kind === 'message') {
      const t = thread(id);
      assert.equal(t.unread, 1);
      assert.equal(t.items[0].from, id);
      assert.equal(t.items[0].text, arrivals[t.items[0].line][0]);
      assert(t.summary);
      assert(threads().includes(id));
      if (i < 16) t.unread = 0;
    } else {
      assert.equal(freshTaps[0].id, id);
      assert(session.badges.includes('taps'));
    }
  }
  // Run beyond the size of the cast, as if nobody interacted at a demo booth.
  for (let i = 0; i < 260; i++) assert(deliverActivity());
  const incoming = Object.entries(session.threads).filter(
    ([, t]) => t.unread && t.items.at(-1)?.source === 'arrival'
  );
  assert.equal(incoming.length, arrivals.length);
  assert.equal(new Set(incoming.map(([, t]) => t.items.at(-1).text)).size, arrivals.length);
  assert(wingmanSearch(wingmanExamples[0]).people.length >= 3);
  assert.equal(deliverActivity().kind, 'tap');
  openChat(incoming[0][0]);
  assert.equal(deliverActivity().kind, 'message');
  actions.switch(['liveActivity']);
  const paused = JSON.stringify(session);
  assert.equal(deliverActivity(), undefined);
  assert.equal(JSON.stringify(session), paused);
  console.log(
    'Activity passed. 40 mixed arrivals, 260 unattended cycles, visibility, pauses, drafts, exclusions and persistence.'
  );
});
