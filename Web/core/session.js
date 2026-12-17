'use strict';
// One private working copy per installation. Only bundled fictional fields migrate.
const clone = (value) => JSON.parse(JSON.stringify(value));
const sessionKey = 'playground.v1';
function loadDemo() {
  let session;
  try {
    session = window.PLAYGROUND_STATE || JSON.parse(localStorage.getItem(sessionKey));
  } catch {
    return clone(window.SEED);
  }
  if (!session || session.version !== window.SEED.version) return clone(window.SEED);
  return migrateSession(restoreCast(session, window.SEED), window.SEED);
}
// Rebind older photo replies to the same person's new frame. The owner can
// reorder and remove photos, so their original filenames are the stable keys.
function migrateGallery(session, seed) {
  const frames = new Map([
    ['theo-main.jpg', seed.me.photos[0]],
    ['theo.jpg', seed.me.photos[1]],
    ['theo-alt.jpg', seed.me.photos[2]],
  ]);
  const updated = new Map(seed.people.map((p) => [p.id, p.photos]));
  for (const prior of session.people) {
    const photos = updated.get(prior.id);
    if (!photos) continue;
    prior.photos.forEach((key, i) => {
      if (!photos.includes(key)) frames.set(key, photos[i] || photos[0]);
    });
  }
  const replace = (key) => frames.get(key) || key;
  session.me.photos = session.me.photos.map(replace);
  if (session.albums?.me) session.albums.me = session.albums.me.map(replace);
  for (const thread of Object.values(session.threads)) {
    for (const message of thread.items) {
      if (message.image) message.image = replace(message.image);
      if (message.replyPhoto) message.replyPhoto = replace(message.replyPhoto);
    }
  }
}

