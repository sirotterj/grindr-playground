'use strict';
const settings = () => session.settings,
  me = () => session.me;
// Rebuild on reset or neighborhood reordering, never per tile.
let indexedCast, peopleById;
function person(id) {
  if (id === 'me') return session.me;
  if (indexedCast !== session.people) {
    indexedCast = session.people;
    peopleById = new Map(indexedCast.map((p) => [p.id, p]));
  }
  return peopleById.get(id);
}
const visible = (id) => {
  const p = person(id);
  return !!p && !p.restriction;
};
const available = () => session.people.filter((p) => !p.restriction);
const event = (kind, id, more = {}) => session.events.push({ kind, id, at: Date.now(), ...more });
const chatTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const clock = (at = Date.now()) => chatTime.format(at);
const seededAt = (t) => (session.startedAt || Date.now()) - (t.minutes || 0) * 60000;
const threadUpdated = (t) => t.updated || seededAt(t);
const minutesAgo = (at) => Math.max(0, Math.floor((Date.now() - at) / 60000));
const minAgo = (m) => (m < 60 ? m + 'm' : Math.floor(m / 60) + 'h');
function formattedDistance(p) {
  const m = p.distance || 0;
  return settings().units === 'Metric'
    ? m < 1000
      ? m + ' m'
      : (m / 1000).toFixed(1) + ' km'
    : m < 305
      ? Math.round(m * 3.28084) + ' ft'
      : (m / 1609).toFixed(1) + ' mi';
}
function height(n) {
  const i = Math.round(n / 2.54);
  return settings().units === 'Metric' ? n + ' cm' : Math.floor(i / 12) + '′ ' + (i % 12) + '″';
}
function weight(n) {
  return settings().units === 'Metric' ? n + ' kg' : Math.round(n * 2.205) + ' lbs';
}
function matches(p, f = {}) {
  return Object.keys(f).every((k) => {
    const v = f[k];
    if (!v || (Array.isArray(v) && !v.length)) return true;
    switch (k) {
      case 'distance':
        return true;
      case 'star':
        return p.star;
      case 'now':
        return session.now[p.id];
      case 'album':
        return session.albums[p.id];
      case 'photos':
        return p.photos.length;
      case 'age':
      case 'weight':
      case 'height':
        return p[k] >= v[0] && p[k] <= v[1];
      case 'unchatted':
        return !recentlyChatted(p.id);
      case 'health':
        return v.some((value) =>
          value === 'Not Specified' ? !p.health?.length : p.health?.includes(value)
        );
      case 'hosting':
        return session.now[p.id]?.hosting;
      case 'unread':
        return session.threads[p.id]?.unread;
      case 'met':
      case 'contender':
        return session.threads[p.id]?.[k];
      case 'media':
        return session.threads[p.id]?.items.some((m) => m.image) || session.albums[p.id];
      case 'video':
        return !!session.mediaVideos[p.id];
      default:
        return Array.isArray(v) ? v.some((choice) => [p[k]].flat().includes(choice)) : !!p[k];
    }
  });
}
function list(f) {
  return available().filter((p) => matches(p, f));
}
function filterActive(v) {
  return Array.isArray(v) ? v.length > 0 : !!v;
}
function flip(a, val, limit = Infinity) {
  if (a.includes(val)) a.splice(a.indexOf(val), 1);
  else if (a.length < limit) a.push(val);
  else return false;
  return true;
}
function restrict(id, kind) {
  const p = person(id);
  if (kind) {
    p.restriction = kind;
    p.star = false;
    if (session.threads[id]) {
      delete session.threads[id].replyDue;
      delete session.threads[id].pendingStart;
    }
    if (session.drafts) delete session.drafts[id];
  } else delete p.restriction;
  if (kind && (session.pair.partner === id || session.pair.target === id)) session.pair = {};
  event(kind || 'restore', id);
  save();
}
function recentlyChatted(id) {
  const t = session.threads[id];
  if (!t?.items.length) return false;
  return t.updated
    ? new Date(t.updated).toDateString() === new Date().toDateString()
    : session.recentChats.includes(id);
}
function thread(id) {
  return session.threads[id] || (session.threads[id] = { items: [], unread: 0 });
}
function appendMessage(id, from, text, extra = {}) {
  const t = thread(id);
  // Both invitations and the ordinary composer can finish a Same Page prompt.
  if (from === 'me' && samePageState(id) === 'pending') session.trials.answers[id].state = 'sent';
  t.items.push({ from, text, time: clock(), at: Date.now(), ...extra });
  t.updated = Date.now();
  t.summary = conversationRecap(id, t);
  save();
}
function canChat(id) {
  return visible(id) && id !== 'me';
}
// A manual restart is always available. Stop excludes automated interactions.
function canSuggest(id) {
  return canChat(id) && !session.threads[id]?.simulation?.stopped;
}
function timerLeft() {
  return Math.max(0, Math.ceil(((session.now.me?.until || 0) - Date.now()) / 60000));
}
function currentPost() {
  return timerLeft() > 0 && session.now.me.active;
}
function beginNow() {
  if (timerLeft()) return true;
  if (settings().free < 1) return false;
  settings().free--;
  session.now.me = {
    text: '',
    active: true,
    hosting: false,
    accuracy: 'Approximate',
    until: Date.now() + 3600000,
  };
  save();
  return true;
}
function nearNow(f) {
  const people = list(f).filter((p) => session.now[p.id]);
  return f?.distance
    ? people
    : people.sort((a, b) => session.now[a.id].minutes - session.now[b.id].minutes);
}
function tapped(id) {
  return session.events.some((e) => ['tap', 'joint'].includes(e.kind) && e.id === id);
}

// Changing area shuffles IDs across a fixed distribution of distances. Sorting by
// ID first makes A → B → A repeatable even after a restart or a filter change.
function areaRandom(name) {
  let value = 2166136261;
  for (const ch of name) value = Math.imul(value ^ ch.charCodeAt(0), 16777619);
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
const distanceSlots = window.SEED.people
  .slice()
  .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
function areaRoster(name) {
  const random = areaRandom(name);
  const ordered = distanceSlots.map((p) => person(p.id));
  if (name !== 'Current location') {
    for (let i = ordered.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
    }
  }
  return ordered.map((person, i) => ({ person, distance: distanceSlots[i].distance }));
}
function placePeople(name) {
  const [east, north] = session.hoods[name],
    random = areaRandom(name + ' bearing');
  const roster = areaRoster(name);
  // Select a bearing from nearby public streets. Only approximate, fictional
  // positions are drawn. No location comes from the device.
  const bands = new Map();
  for (const [x, y] of window.NYC.anchors) {
    const dx = x - east,
      dy = -y - north;
    const band = Math.round(Math.hypot(dx, dy) / 70);
    if (!bands.has(band)) bands.set(band, []);
    bands.get(band).push(Math.atan2(dy, dx));
  }
  for (const { person: p, distance } of roster) {
    const choices = bands.get(Math.round(distance / 70)) || [];
    const theta = choices.length
      ? choices[Math.floor(random() * choices.length)]
      : 2 * Math.PI * random();
    p.xy = [east + distance * Math.cos(theta), north + distance * Math.sin(theta)];
    p.distance = distance;
  }
  session.people = roster.map(({ person }) => person);
}
function locate(name) {
  if (!Object.hasOwn(session.hoods, name)) return false;
  settings().location = name;
  placePeople(name);
  if (name !== 'Current location')
    session.recents = [name, ...session.recents.filter((n) => n !== name)].slice(0, 5);
  save();
  return true;
}
placePeople(settings().location);
