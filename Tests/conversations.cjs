// Real production reply and scheduling handlers, in memory. Never connects to a real chat.
const { run } = require('./harness.cjs');
function testConversations() {
  let scenarios = 0,
    turns = 0;
  const all = available();
  function simulation(p) {
    const t = { items: [] };
    scenarios++;
    return (input, expected) => {
      const prompts = Array.isArray(input) ? input : [input];
      t.pendingStart = t.items.length;
      for (const item of prompts)
        t.items.push({ from: 'me', ...(typeof item === 'string' ? { text: item } : item) });
      const answer = demoReply(p.id, t);
      turns++;
      const hint = p.id + ' ' + JSON.stringify(input) + ' → ' + answer;
      if (expected === null) assert.equal(answer, null, hint);
      else {
        assert.equal(typeof answer, 'string', hint);
        assert.ok(
          answer.trim().length > 0 && answer.length < 210 && !/undefined|NaN|\[object/.test(answer),
          hint
        );
        if (expected) assert.match(answer, expected, hint);
        t.items.push({ from: p.id, text: answer });
        t.turn = (t.turn || 0) + 1;
      }
      return answer;
    };
  }
  const openers = new Set(),
    activities = new Set();
  for (const p of all) {
    let say = simulation(p);
    const opening = say('hi');
    openers.add(opening);
    const sup = say('Sup');
    activities.add(sup);
    assert.notEqual(sup, opening);
    say('looking?', /fun|friends|chatting|date|steady|meeting|around/);
    const pos = say('position?');
    assert.equal(pos, p.position === 'Not Specified' ? 'I leave that open' : p.position.toLowerCase());
    say('stats?', /lbs|kg/);
    assert.equal(say('how old?'), String(p.age));
    assert.ok(say('wya?').startsWith(areaFor(p)));
    const canHost = session.now[p.id]?.hosting ?? p.meet.includes('My Place');
    assert.ok(say('host?').startsWith(canHost ? 'I can host' : 'can’t host'));
    say = simulation(p);
    say('coffee tomorrow?', /when|what time/i);
    say('7 pm', /7pm.*where/i);
    say('McCarren Park', /McCarren Park.*7pm/i);
    say('actually 8:30 instead', /8:30.*McCarren Park/i);
    const summary = say('remind me?', /McCarren Park.*tomorrow.*8:30/i);
    assert.ok(!summary.includes('7pm'));
    say('omw', /there|McCarren/);
    say = simulation(p);
    say('how about drinks at 6 at Domino Park?', /Domino Park.*6/);
    say('sorry, can’t make it', /no worries|all good|of course/);
    say('still on?', /called it off/);
    say('no thanks', /understood|all good|no worries/);
    say('stop texting me', null);
    say('hello', null);
    say('resume chat', /welcome back/);
    say = simulation(p);
    say(['hey', 'you free', 'tomorrow at 7?'], /tomorrow at 7.*where/);
    say(
      { text: 'Pin', location: { name: 'Bedford Av & N 7 St', area: 'Williamsburg' } },
      /Bedford Av & N 7 St.*7/
    );
    say('where again?', /Bedford Av & N 7 St/);
    say('not tonight', /no worries|all good|of course/);
    say = simulation(p);
    say('pics?', p.face ? /swipe up/ : /private/);
    say('album?', session.albums[p.id] ? /album/ : /no album/);
    say({ text: 'gif', gif: 'dog' }, /😂|lol|haha/);
    say({ text: 'photo', image: p.photos[0] }, /good|thanks|shot/);
    say('send your exact address', /keep it here/);
    say('just friends', /just chat/);
    say('no pics please', /no pressure/);
    say = simulation(p);
    say('hey handsome', /thanks|back at|cute|smile/);
    say('hola', /hola/);
    say('wya? host?', /host.*you\?/);
    say('I’m having a rough day', /rough/);
    say('you free tomorrow for coffee at 7?', /tomorrow at 7/);
    say('cancel', /no worries|all good|of course/);
    say('good night', /later|night/);
  }
  assert.ok(openers.size >= 12 && activities.size >= 29);
  for (const [id, q, expected] of [
    ['trailmix', 'what’s your dog’s name?', /Otis/],
    ['dev', 'did you win?', /won/],
    ['milo', 'what flavor?', /pistachio/],
    ['sunday', 'is that your boat?', /friend/],
    ['finn', 'what court?', /court 2/],
    ['sol', 'which bookstore?', /Bedford/],
    ['joel', 'what kind of architecture?', /building/],
    ['matt', 'what time?', /door at 8/],
  ])
    simulation(person(id))(q, expected);
  const dog = simulation(person('trailmix'));
  dog('cute dog!');
  dog('what’s his name?', /Otis/);
  dog('how old is he?', /three/i);
  const volley = simulation(person('finn'));
  volley('which court are you at?', /court 2/i);
  volley('what time?', /4/);
  volley('4:30?', /court 2/i);
  volley('where?', /court 2/i);
  const slow = simulation(person('sol'));
  slow('let’s meet at 6 at Domino Park');
  slow('I’d rather not meet yet', /no pressure/i);
  slow('still on?', /called it off/i);
  // Run the real send/typing/delivery path for every reachable conversation.
  for (const p of all) {
    route = { page: 'chat', id: p.id };
    session.threads[p.id] = { items: [] };
    scenarios++;
    const t = thread(p.id);
    sendMessage('hi');
    sendMessage('coffee?');
    sendMessage('tomorrow at 7?');
    t.replyDue = Date.now() - 1;
    finishReply(p.id);
    finishReply(p.id);
    assert.equal(t.items.length, 4);
    assert.match(t.items.at(-1).text, /tomorrow at 7/);
    turns++;
    sendMessage('actually 8 at Domino Park');
    t.replyDue = 1;
    finishReply(p.id);
    turns++;
    assert.match(t.items.at(-1).text, /8.*Domino Park/);
    sendMessage('stop');
    t.replyDue = 1;
    finishReply(p.id);
    turns++;
    assert.equal(t.items.at(-1).from, 'me');
    delete session.threads[p.id];
  }
  resetDemo();
  openChat('joel');
  sendMessage('Coffee at 7 tomorrow at Domino Park?');
  const copy = migrateSession(clone(session), window.SEED);
  session = copy;
  session.threads.joel.replyDue = 1;
  finishReply('joel');
  assert.match(session.threads.joel.items.at(-1).text, /Domino Park.*7/);
  openChat('milo');
  sendMessage('where again?');
  session.threads.milo.replyDue = 1;
  finishReply('milo');
  assert.ok(!session.threads.milo.items.at(-1).text.includes('Domino Park'));
  settings().autoReply = false;
  sendMessage('hey');
  assert.equal(session.threads.milo.replyDue, undefined);
  console.log(
    `Passed ${scenarios} fictional chat simulations and ${turns} turns across ${all.length} visible people. ${openers.size} opening lines, ${activities.size} activity replies. ${all.length} full delivery sequences, plus restart, isolation and opt-out checks.`
  );
}
run(testConversations);
