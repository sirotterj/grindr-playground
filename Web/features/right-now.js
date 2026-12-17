'use strict';
function railHead(title, other, action) {
  return `<div class="nowhead"><h1>${title}</h1><div>${iconButton(action + ':map', 'map', 'Map', { size: 22, className: other ? '' : 'purpleButton' })}${iconButton(action + ':list', 'list', 'List', { size: 22, className: other ? 'purpleButton' : '' })}</div></div>`;
}
pages.now = () => {
  const ps = nearNow(route.filters);
  return (
    railHead('Right Now', route.list, 'mapMode') +
    rail(
      (experimentOn('later') ? pill('later', 'Later', false) : '') +
        filterRail(
          (route.list ? ['distance'] : []).concat(['hosting', 'position', 'age']),
          route.filters
        )
    ) +
    main(
      route.list
        ? ps.length
          ? ps
              .map((p) => {
                const m = session.now[p.id];
                return `<div class="nowrow">${button('profile:' + p.id, avatar(p, 68), { label: 'View ' + (p.name || 'profile') })}
  ${button('profile:' + p.id, `<b>${handle(p)}</b><p>${escapeText(m.text)}</p><small>${minAgo(m.minutes)} ago · ${formattedDistance(p)} ${m.hosting ? '· Hosting' : ''}</small>`, { className: 'grow' })}
  ${iconButton('chat:' + p.id, 'message', 'Chat')}</div>`;
              })
              .join('')
          : noResults()
        : nearbyMap(ps),
      'nowBody' + (route.list ? '' : ' showMap')
    ) +
    `<div class="floats">${button('joinNow', timerLeft() ? icon('plus', 24) : '<span>Join<small>' + settings().free + ' Free</small></span>' + icon('plus', 24), { className: 'float purpleJoin', label: timerLeft() ? 'Manage Right Now' : 'Join Right Now' })}</div>`
  );
};

dialogs.now = () => {
  const post = session.now.me;
  return sheet(
    'Right Now',
    `<p class="center gray">${post.active ? '<span class="purple">Active</span>' : 'Inactive'} ${timerLeft()}m left</p>${!post.active ? '<p class="help">Turn Right Now back on to reactivate your session before your time runs out.</p>' : ''}
 <div class="nowDraft ${post.active ? '' : 'dormant'}"><div>${avatar(me(), 84)}<textarea id="postText" placeholder="What are you looking for?" maxlength="140">${escapeText(modal.text)}</textarea></div>
 ${row('hosting', icon('home', 19) + ' Hosting', '', '', switchIndicator(modal.hosting))}
 ${row('accuracy', icon('map', 19) + ' Location Accuracy', modal.accuracy, 'Shown on the simulated map.')}</div>`,
    post.active
      ? actionButton('saveNow', 'Save', 'nowSave')
      : actionButton('close', 'Close', 'secondary'),
    iconButton('close', 'close', 'Close'),
    button('activeNow', switchIndicator(post.active), {
      className: 'purpleSwitch',
      label: 'Right Now status',
    }),
    'rn'
  );
};
dialogs.post = () => {
  const p = person(modal.id);
  return sheet(
    p.name || 'Age ' + p.age,
    `<div class="post">${avatar(p, 78)}<div><b>${escapeText(session.now[p.id].text)}</b><p class="gray">${formattedDistance(p)} · ${session.now[p.id].hosting ? 'Hosting' : 'Nearby'}</p></div></div>`,
    actionButton('profile:' + p.id, 'View profile', 'secondary') +
      actionButton('chat:' + p.id, 'Chat', 'nowSave')
  );
};

function nowSheet() {
  const p = session.now.me;
  if (!timerLeft()) return;
  show('now', { text: p.text, hosting: p.hosting, accuracy: p.accuracy });
}
function joinNow() {
  if (timerLeft()) {
    nowSheet();
    return;
  }
  if (!beginNow()) {
    info('Right Now', 'No demo sessions left. Reset the demo to restore two free sessions.');
    return;
  }
  home('now');
  const stage = findElement('#overlay');
  stage.innerHTML = `<div class="launchNow"><svg viewBox="0 0 100 98"><path d="M35 10Q93-10 97 22C99 54 70 48 36 17Q30 13 35 10ZM23 30Q-13 94 24 94C54 94 42 59 27 30Q25 26 23 30ZM52 51C59 95 92 89 83 69Q78 59 55 49Q51 47 52 51Z"/></svg>Launching your Right Now session...</div>`;
  setTimeout(() => {
    if (findElement('.launchNow')) {
      nowSheet();
      toast('Your Right Now post is live!');
    }
  }, 1300);
}

Object.assign(actions, {
  joinNow,
  post: ([id]) => show('post', { id }),
  activeNow: () => {
    session.now.me.active = !session.now.me.active;
    save();
    refreshSheet();
  },
  hosting: () => {
    modal.hosting = !modal.hosting;
    refreshSheet();
  },
  accuracy: () => {
    modal.accuracy = modal.accuracy === 'Approximate' ? 'Neighborhood' : 'Approximate';
    refreshSheet();
  },
  saveNow: () => {
    Object.assign(session.now.me, {
      text: modal.text,
      hosting: modal.hosting,
      accuracy: modal.accuracy,
    });
    commit();
    toast('Right Now updated');
  },
});
