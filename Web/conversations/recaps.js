'use strict';
// Private context for Reconnect. Only this thread may supply the recap.
function conversationRecap(id, t) {
  const last = t.items.at(-1);
  if (!last) return '';
  const sample = window.SEED.threads[id];
  if (!last.at && sample) return sample.summary;
  if (t.simulation?.stopped) return 'This conversation has ended.';
  if (t.simulation?.friends) return 'You’re keeping it friendly. No pressure to make it a date.';
  if (
    /\b(no thanks|not interested|no pressure|take care|another time|not tonight|let’s leave it)\b/i.test(
      last.text
    )
  )
    return 'Plans are on hold. Leave the next move to him.';
  const outgoing = t.items.findLast((m) => m.from === 'me');
  const pending = last.from === 'me';
  if (last.source === 'pair')
    return last.invite ? 'Tap Together · ' + pairInviteStatus(last) : last.text;
  if (outgoing?.source === 'hint' && sample?.hint === outgoing.text && last.text === sample.comeback)
    return sample.summary.split('. ')[0] + '. He came right back with “' + last.text + '”';
  if (outgoing?.trip) {
    const { city, day, interest } = outgoing.trip;
    return (
      prettyDate(day) +
      ' in ' +
      city +
      '. ' +
      (pending
        ? 'You broke the ice over ' + interest.toLowerCase() + '.'
        : 'You opened with ' +
          interest.toLowerCase() +
          '. He came back with “' +
          last.text.slice(0, 85) +
          '”')
    );
  }
  if (outgoing?.plan) {
    const label = timeLabel(outgoing.plan.start);
    return (
      (pending ? 'You floated ' : 'You suggested ') +
      label +
      '. ' +
      (pending ? 'Give him a minute.' : 'His reply? “' + last.text.slice(0, 90) + '”')
    );
  }
  if (outgoing?.choice === 'date' && !pending && last.text.includes('Dinner'))
    return 'You called it a date. He went straight to dinner. All you need now is a night.';
  if (outgoing?.area)
    return pending
      ? 'You said hello in ' + outgoing.area + '. The ball’s in his court.'
      : 'A little “' +
          outgoing.text.slice(0, 30) +
          '” in ' +
          outgoing.area +
          ' got you “' +
          last.text.slice(0, 55) +
          '”. Your move.';
  if (last.location || last.image || last.gif)
    return (
      (pending ? 'You shared ' : 'He shared ') +
      (last.location ? 'a meeting spot.' : last.gif ? 'a GIF.' : 'a photo.')
    );
  if (sample && t.items.filter((m) => m.at).length <= 2 && !last.agent && !outgoing?.agent)
    return (
      sample.summary.split('. ')[0] +
      '. ' +
      (pending ? 'You left him with' : 'He came back with') +
      ' “' +
      last.text.slice(0, 76) +
      '”'
    );
  return (pending ? 'You left him with “' : 'His last line was “') + last.text.slice(0, 90) + '”';
}
