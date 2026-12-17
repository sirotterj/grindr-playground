// Optional, uses the app's timer at normal speed. Leave up to two minutes.
const { run } = require('./harness.cjs');
run(
  async function checkArrivalTiming() {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const log = [];
    let since = Date.now();
    scheduleActivity();
    try {
      while (log.length < 2) {
        await wait(100);
        assert(Date.now() - since <= 61500, 'arrival timed out');
        const live = session.live;
        if (!live || live.lastAt <= since) continue;
        const delta = live.lastAt - since;
        assert(delta >= 30000 && delta <= 60500, '30–60 second timer plus event-loop tolerance');
        const id = live.recent[0];
        if (live.last === 'message') assert.equal(thread(id).unread, 1);
        else assert.equal(session.events[0].id, id);
        console.log(live.last, (delta / 1000).toFixed(3) + ' seconds');
        log.push(live.last);
        since = live.lastAt;
      }
      assert.equal(new Set(log).size, 2);
    } finally {
      settings().liveActivity = false;
      scheduleActivity();
    }
  },
  { realTimers: true }
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