function migrateSession(session, seed) {
  const gallery = session.galleryRev !== seed.galleryRev;
  if (gallery) migrateGallery(session, seed);
  const city = session.areaRev !== seed.areaRev;
  const details = session.detailRev !== seed.detailRev || session.scenarioRev !== seed.scenarioRev;
  if (gallery || city || details) {
    const updated = new Map(seed.people.map((p) => [p.id, p]));
    for (const p of session.people) {
      const source = updated.get(p.id);
      if (!source) continue;
      // Keep all tester-owned interactions. Names, images and locations belong to the cast.
      const { star, restriction } = p;
      Object.assign(p, clone(source), { star });
      if (restriction) p.restriction = restriction;
      else delete p.restriction;
    }
    for (const key of ['galleryRev', 'areaRev', 'detailRev', 'mediaVideos', 'reels', 'hoods'])
      session[key] = clone(seed[key]);
    session.me.edgeInsights = clone(seed.me.edgeInsights);
    session.albums = { ...clone(seed.albums), me: session.albums?.me || clone(seed.albums.me) };
    session.sharedAlbums =
      session.sharedAlbums?.filter((id) => session.albums[id]) || clone(seed.sharedAlbums);
    session.recentChats = session.recentChats || clone(seed.recentChats);
    session.now = { ...clone(seed.now), ...(session.now.me ? { me: session.now.me } : {}) };
    if (!session.hoods[session.settings.location]) session.settings.location = 'Current location';
    if (!session.hoods[session.settings.home]) session.settings.home = seed.settings.home;
    session.recents = session.recents.filter((name) => session.hoods[name]);
  }
  if (!session.filterRev) {
    session.filterRev = seed.filterRev;
    if (!Object.keys(session.filters).length) session.filters.photos = true;
  }
  if (session.checkoutRev !== seed.checkoutRev) {
    session.checkoutRev = seed.checkoutRev;
    session.settings.edge = false;
  }
  session.scenarioRev = seed.scenarioRev;
  session.trials ??= clone(seed.trials);
  session.flags = { ...seed.flags, ...session.flags };
  delete session.flags.cameos;
  delete session.settings.cameos;
  delete session.flags.together;
  delete session.flags.join;
  delete session.groups;
  if (!session.pair?.invite) session.pair = {};
  session.trials.interests = clone(seed.trials.interests);
  if (session.conversationRev !== seed.conversationRev) {
    for (const [id, sample] of Object.entries(seed.threads)) {
      const existing = session.threads[id];
      if (!existing) {
        // Only the first migration adds the original demo threads. Later copy
        // edits must not bring back a conversation the tester deleted.
        if (!session.conversationRev) session.threads[id] = clone(sample);
      } else if (
        session.conversationRev === 1 &&
        existing.introCount &&
        existing.items.length === sample.items.length &&
        !existing.items.some((m) => m.at)
      ) {
        // Keep local likes and read state when refreshing an untouched vignette.
        existing.items.forEach((m, i) => {
          m.text = sample.items[i].text;
        });
        existing.hint = sample.hint;
        existing.comeback = sample.comeback;
      } else if (sample.introCount && !existing.introCount) {
        const earlier = clone(sample.items.slice(0, sample.introCount));
        existing.items.unshift(...earlier);
        existing.introCount = earlier.length;
        if (existing.pendingStart != null) existing.pendingStart += earlier.length;
      }
    }
    session.conversationRev = seed.conversationRev;
  }
  session.settings.autoReply ??= true;
  session.settings.laterResponse ??= seed.settings.laterResponse;
  session.settings.demoMatch ??= seed.settings.demoMatch;
  session.settings.liveActivity ??= true;
  for (const [id, t] of Object.entries(session.threads)) {
    if (seed.threads[id] && !t.items.at(-1)?.at) t.summary = seed.threads[id].summary;
    t.minutes ??= seed.threads[id]?.minutes ?? 0;
    if (!t.items.length) delete session.threads[id];
  }
  session.recentChats = session.recentChats.filter((id) => session.threads[id]?.items.length);
  return session;
}
// The cast is bundled. Persist only changes made by the tester, keyed by ID.
// Sessions predating compact storage still carry a full cast and migrate as before.
const castDefaults = new Map(window.SEED.people.map((p) => [p.id, p]));
function sessionSnapshot(state) {
  const { people, ...saved } = state;
  saved.castChanges = {};
  for (const p of people) {
    const original = castDefaults.get(p.id);
    if (original && (original.star !== p.star || original.restriction !== p.restriction))
      saved.castChanges[p.id] = { star: p.star, restriction: p.restriction || null };
  }
  return saved;
}
function restoreCast(saved, seed) {
  if (!saved.castChanges) return saved;
  saved.people = clone(seed.people);
  for (const p of saved.people) {
    const change = saved.castChanges[p.id];
    if (!change) continue;
    p.star = change.star;
    if (change.restriction) p.restriction = change.restriction;
    else delete p.restriction;
  }
  delete saved.castChanges;
  return saved;
}
let session = loadDemo();
let pendingSave = false;
// One user action can write several threads. Cross the WebKit bridge only once
// after the synchronous changes have completed, then flush on page exit.
function save() {
  if (pendingSave) return;
  pendingSave = true;
  Promise.resolve().then(flushSession);
}
function flushSession() {
  if (!pendingSave) return;
  pendingSave = false;
  try {
    const body = JSON.stringify(sessionSnapshot(session));
    if (window.webkit?.messageHandlers?.persist) window.webkit.messageHandlers.persist.postMessage(body);
    else localStorage.setItem(sessionKey, body);
  } catch {
    toast('Session only · storage unavailable');
  }
}
window.addEventListener('pagehide', flushSession);
function resetDemo() {
  session = clone(window.SEED);
  session.sawLabs = true;
  dismissLabs();
  session.startedAt = Date.now();
  locate('Current location');
}
if (!session.startedAt) {
  // Backdate older seeds so authored exchanges never follow a real local reply.
  session.startedAt = Math.min(
    Date.now(),
    ...Object.values(session.threads).map((t) => t.items.find((m) => m.at)?.at || Date.now())
  );
  save();
}
