'use strict';
// A single ID supplies the photo, name and presence on every entry point.
const chatFloats = () =>
  `<div class="floats">${boost()}${button('chooseChat', 'Chat ' + icon('chatHeart', 20), { className: 'float startConversation' })}</div>`;
actions.chooseChat = () => show('chatList');
dialogs.chatList = () =>
  sheet(
    'Chat',
    available()
      .map((p) => button('chat:' + p.id, avatar(p, 42, false) + handle(p), { className: 'personRow' }))
      .join('')
  );
const activityDistance = (p) =>
  settings().units === 'Metric' || p.distance < 305
    ? profileDistance(p)
    : Math.max(1, Math.round(p.distance / 1609)) + (p.distance < 2413 ? ' mile away' : ' miles away');
function activity() {
  const views = session.events.filter((e) => e.kind === 'view' && visible(e.id)),
    taps = session.events.filter((e) => e.kind === 'received' && visible(e.id));
  const a = route.page === 'activity';
  const feed = a
    ? `<div class="grid views">${views
        .map((e) => {
          const p = person(e.id);
          return button(
            'profile:' + e.id,
            image(p.photos[0]) +
              `${e.count > 1 ? '<span class="eye">' + icon('eye', 14) + ' ' + e.count + 'x</span>' : ''}
     <span class="tilelabel">${handle(p)}<small>${icon('viewEye', 12)} ${minAgo(e.minutes)} ago <span>${activityDistance(p)}</span></small></span>`,
            { className: 'tile' }
          );
        })
        .join('')}</div>`
    : taps
        .map((e) => {
          const p = person(e.id);
          return `<div class="taprow">${button('profile:' + e.id, avatar(p, 98, false), { label: p.name || 'View profile' })}
   ${button('profile:' + e.id, `<b>${handle(p)}</b><small>${activityDistance(p)}</small>`, { className: 'grow' })}
   <span>${threadTime({ updated: e.at, minutes: e.minutes }, e)}${button('tap:' + e.id, '<img src="media/flame.png" alt="Tap back">', { className: 'tapback' })}</span></div>`;
        })
        .join('');
  return (
    tabs(
      [
        ['activity', 'Views ' + views.length],
        ['taps', 'Taps ' + taps.length],
      ],
      route.page
    ) +
    main(feed, 'activityFeed') +
    chatFloats()
  );
}
pages.activity = pages.taps = activity;
function inboxHead() {
  const album = route.page === 'albums';
  const privacy = button('filter:blur', icon('savedPic', 13) + icon('pixel', 14), {
    className: 'albumToggle ' + (settings().blur ? 'frosted' : ''),
    label: 'Blur album covers',
  });
  return (
    '<div class="inboxHeader">' +
    wingmanButton() +
    tabs(
      [
        ['inbox', 'Inbox'],
        ['albums', 'Albums'],
      ],
      route.page
    ) +
    '</div>' +
    rail(
      (album ? privacy + '<i class="split"></i>' : '') +
        filterRail(
          album ? ['star', 'online', 'video'] : ['star', 'unread', 'distance', 'online', 'position'],
          route.filters
        )
    )
  );
}
function updateStrip(square = false) {
  const shared = session.sharedAlbums
    .filter((id) => id !== 'me' && visible(id) && session.albums[id]?.length)
    .slice(0, 5)
    .map((id) => avatar(person(id), 65, !square))
    .join('');
  return `<div class="albumUpdates ${square ? 'squares' : ''}" aria-label="Album previews">
    <div class="updateMe">${avatar(me(), 65, !square)}<small>My album</small></div>
    <div class="sharedPreviews"><div>${shared}</div>${shared ? 'Shared albums' : 'No shared albums yet'}</div>
  </div>`;
}
function messageSnippet(m) {
  const mine = m.from === 'me',
    state = mine ? 'sent' : 'received',
    prefix = mine ? icon('turn', 13, 'outbound') + ' ' : '';
  if (m.invite) return prefix + 'Tap Together · ' + pairInviteStatus(m);
  if (m.location) return prefix + icon('locate', 11) + ' Location ' + state;
  if (m.image)
    return (
      prefix +
      (m.image.endsWith('.mp4') ? icon('video', 14) + ' Video ' : icon('camera', 14) + ' Photo ') +
      state
    );
  return prefix + (m.agent ? 'gAI · ' : '') + escapeText(m.text);
}
function threadTime(t, m) {
  const ago = t.updated || t.minutes != null ? minutesAgo(threadUpdated(t)) : null;
  if (ago == null) return escapeText(m.time);
  return ago < 1 ? 'Now' : ago >= 1440 ? Math.floor(ago / 1440) + 'd ago' : minAgo(ago) + ' ago';
}
function inboxRow(id, featured = false) {
  const t = session.threads[id],
    p = person(id),
    m = t.items.at(-1);
  const state = samePageState(id);
  const shared = state === 'pending';
  const pickLabel = shared ? 'See match' : state === 'sent' ? 'Edit' : 'Pick';
  const snippet =
    shared && session.trials.answers[id].at >= (m.at || 0)
      ? 'Same Page · You have a shared pick'
      : messageSnippet(m);
  const name = p.name || 'Age ' + p.age;
  const unread = t.unread ? '<i class="unreadCount">' + t.unread + '</i>' : '';
  const photo = button('profile:' + id, avatar(p, 76, false), { label: p.name || 'View profile' });
  const summary = button(
    'chat:' + id,
    `<span><b>${featured && !p.name ? (p.online ? dot : '') + name : handle(p)}</b><small>${threadTime(t, m)}</small></span><span><em>${snippet}</em>${unread}</span>`,
    { className: 'grow' }
  );
  const shortcut = featured
    ? button((shared ? 'sameMatch:' : 'same:') + id, icon('chatHeart', 17) + pickLabel, {
        className: 'samePick',
        label: 'Same Page with ' + name + ' · ' + pickLabel,
      })
    : '';
  return `<div class="thread ${t.unread ? 'unread' : ''}">${photo}${summary}${shortcut}</div>`;
}

