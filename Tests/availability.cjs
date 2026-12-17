'use strict';
const { run } = require('./harness.cjs');

run(function availabilityChecks() {
  const Original = Date;
  let instant = Original.parse('2026-12-31T23:56:00-05:00');
  globalThis.Date = class extends Original {
    constructor(...args) {
      super(...(args.length ? args : [instant]));
    }
    static now() {
      return instant;
    }
  };
  resetDemo();
  home();
  setExperiment('later', true);
  openLater('milo');
  assert.equal(modal.day, '2027-01-01');
  assert.match(dialogs.later(), /Fri, Jan 1, 2027/);
  assert.match(dialogs.later(), /11:56 PM in New York/);
  actions.laterDay(['2026-12-31']);
  actions.laterTime(['2']);
  assert.deepEqual(modal.free, {});
  actions.laterDay(['2027-01-01']);
  actions.laterTime(['2']);
  actions.laterSave();
  const key = laterKey('milo', modal.plan);
  modal.drafts[key] = 'How about Friday at 7 PM?';
  const before = thread('milo').items.length;
  instant += 5 * 60000;
  actions.laterSend();
  assert.equal(thread('milo').items.length, before);
  assert.ok(modal.editing);
  assert.deepEqual(modal.free, { '2027-01-01': [2] });
  assert.equal(modal.drafts[key], 'How about Friday at 7 PM?');
  assert.match(dialogs.later(), /12:01 AM in New York/);
  assert.equal(laterDays()[0], '2027-01-01');
  actions.laterSave();
  actions.laterSend();
  const answer = () => {
    thread('milo').replyDue = 1;
    finishReply('milo');
    return thread('milo').items.at(-1).text;
  };
  assert.match(answer(), /7 PM/);
  sendMessage('Actually at 9 PM?');
  assert.match(answer(), /9 PM doesn’t work.*7 PM/);
  assert.equal(thread('milo').simulation.plan, undefined);
  sendMessage('Sounds good');
  assert.match(answer(), /7 PM/);
  assert.equal(thread('milo').simulation.plan.laterDay, '2027-01-01');
  sendMessage('How about tomorrow at 8:30 PM instead?');
  assert.match(answer(), /8:30 PM/);
  assert.equal(thread('milo').simulation.plan.laterDay, '2027-01-02');
  const invite = () => {
    openLater('milo');
    actions.laterSave();
    actions.laterSend();
    return answer();
  };
  settings().laterResponse = 'Suggest another time';
  assert.match(invite(), /7 PM doesn’t work.*8 PM/);
  sendMessage('yes');
  assert.match(answer(), /8 PM/);
  settings().laterResponse = 'Decline';
  assert.match(invite(), /pass|can’t this week/);
  assert.equal(thread('milo').simulation.plan, undefined);
  settings().laterResponse = 'Use availability';
  openLater('milo');
  actions.laterSave();
  const count = thread('milo').items.length;
  instant = Original.parse('2027-01-01T19:02:00-05:00');
  syncLaterClock();
  assert.ok(modal.editing);
  assert.deepEqual(modal.free, {});
  actions.laterSend();
  assert.equal(thread('milo').items.length, count);
  assert.equal(availableForPlan(person('milo'), { day: '2027-01-01', start: 19 }), false);
  assert.equal(availableForPlan(person('milo'), { day: '2027-01-01', start: 19, minute: 30 }), true);
  assert.equal(availableForPlan(person('milo'), { day: '2027-01-01', start: 21 }), false);
  instant = Original.parse('2027-03-14T06:59:00Z');
  assert.match(laterClock(), /1:59 AM/);
  instant += 60000;
  assert.match(laterClock(), /3:00 AM/);
  assert.equal(laterDays()[1], '2027-03-15');
  const free = Object.fromEntries(laterDays().map((day) => [day, [0, 1, 2, 3]]));
  let total = 0;
  for (const p of available()) {
    for (const time of commonTimes(p, free)) {
      assert.ok(availableForPlan(p, time));
      const other = nextMeeting(p, time);
      if (other) {
        assert.ok(availableForPlan(p, other));
        assert.ok(other.day !== time.day || other.start !== time.start);
      }
      total++;
    }
  }
  assert.ok(total > 1000);
  globalThis.Date = Original;
  console.log(
    'Passed New York clock, year rollover, spring DST, stale sends, edited times, reply modes and ' +
      total +
      ' shared windows.'
  );
});
