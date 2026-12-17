const { run } = require('./harness.cjs');
function checkPlayground() {
  const inspect = (markup, label) => {
    assert.ok(
      markup && !markup.includes('undefined') && !markup.includes('NaN'),
      label + ' has missing content'
    );
    for (const [, name] of markup.matchAll(/href="#([^"]+)"/g))
      assert.ok(symbols.has(name), label + ' missing icon ' + name);
    for (const [, name] of markup.matchAll(/data-do="([^:"]+)/g))
      assert.ok(actions[name] || pages[name], label + ' missing handler ' + name);
  };
  assert.equal(session.people.length, 199);
  assert.equal(available().length, 198);
  assert.equal(experimentCount(), 0);
  const initial = session.people.map((p) => p.id);
  const distances = session.people.map((p) => p.distance);
  const isSorted = (items) => items.every((p, i) => !i || p.distance >= items[i - 1].distance);
  assert.ok(isSorted(available()));
  const grid = pages.browse();
  inspect(grid, 'Browse');
  assert.ok(grid.includes('Woodwork') && grid.includes('forYouStrip'));
  assert.ok(!grid.includes('data-do="heat:') && !grid.includes('data-do="roof"'));
  assert.ok(grid.indexOf('data-do="sampleAd"') > grid.indexOf('forYouStrip'));
  const recommended = grid.split('class="forYouStrip">')[1].split('</section>')[0];
  for (const near of available().slice(0, 21)) {
    assert.ok(
      !recommended.includes('data-do="recommendation:' + near.id + '"'),
      'recommend deeper profiles'
    );
  }
  assert.equal((recommended.match(/data-do="recommendation:/g) || []).length, 6);
  assert.ok(!recommended.includes('data-do="profile:'));
  assert.equal((grid.match(/class="tile"/g) || []).length, 198);

  for (const p of [me(), ...session.people]) {
    route = { page: 'profile', id: p.id };
    const markup = pages.profile();
    inspect(markup, 'profile ' + p.id);
    assert.equal((markup.match(/data-picture=/g) || []).length, p.photos.length);
    assert.ok(markup.includes('quickMeasures') && markup.includes('STATS'));
    if (p.id !== 'me') assert.ok(markup.includes('edgePanel'));
    if (!visible(p.id)) {
      assert.equal(mediaFiles(p.id).length, 0);
      continue;
    }
    const allowed = new Set([...p.photos, ...(session.albums[p.id] || []), session.mediaVideos[p.id]]);
    for (const photo of mediaFiles()) assert.ok(allowed.has(photo));
    const roll = dialogs.roll(),
      tray = dialogs.media();
    for (const photo of p.photos)
      assert.ok(roll.includes(image(photo)) && tray.includes(image(photo)), p.id);
    inspect(roll, 'camera roll');
    inspect(tray, 'media');
    if (p.id !== 'me') {
      route = { page: 'chat', id: p.id };
      inspect(pages.chat(), 'chat ' + p.id);
      assert.equal(!!session.threads[p.id], !!window.SEED.threads[p.id]);
    }
  }
  for (const page of Object.keys(pages)) {
    if (['profile', 'chat', 'filters', 'heat', 'fullPhoto', 'choice', 'account', 'album'].includes(page))
      continue;
    route = { page };
    inspect(pages[page](), page);
  }
  for (const square of [true, false]) {
    const strip = updateStrip(square);
    assert.equal((strip.match(/<img /g) || []).length, 6);
    assert.doesNotMatch(strip, /data-do=|<button|tabindex|<a /);
  }
  assert.equal(actions.updateAlbum, undefined);
  for (const id of Object.keys(session.albums)) {
    route = { page: 'album', id };
    inspect(pages.album(), 'album ' + id);
  }
  for (const id of Object.keys(session.reels)) {
    route = { page: 'heat', id };
    inspect(pages.heat(), 'heat ' + id);
  }
  for (const name of locations()) {
    assert.ok(locate(name));
    assert.ok(isSorted(session.people));
    assert.deepEqual(
      session.people.map((p) => p.distance),
      distances
    );
    assert.equal(new Set(session.people.map((p) => p.id)).size, 199);
    const [east, north] = session.hoods[name];
    for (const p of session.people)
      assert.ok(Math.abs(Math.hypot(p.xy[0] - east, p.xy[1] - north) - p.distance) < 0.01);
    if (name !== 'Current location')
      assert.notDeepEqual(
        session.people.map((p) => p.id),
        initial
      );
  }
  locate('Current location');
  assert.deepEqual(
    session.people.map((p) => p.id),
    initial
  );
  assert.equal(locate('Outside area'), false);
  const combined = { age: [28, 52], online: true, album: true };
  const filtered = list(combined);
  assert.ok(filtered.length && filtered.length < available().length);
  assert.deepEqual(
    filtered,
    available().filter((p) => p.age >= 28 && p.age <= 52 && p.online && session.albums[p.id])
  );
  assert.deepEqual(
    list({ health: ['Not Specified'] }),
    available().filter((p) => !p.health.length)
  );
  assert.deepEqual(
    list({ face: true }),
    available().filter((p) => p.face)
  );
  assert.ok(nearNow({ hosting: true }).every((p) => session.now[p.id].hosting));

  home();
  startFilters();
  inspect(pages.filters(), 'Filters');
  const previous = clone(session.filters);
  switchCriterion('online');
  backOut();
  assert.deepEqual(session.filters, previous);
  startFilters();
  switchCriterion('online');
  actions.applyAll();
  assert.equal(session.filters.online, true);
  assert.equal(route.page, 'browse');
  actions.clear();
  const blank = session.people.find((p) => !p.name),
    handleBefore = person('finn').name;
  actions.experiments();
  inspect(dialogs.experiments(), 'switches');
  for (const { id } of experiments) actions.experiment([id]);
  assert.equal(experimentCount(), experiments.length);
  assert.equal(blank.name, '');
  assert.equal(person('finn').name, handleBefore);
  assert.equal(person('alex').name, 'George');
  const [startGrid, moreGrid] = pages.browse().split('<section class="forYou">');
  assert.equal((startGrid.match(/data-do="heat:/g) || []).length, 3);
  assert.equal((moreGrid.match(/data-do="heat:/g) || []).length, 2);
  assert.ok(!pages.browse().includes('data-do="roof"'));
  session.filters.position = ['Top'];
  assert.ok(dialogs.experiments().includes('previewFilters'));
  actions.previewFilters();
  assert.equal(settings().filterOn, false);
  assert.equal((pages.browse().match(/data-do="heat:/g) || []).length, 5);
  actions.previewFilters();
  assert.equal(settings().filterOn, true);
  assert.deepEqual(session.filters.position, ['Top']);
  actions.previewFilters();
  const original = person('alex').star;
  actions.star(['alex']);
  actions.baseline();
  assert.equal(experimentCount(), 0);
  assert.equal(canChat('roof'), false);
  assert.equal(settings().filterOn, true);
  assert.deepEqual(session.filters.position, ['Top']);
  actions.clear();
  assert.equal(person('alex').name, 'George');
  assert.equal(person('alex').star, !original);
  assert.ok(!session.threads.roof);
  pop();

  const id = 'joel';
  openChat(id);
  assert.equal(session.threads[id], undefined);
  sendMessage('hi');
  const t = session.threads[id];
  assert.equal(t.items.at(-1).from, 'me');
  t.replyDue = Date.now() - 1;
  finishReply(id);
  assert.equal(t.items.at(-1).from, id);
  assert.equal(t.items.at(-1).text, DEMO_GUIDE.people[id].hi);
  openLocationPicker();
  inspect(dialogs.sharePin(), 'Location');
  sendLocationCard();
  assert.equal(t.items.at(-1).location.area, 'Williamsburg');
  inspect(pages.chat(), 'pin in chat');
  assert.ok(pages.chat().includes('nycMap'));
  const count = t.items.length;
  restrict(id, 'blocked');
  finishReply(id);
  assert.equal(t.items.length, count);
  assert.ok(!threads().includes(id));
  assert.equal(mediaFiles(id).length, 0);
  restrict(id, null);
  assert.ok(threads().includes(id));
  const free = settings().free;
  assert.ok(beginNow());
  assert.ok(beginNow());
  assert.equal(settings().free, free - 1);
  assert.ok(currentPost());
  nowSheet();
  actions.activeNow();
  assert.ok(!currentPost());
  assert.ok(timerLeft() > 0);
  pop();
  home('reconnect');
  for (const key of ['met', 'contender', 'media']) {
    filter(key);
    assert.equal(modal.kind, 'edge');
    inspect(dialogs.edge(), 'Edge');
    actions.checkout();
    assert.equal(modal.kind, 'checkout');
    inspect(dialogs.checkout(), 'checkout');
    actions.cancelCheckout();
    assert.equal(settings().edge, false);
    assert.equal(modal.kind, 'edge');
    pop();
  }
  filter('met');
  actions.checkout();
  actions.confirmCheckout();
  assert.equal(settings().edge, true);
  assert.equal(route.filters.met, true);
  const old = clone(session);
  old.galleryRev = 5;
  old.me.photos = ['theo-alt.jpg', 'theo-main.jpg'];
  old.albums.me = ['theo.jpg'];
  const prior = old.people.find((p) => p.id === 'p001');
  prior.photos = ['#0.0', '+0.0'];
  old.threads[id].items.push({ image: 'theo.jpg', replyPhoto: '+0.0' });
  old.threads[id].items.push({ image: 'theo.mp4' });
  old.checkoutRev = 0;
  const migrated = migrateSession(old, window.SEED);
  assert.ok(migrated.threads[id].items.length);
  assert.equal(migrated.settings.edge, false);
  assert.equal(migrated.galleryRev, window.SEED.galleryRev);
  assert.deepEqual(migrated.me.photos, [window.SEED.me.photos[2], window.SEED.me.photos[0]]);
  assert.deepEqual(migrated.albums.me, [window.SEED.me.photos[1]]);
  const last = migrated.threads[id].items;
  assert.equal(last.at(-2).image, window.SEED.me.photos[1]);
  assert.equal(last.at(-2).replyPhoto, window.SEED.people.find((p) => p.id === 'p001').photos[1]);
  assert.equal(last.at(-1).image, 'theo.mp4');
  resetDemo();
  assert.equal(settings().free, free);
  assert.equal(experimentCount(), 0);
  console.log(
    'Passed screen rendering, media ownership, 14 locations, filters, experiment switches, chat, Right Now, Edge, migration and reset.'
  );
}
run(checkPlayground);