// Keep a multi-send visible for this visit, even with Same Page enabled.
// Returning to Inbox from the tab bar restores its usual sections.
function showIntroductions(source, ids) {
  home('inbox', { introductions: { source, ids: [...ids] } });
  if (ids.length === 1) openChat(ids[0]);
}

function introductionGroup(ids) {
  if (!ids.length) return '';
  const title = route.introductions.source === 'trip' ? 'Worth the Trip' : 'Wingman';
  return `<section class="introInbox"><div class="sameHeading"><b>${icon('edgeStar', 19)} ${title}</b>
    ${button('dismissIntros', 'Done', { className: 'gold' })}</div>
    ${ids.map((id) => inboxRow(id)).join('')}</section>`;
}
actions.dismissIntros = () => {
  delete route.introductions;
  render();
};

pages.inbox = () => {
  const ids = threads(route.filters);
  if (route.filters?.distance) ids.sort((a, b) => person(a).distance - person(b).distance);
  // Derive the shortlist from this view. Never bump a timestamp, clear unread
  // counts or save artificial pins just to make the demo easier to find.
  const recent =
    route.introductions && experimentOn(route.introductions.source)
      ? ids.filter((id) => route.introductions.ids.includes(id))
      : [];
  const rest = ids.filter((id) => !recent.includes(id));
  const eligible = experimentOn('same') ? rest.filter(samePageEligible) : [];
  const match = (id) => samePageState(id) === 'pending';
  eligible.sort((a, b) => Number(match(b)) - Number(match(a)));
  const featured = route.allSame ? eligible : eligible.slice(0, 3);
  const more =
    eligible.length > 3
      ? button('expandSame', route.allSame ? 'Show less' : 'See all ' + eligible.length, {
          className: 'gold',
        })
      : '';
  const group = featured.length
    ? `<section class="sameInbox" aria-label="Same Page">
    <div class="sameHeading"><b>${icon('chatHeart', 20)} Same Page</b>${more}</div>
    <p>Pick what’s next. See your match in your private chat.</p>
    ${featured.map((id) => inboxRow(id, true)).join('')}</section>`
    : '';
  const remaining = rest.filter((id) => !featured.includes(id));
  const feed = remaining.map((id) => inboxRow(id)).join('');
  const empty = `<div class="emptyInbox">${icon('message', 44)}<b>No messages yet</b>When you get a message, you’ll see it here.${Object.values(route.filters || {}).some(filterActive) ? button('clear', 'Clear filters', { className: 'gold' }) : ''}</div>`;
  return (
    inboxHead() +
    main(
      introductionGroup(recent) +
        group +
        (settings().carousel && ids.length ? updateStrip() : '') +
        ((featured.length || recent.length) && feed ? '<h3 class="otherChats">Other chats</h3>' : '') +
        (ids.length ? feed : empty),
      'inboxFeed'
    ) +
    chatFloats()
  );
};
actions.sameInbox = () => {
  home('inbox');
  guideSamePage();
};
actions.sameMatch = ([id]) => openChat(id);
actions.expandSame = () => {
  route.allSame = !route.allSame;
  render();
};
pages.albums = () => {
  const cards = list(route.filters).filter((p) => session.albums[p.id] && canReadAlbum(p.id));
  const self = button('album:me', icon('photoStack', 26) + '<span>My Albums</span>', {
    className: 'albumCover ownAlbum',
  });
  const others = cards
    .map((p) =>
      button(
        'album:' + p.id,
        image(session.albums[p.id].at(-1), settings().blur ? 'blur' : '') +
          `<span class="albumIdentity">${avatar(p, 40)}${escapeText(p.name)}</span><span class="formatBadge">${icon('savedPic', 10)}${session.mediaVideos[p.id] ? icon('video', 11) : ''}</span>`,
        { className: 'albumCover', label: (p.name || 'Profile') + ' album' }
      )
    )
    .join('');
  return (
    inboxHead() +
    main(
      section('Updates', updateStrip(true)) +
        section('All Albums', '<div class="albumCovers">' + self + others + '</div>'),
      'albumList'
    )
  );
};

function threads(f = {}) {
  return Object.keys(session.threads)
    .filter((id) => visible(id) && session.threads[id].items.length && matches(person(id), f))
    .sort((a, b) => threadUpdated(session.threads[b]) - threadUpdated(session.threads[a]));
}
pages.reconnect = () => {
  if (!settings().personalize) return personalizationNotice();
  const people = threads(route.filters),
    edge = settings().edge;
  return (
    frontTabs() +
    rail(filterRail(['star', 'online', 'met', 'contender', 'media'], route.filters)) +
    main(
      button(
        edge ? 'updates' : 'edge:reconnect',
        `${icon('medal', 23)}<strong>Updates</strong><span>${arrow()}</span>`,
        { className: 'updates' }
      ) +
        (people.length
          ? people
              .slice(0, edge ? 99 : 3)
              .map((id) => {
                const p = person(id),
                  t = session.threads[id];
                return `<article class="rec">${button('profile:' + id, image(p.photos[0]), { className: 'recimg', label: 'Profile' })}
      ${button(
        'chat:' + id,
        `<strong>${p.star ? icon('star', 10, 'gold') : ''}${escapeText(p.name || 'Unnamed profile')}</strong><p>${escapeText(settings().personalize ? conversationRecap(id, t) : t.items.at(-1).text)}</p>
      <small>${icon('locate', 12)} New York</small>`,
        { className: 'rectext' }
      )}</article>`;
              })
              .join('')
          : noResults()),
      'recList'
    ) +
    (!edge ? button('edge:reconnect', 'See More', { className: 'seeMore' }) : '')
  );
};

Object.assign(actions, {
  updates: () =>
    menu(
      'Updates',
      threads()
        .slice(0, 5)
        .map((id) => [
          'chat:' + id,
          escapeText(person(id).name) + ' · ' + escapeText(session.threads[id].items.at(-1).text),
        ])
    ),
});
